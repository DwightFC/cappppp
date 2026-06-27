from django.shortcuts import render

from django.contrib.auth import authenticate
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework import generics
from accounts.models import UserCredential, User
from accounts.services import approve_user_verification, update_credit_score
from accounts.serializers import RegisterSerializer, UserSerializer
from accounts.permissions import require_role
from audit.services import log_action



class UserListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer
    queryset = User.objects.all()

    def get_queryset(self):
        require_role(self.request.user, [User.Role.GM])
        return User.objects.all()


class UserInfoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        update_credit_score(request.user)
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        user = request.user
        old_data = {
            'username': user.username,
            'email': user.email,
            'phone_number': user.phone_number,
        }

        password = request.data.get('password')
        update_data = {k: v for k, v in request.data.items() if k != 'password'}
        serializer = UserSerializer(user, data=update_data, partial=True)
        if serializer.is_valid():
            if password:
                user.set_password(password)
            serializer.save()

            new_data = {
                'username': user.username,
                'email': user.email,
                'phone_number': user.phone_number,
            }
            if password:
                new_data['password_changed'] = True

            changed_fields = {}
            for field in ['username', 'email', 'phone_number']:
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

    def post(self, request):

        file = request.FILES.get("file")
        type = request.data.get("type")

        credential = UserCredential.objects.create(
            user=request.user,
            file=file,
            type=type
        )

        return Response({"message": "Uploaded successfully"})
    

class ApproveUserView(APIView):

    def post(self, request, user_id):
        user = approve_user_verification(user_id, request.user)
        return Response({"status": "approved"})