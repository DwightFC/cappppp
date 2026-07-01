from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from decimal import Decimal
from unittest.mock import patch

from accounts.models import User
from loans.models import LoanApplication
from loans.services import approve_loan
from notifications.models import Notification
from payments.models import PaymentSchedule
from payments.services import record_payment, send_due_date_reminders, update_overdue_schedules


class PaymentTest(TestCase):

    def setUp(self):

        self.gm = User.objects.create_user(
            username="gm",
            password="test",
            role=User.Role.GM
        )

        self.bookkeeper = User.objects.create_user(
            username="book",
            password="test",
            role=User.Role.BOOKKEEPER
        )

        self.member = User.objects.create_user(
            username="member",
            password="test",
            role=User.Role.MEMBER,
            phone_number="+639170000000",
        )

        # Use 'member' here to match your LoanApplication model
        app = LoanApplication.objects.create(
            member=self.member,
            amount_requested=Decimal("10000")
        )

        # Approve the loan
        with patch("notifications.services.send_sms", return_value=True):
            self.loan = approve_loan(
                application_id=app.id,
                interest_rate=10,
                duration_months=12,
                user=self.gm
            )

    @patch("notifications.services.send_sms", return_value=True)
    def test_payment_reduces_balance(self, mock_send_sms):

        schedule = PaymentSchedule.objects.filter(loan=self.loan).order_by("due_date").first()
        record_payment(self.loan.id, schedule.amount_due, self.bookkeeper)

        # Refresh loan from database
        self.loan.refresh_from_db()

        # Check that remaining balance decreased
        self.assertLess(self.loan.remaining_balance, self.loan.total_payable)

    @patch("notifications.services.send_sms", return_value=True)
    def test_payment_must_match_next_installment_exactly(self, mock_send_sms):
        schedule = PaymentSchedule.objects.filter(loan=self.loan).order_by("due_date").first()
        with self.assertRaisesMessage(ValueError, "Payment must match the next installment amount exactly"):
            record_payment(self.loan.id, schedule.amount_due - Decimal("1.00"), self.bookkeeper)

    @patch("notifications.services.send_sms", return_value=True)
    def test_due_date_reminder_sends_notification_sms(self, mock_send_sms):
        schedule = PaymentSchedule.objects.filter(loan=self.loan).order_by("due_date").first()
        schedule.due_date = timezone.now().date() + timedelta(days=2)
        schedule.save(update_fields=["due_date"])

        sent_count = send_due_date_reminders(days_ahead=3)

        self.assertEqual(sent_count, 1)
        self.assertTrue(Notification.objects.filter(
            user=self.member,
            type=Notification.Type.PAYMENT_REMINDER,
            message__contains=f"Loan #{self.loan.id}",
        ).exists())
        mock_send_sms.assert_called_once()

    @patch("notifications.services.send_sms", return_value=True)
    def test_update_overdue_schedules_sends_overdue_sms(self, mock_send_sms):
        schedule = PaymentSchedule.objects.filter(loan=self.loan).order_by("due_date").first()
        schedule.due_date = timezone.now().date() - timedelta(days=1)
        schedule.save(update_fields=["due_date"])

        updated_count = update_overdue_schedules()

        self.assertEqual(updated_count, 1)
        self.assertTrue(Notification.objects.filter(
            user=self.member,
            type=Notification.Type.LOAN_OVERDUE,
            message__contains="is now overdue",
        ).exists())
        mock_send_sms.assert_called_once()
