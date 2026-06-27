from decimal import Decimal
from django.db import transaction
from django.shortcuts import render

from rest_framework import generics, status, serializers
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import BasicAuthentication
from accounts.permissions import require_role, enforce_loan_access
from loans.models import LoanApplication, Loan
from loans.services import approve_loan, get_all_loans_for_user, reject_loan
from loans.serializers import LoanApplicationSerializer, LoanSerializer
from accounts.services import update_credit_score
from audit.services import log_action

class LoanApplicationListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [BasicAuthentication]
    serializer_class = LoanApplicationSerializer
    queryset = LoanApplication.objects.all()

    def get_queryset(self):
        user = self.request.user
        if user.role == user.Role.GM:
            return LoanApplication.objects.all()
        return LoanApplication.objects.filter(member=user)

class LoanApplicationCreateView(generics.CreateAPIView):
    serializer_class = LoanApplicationSerializer
    permission_classes = [IsAuthenticated]
    authentication_classes = [BasicAuthentication]

    def perform_create(self, serializer):
        application = serializer.save(member=self.request.user)
        log_action(self.request.user, 'Loan Application Submitted', application, None, {
            'amount_requested': str(application.amount_requested),
            'purpose': application.purpose,
            'status': application.status,
        })

class LoanListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [BasicAuthentication]
    serializer_class = LoanSerializer

    def get_queryset(self):
        user = self.request.user
        return get_all_loans_for_user(user)

class LoanDetailView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [BasicAuthentication]
    serializer_class = LoanSerializer
    queryset = Loan.objects.all()

    def get_object(self):
        loan = super().get_object()
        enforce_loan_access(self.request.user, loan)
        return loan

class ApproveLoanView(APIView):
    def post(self, request, application_id):
        user = request.user
        require_role(user, [user.Role.GM])
        loan = approve_loan(application_id, interest_rate=1, duration_months=12, user=user)
        return Response({"loan_id": loan.id, "status": "approved"})

class RejectLoanView(APIView):
    def post(self, request, application_id):
        user = request.user
        require_role(user, [user.Role.GM])
        try:
            application = reject_loan(application_id, user)
        except Exception as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        serializer = LoanApplicationSerializer(application)
        return Response(serializer.data)

class UpdateApplicationPaymentView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [BasicAuthentication]

    def post(self, request, application_id):
        user = request.user
        require_role(user, [user.Role.GM, user.Role.BOOKKEEPER])

        amount_paid = request.data.get('amount_paid')
        if amount_paid is None:
            return Response({"detail": "amount_paid is required"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                application = LoanApplication.objects.select_for_update().select_related('loan').get(id=application_id)
                loan = getattr(application, 'loan', None)
                previous_amount_paid = application.amount_paid
                previous_status = loan.status if loan else None
                previous_remaining_balance = loan.remaining_balance if loan else None

                application.amount_paid = float(amount_paid)
                application.save(update_fields=['amount_paid'])

                old_data = {
                    'amount_paid': str(previous_amount_paid),
                    'loan_status': previous_status,
                    'remaining_balance': str(previous_remaining_balance) if previous_remaining_balance is not None else None,
                }

                if loan:
                    paid_amount = Decimal(str(amount_paid))
                    remaining_balance = max(Decimal('0.00'), Decimal(str(loan.total_payable)) - paid_amount)
                    loan.remaining_balance = remaining_balance

                    if remaining_balance <= 0:
                        loan.status = Loan.Status.COMPLETED

                    loan.save(update_fields=['remaining_balance', 'status'])
                    update_credit_score(application.member)

                log_action(user, 'Payment Updated', application, old_data, {
                    'amount_paid': str(amount_paid),
                    'application_id': application_id,
                    'loan_status': loan.status if loan else None,
                    'remaining_balance': str(loan.remaining_balance) if loan else None,
                })

                serializer = LoanApplicationSerializer(application)
                return Response(serializer.data)
        except LoanApplication.DoesNotExist:
            return Response({"detail": "Application not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
