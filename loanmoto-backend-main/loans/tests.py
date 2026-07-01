from django.test import TestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from decimal import Decimal
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from accounts.services import update_credit_score
from loans.models import Loan, LoanApplication, LoanApplicationDocument
from loans.services import approve_loan
from payments.models import Payment, PaymentSchedule

class LoanApprovalTest(TestCase):

    def setUp(self):
        # GM user
        self.gm = User.objects.create_user(
            username="gm",
            password="test",
            role=User.Role.GM
        )

        # Member applying for loan
        self.member = User.objects.create_user(
            username="member",
            password="test",
            role=User.Role.MEMBER
        )

        self.application = LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("10000")
        )

    def test_loan_approval_creates_loan(self):
        loan = approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )

        self.assertEqual(loan.principal, Decimal("10000"))
        self.assertEqual(loan.application.status, LoanApplication.Status.APPROVED)

    def test_diminishing_loan_approval_creates_decreasing_schedule_amounts(self):
        self.application.interest_type = LoanApplication.InterestType.DIMINISHING
        self.application.save(update_fields=['interest_type'])

        loan = approve_loan(
            application_id=self.application.id,
            interest_rate=1,
            duration_months=12,
            user=self.gm
        )
        amounts = list(
            PaymentSchedule.objects.filter(loan=loan).order_by('due_date').values_list('amount_due', flat=True)
        )

        self.assertEqual(len(amounts), 12)
        self.assertGreater(amounts[0], amounts[1])
        self.assertGreater(amounts[1], amounts[-1])

    def test_gm_payment_update_reconciles_exact_next_installment(self):
        loan = approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        first_schedule = PaymentSchedule.objects.filter(loan=loan).order_by('due_date').first()
        client = APIClient()
        client.force_authenticate(user=self.gm)

        response = client.post(
            f'/api/loans/{self.application.id}/payment/',
            {'amount_paid': str(first_schedule.amount_due)},
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        schedule_statuses = list(
            PaymentSchedule.objects.filter(loan=loan).order_by('due_date').values_list('status', flat=True)
        )
        self.assertEqual(schedule_statuses[0], PaymentSchedule.Status.PAID)
        self.assertEqual(schedule_statuses[1:].count(PaymentSchedule.Status.PENDING), 11)
        payment = Payment.objects.get(loan=loan)
        self.assertEqual(payment.amount_paid, first_schedule.amount_due)

    def test_gm_payment_update_rejects_non_installment_amount(self):
        loan = approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        first_two_total = sum(
            schedule.amount_due
            for schedule in PaymentSchedule.objects.filter(loan=loan).order_by('due_date')[:2]
        )
        client = APIClient()
        client.force_authenticate(user=self.gm)

        response = client.post(
            f'/api/loans/{self.application.id}/payment/',
            {'amount_paid': str(first_two_total)},
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Payment must match the next installment amount exactly', response.data['detail'])

    def test_loan_approval_rejects_active_principal_over_limit(self):
        approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        second_application = LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("11000")
        )

        with self.assertRaises(ValueError):
            approve_loan(
                application_id=second_application.id,
                interest_rate=10,
                duration_months=12,
                user=self.gm
            )

    def test_member_application_rejects_active_principal_over_limit(self):
        approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        client = APIClient()
        client.force_authenticate(user=self.member)

        response = client.post('/api/loans/applications/create/', {
            'amount_requested': '11000.00',
            'loan_type': LoanApplication.LoanType.PERSONAL,
            'interest_type': LoanApplication.InterestType.FLAT,
            'purpose': 'Additional loan',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('amount_requested', response.data)

    def test_member_application_accepts_supporting_documents(self):
        client = APIClient()
        client.force_authenticate(user=self.member)
        document = SimpleUploadedFile('tuition-bill.pdf', b'loan-document', content_type='application/pdf')

        response = client.post('/api/loans/applications/create/', {
            'amount_requested': '5000.00',
            'loan_type': LoanApplication.LoanType.PERSONAL,
            'interest_type': LoanApplication.InterestType.FLAT,
            'purpose': 'Education / Tuition',
            'supporting_documents': [document],
        }, format='multipart')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        application = LoanApplication.objects.get(id=response.data['id'])
        self.assertEqual(application.purpose, 'Education / Tuition')
        self.assertEqual(LoanApplicationDocument.objects.filter(application=application).count(), 1)
        self.assertEqual(response.data['documents'][0]['name'], 'tuition-bill.pdf')

    def test_loan_approval_rejects_more_than_two_open_loans(self):
        approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        second_application = LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("1000")
        )
        approve_loan(
            application_id=second_application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        third_application = LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("1000")
        )

        with self.assertRaisesRegex(ValueError, "at most 2 pending and active loans"):
            approve_loan(
                application_id=third_application.id,
                interest_rate=10,
                duration_months=12,
                user=self.gm
            )

    def test_member_application_rejects_more_than_two_open_loans(self):
        approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        second_application = LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("1000")
        )
        approve_loan(
            application_id=second_application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        client = APIClient()
        client.force_authenticate(user=self.member)

        response = client.post('/api/loans/applications/create/', {
            'amount_requested': '1000.00',
            'loan_type': LoanApplication.LoanType.PERSONAL,
            'interest_type': LoanApplication.InterestType.FLAT,
            'purpose': 'Third active loan',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('at most 2 pending and active loans', str(response.data))

    def test_member_application_rejects_when_pending_and_active_loans_reach_limit(self):
        approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("1000")
        )
        client = APIClient()
        client.force_authenticate(user=self.member)

        response = client.post('/api/loans/applications/create/', {
            'amount_requested': '1000.00',
            'loan_type': LoanApplication.LoanType.PERSONAL,
            'interest_type': LoanApplication.InterestType.FLAT,
            'purpose': 'Third open loan',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('at most 2 pending and active loans', str(response.data))

    def test_member_application_rejects_when_two_pending_applications_exist(self):
        LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("1000")
        )
        client = APIClient()
        client.force_authenticate(user=self.member)

        response = client.post('/api/loans/applications/create/', {
            'amount_requested': '1000.00',
            'loan_type': LoanApplication.LoanType.PERSONAL,
            'interest_type': LoanApplication.InterestType.FLAT,
            'purpose': 'Third pending loan',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('at most 2 pending and active loans', str(response.data))

    def test_credit_score_drops_for_each_overdue_and_defaulted_loan(self):
        first_loan = approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        second_application = LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("5000")
        )
        second_loan = approve_loan(
            application_id=second_application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )

        first_schedule = PaymentSchedule.objects.filter(loan=first_loan).first()
        second_schedule = PaymentSchedule.objects.filter(loan=second_loan).first()
        first_schedule.status = PaymentSchedule.Status.OVERDUE
        first_schedule.save(update_fields=["status"])
        second_schedule.status = PaymentSchedule.Status.OVERDUE
        second_schedule.save(update_fields=["status"])
        second_loan.status = Loan.Status.DEFAULTED
        second_loan.save(update_fields=["status"])

        score = update_credit_score(self.member)
        self.member.refresh_from_db()

        self.assertLess(score, 400)
        self.assertEqual(self.member.credit_rating, "High Risk")

    def test_loan_api_explains_default_trigger(self):
        loan = approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        schedules = PaymentSchedule.objects.filter(loan=loan).order_by('due_date')[:3]
        for schedule in schedules:
            schedule.status = PaymentSchedule.Status.OVERDUE
            schedule.save(update_fields=["status"])
        loan.status = Loan.Status.DEFAULTED
        loan.save(update_fields=["status"])

        client = APIClient()
        client.force_authenticate(user=self.gm)
        response = client.get('/api/loans/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        payload = next(item for item in response.data if item["id"] == loan.id)
        self.assertEqual(payload["overdue_schedule_count"], 3)
        self.assertIn("default threshold is 3", payload["default_trigger"])
        self.assertIn("3 overdue payment schedules", payload["default_reason"])

    def test_high_risk_member_with_unpaid_loans_cannot_apply(self):
        loan = approve_loan(
            application_id=self.application.id,
            interest_rate=10,
            duration_months=12,
            user=self.gm
        )
        loan.status = Loan.Status.DEFAULTED
        loan.save(update_fields=["status"])
        update_credit_score(self.member)

        client = APIClient()
        client.force_authenticate(user=self.member)
        response = client.post('/api/loans/applications/create/', {
            'amount_requested': '1000.00',
            'loan_type': LoanApplication.LoanType.PERSONAL,
            'interest_type': LoanApplication.InterestType.FLAT,
            'purpose': 'New loan while high risk',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('High-risk members', str(response.data))
