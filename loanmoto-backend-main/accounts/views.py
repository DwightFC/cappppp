from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework import generics, status
from accounts.models import UserCredential, User
from accounts.services import approve_user_verification, update_credit_score
from accounts.serializers import AdminUserSerializer, RegisterSerializer, UserSerializer
from accounts.permissions import require_role
from audit.services import log_action


EDITABLE_PROFILE_FIELDS = {'phone_number'}
PROTECTED_PROFILE_FIELDS = {'username', 'email', 'role', 'created_at', 'verification_status', 'credit_score', 'credit_rating'}
CURRENT_TERMS_VERSION = '2026-06-30-pay'


class UserListView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AdminUserSerializer
    queryset = User.objects.all()

    def get_queryset(self):
        require_role(self.request.user, [User.Role.GM])
        return User.objects.all().order_by('-created_at')

    def create(self, request, *args, **kwargs):
        require_role(request.user, [User.Role.GM])
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        log_action(request.user, 'User Created', user, None, {
            'user_id': user.id,
            'username': user.username,
            'role': user.role,
        })
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class UserDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AdminUserSerializer
    queryset = User.objects.all()

    def get_queryset(self):
        require_role(self.request.user, [User.Role.GM])
        return User.objects.all()

    def update(self, request, *args, **kwargs):
        require_role(request.user, [User.Role.GM])
        user = self.get_object()
        old_data = {
            'username': user.username,
            'email': user.email,
            'role': user.role,
            'phone_number': user.phone_number,
            'verification_status': user.verification_status,
            'is_active': user.is_active,
        }
        response = super().update(request, *args, **kwargs)
        log_action(request.user, 'User Updated', user, old_data, {
            'username': response.data.get('username'),
            'email': response.data.get('email'),
            'role': response.data.get('role'),
            'phone_number': response.data.get('phone_number'),
            'verification_status': response.data.get('verification_status'),
            'is_active': response.data.get('is_active'),
            'password_changed': bool(request.data.get('password')),
        })
        return response


class UserInfoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        update_credit_score(request.user)
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        user = request.user
        old_data = {
            'phone_number': user.phone_number,
        }

        protected_updates = PROTECTED_PROFILE_FIELDS.intersection(request.data.keys())
        if protected_updates:
            protected_fields = ', '.join(sorted(protected_updates))
            return Response(
                {'detail': f'These profile fields cannot be edited here: {protected_fields}.'},
                status=400,
            )

        password = request.data.get('password')
        update_data = {
            key: value
            for key, value in request.data.items()
            if key in EDITABLE_PROFILE_FIELDS
        }
        serializer = UserSerializer(user, data=update_data, partial=True)
        if serializer.is_valid():
            if password:
                user.set_password(password)
            serializer.save()

            new_data = {
                'phone_number': user.phone_number,
            }
            if password:
                new_data['password_changed'] = True

            changed_fields = {}
            for field in EDITABLE_PROFILE_FIELDS:
                if old_data[field] != new_data[field]:
                    changed_fields[field] = {
                        'old': old_data[field],
                        'new': new_data[field]
                    }
            if password:
                changed_fields['password_changed'] = True

            if changed_fields:
                log_action(user, 'Profile Updated', user, old_data, new_data)

            return Response(serializer.data)
        return Response(serializer.errors, status=400)


class AcceptTermsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if user.role != User.Role.MEMBER:
            return Response({'detail': 'Only member accounts need to accept member terms.'}, status=400)

        accepted = request.data.get('accepted')
        if accepted is not True:
            return Response({'detail': 'You must accept the terms and conditions to continue.'}, status=400)

        old_data = {
            'terms_accepted_at': user.terms_accepted_at.isoformat() if user.terms_accepted_at else None,
            'terms_version': user.terms_version,
        }
        user.terms_accepted_at = timezone.now()
        user.terms_version = CURRENT_TERMS_VERSION
        user.save(update_fields=['terms_accepted_at', 'terms_version', 'updated_at'])

        log_action(user, 'Terms Accepted', user, old_data, {
            'terms_accepted_at': user.terms_accepted_at.isoformat(),
            'terms_version': user.terms_version,
        })

        serializer = UserSerializer(user)
        return Response(serializer.data)



class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(request, username=username, password=password)
        if not user:
            return Response({'detail': 'Invalid credentials.'}, status=401)

        update_credit_score(user)

        log_action(user, 'User Logged In', user, None, {
            'username': user.username,
            'role': user.role,
        })
        serializer = UserSerializer(user)
        return Response(serializer.data)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        log_action(user, 'User Logged Out', user, None, {
            'username': user.username,
            'role': user.role,
        })
        return Response({'detail': 'Logged out successfully.'})


class RegisterView(APIView):
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            id_document = request.FILES.get('id_document')
            if id_document:
                UserCredential.objects.create(
                    user=user,
                    file=id_document,
                    type=UserCredential.Type.VALID_ID,
                )
            return Response({'message': 'Registered successfully'})
        return Response(serializer.errors, status=400)


class UploadCredentialView(APIView):

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):

        file = request.FILES.get("file")
        if not file:
            return Response({"detail": "A valid ID image or document is required."}, status=400)

        credential_type = request.data.get("type") or UserCredential.Type.VALID_ID
        if credential_type != UserCredential.Type.VALID_ID:
            return Response({"detail": "Only valid ID uploads are accepted here."}, status=400)

        credential = UserCredential.objects.create(
            user=request.user,
            file=file,
            type=UserCredential.Type.VALID_ID
        )

        valid_id_count = UserCredential.objects.filter(
            user=request.user,
            type=UserCredential.Type.VALID_ID,
        ).count()

        return Response({
            "message": "Valid ID uploaded successfully.",
            "credential_id": credential.id,
            "valid_id_count": valid_id_count,
            "requires_more_ids": valid_id_count < 2,
        }, status=status.HTTP_201_CREATED)
    

class ApproveUserView(APIView):

    def post(self, request, user_id):
        user = approve_user_verification(user_id, request.user)
        return Response({"status": "approved"})
