from django.db import transaction
from loans.models import Loan
from .models import Payment, PaymentSchedule
from django.utils import timezone
from audit.services import log_action
from payments.models import PaymentSchedule
from accounts.services import update_credit_score

from accounts.permissions import require_role, enforce_loan_access
from accounts.models import User
from django.core.exceptions import PermissionDenied
from decimal import Decimal


from notifications.services import create_notification
from notifications.models import Notification

def record_payment(loan_id, amount, user):
    from loans.models import Loan
    from .models import Payment, PaymentSchedule

    # -----------------------------
    # Role Enforcement
    # -----------------------------
    require_role(user, [
        User.Role.BOOKKEEPER,
        User.Role.TREASURER
    ])

    amount = Decimal(str(amount))

    if amount <= 0:
        raise ValueError("Invalid payment amount.")

    with transaction.atomic():

        # Lock loan row
        loan = Loan.objects.select_for_update().get(id=loan_id)

        # Prevent overpayment (optional — you can remove if you want credit system)
        if amount > loan.remaining_balance:
            amount = loan.remaining_balance

        # Prevent duplicate rapid recording (basic fraud protection)
        today = timezone.now().date()
        if Payment.objects.filter(
            loan=loan,
            recorded_by=user,
            payment_date__date=today
        ).exists():
            raise ValueError("Duplicate payment detected.")

        old_data = {
            "remaining_balance": str(loan.remaining_balance)
        }

        # Create payment record
        payment = Payment.objects.create(
            loan=loan,
            amount_paid=amount,
            recorded_by=user,
            payment_date=timezone.now(),
            is_late=False
        )

        # Update remaining balance
        loan.remaining_balance = Decimal(str(loan.remaining_balance)) - amount

        if loan.remaining_balance <= 0:
            loan.status = Loan.Status.COMPLETED

        loan.save()

        # -----------------------------
        # Update Payment Schedule (Locked)
        # -----------------------------
        schedules = PaymentSchedule.objects.select_for_update().filter(
            loan=loan,
            status=PaymentSchedule.Status.PENDING
        ).order_by("due_date")

        remaining = amount

        now_date = timezone.now().date()

        for sched in schedules:
            if remaining <= 0:
                break

            is_late = now_date > sched.due_date

            if remaining >= Decimal(str(sched.amount_due)):
                remaining -= Decimal(str(sched.amount_due))
                sched.amount_due = Decimal("0.00")
                sched.status = PaymentSchedule.Status.PAID
            else:
                sched.amount_due = Decimal(str(sched.amount_due)) - remaining
                remaining = Decimal("0.00")

            # Mark late only if not paid
            if is_late and sched.status != PaymentSchedule.Status.PAID:
                sched.status = PaymentSchedule.Status.OVERDUE
                payment.is_late = True

            sched.save()

        payment.save()

        update_credit_score(loan.application.member)

        next_schedule = PaymentSchedule.objects.filter(
            loan=loan,
            status=PaymentSchedule.Status.PENDING,
            amount_due__gt=0
        ).order_by("due_date").first()
        next_due_date = next_schedule.due_date.strftime('%Y-%m-%d') if next_schedule else "N/A"

        new_data = {
            "remaining_balance": str(loan.remaining_balance),
            "payment_id": payment.id
        }

        log_action(
            user,
            "Payment Recorded",
            loan,
            old_data,
            new_data
        )

        create_notification(
            loan.application.member,
            (
                f"Payment of {amount} recorded for Loan #{loan.id} on {timezone.now().date().strftime('%Y-%m-%d')}. "
                f"Remaining balance: {loan.remaining_balance}. Next payment deadline: {next_due_date}."
            ),
            Notification.Type.PAYMENT_RECORDED
        )

        overdue_schedules = PaymentSchedule.objects.filter(
            loan=loan,
            status=PaymentSchedule.Status.OVERDUE
        )
        if overdue_schedules.exists():
            overdue_amount = sum(sched.amount_due for sched in overdue_schedules)
            overdue_next = overdue_schedules.order_by('due_date').first().due_date.strftime('%Y-%m-%d')
            create_notification(
                loan.application.member,
                (
                    f"Loan #{loan.id} has overdue payment(s) totaling {overdue_amount}. "
                    f"Please settle overdue amounts by {overdue_next} to avoid default."
                ),
                Notification.Type.LOAN_OVERDUE
            )

        return payment
    

def early_payoff(loan_id, user):
    """
    Pays off the entire remaining balance of a loan.
    Marks loan as completed and closes all schedules.
    """

    with transaction.atomic():

        loan = Loan.objects.select_for_update().get(id=loan_id)

        # Permission enforcement
        enforce_loan_access(user, loan)

        if loan.remaining_balance <= Decimal("0"):
            raise ValueError("Loan already fully paid.")

        if loan.status != Loan.Status.ACTIVE:
            raise ValueError("Loan is not active.")

        payoff_amount = loan.remaining_balance

        # Capture old state
        old_data = {
            "remaining_balance": str(loan.remaining_balance),
            "status": loan.status
        }

        # Record payment
        payment = Payment.objects.create(
            loan=loan,
            amount_paid=payoff_amount,
            payment_date=timezone.now(),
            recorded_by=user,
            is_late=False
        )

        # Close all remaining schedules
        PaymentSchedule.objects.filter(
            loan=loan,
            status=PaymentSchedule.Status.PENDING
        ).update(status=PaymentSchedule.Status.PAID)

        # Update loan
        loan.remaining_balance = Decimal("0")
        loan.status = Loan.Status.COMPLETED
        loan.save()

        update_credit_score(loan.application.member)

        # Audit log
        new_data = {
            "remaining_balance": str(loan.remaining_balance),
            "status": loan.status,
            "payment_id": payment.id
        }

        log_action(user, "Loan Early Payoff", loan, old_data, new_data)

        return payment
    

def get_all_payments_for_user(user):
    """
    Returns queryset of payments user is allowed to see.
    """

    # GM / Treasurer → see all
    if user.role in [User.Role.GM, User.Role.TREASURER]:
        return Payment.objects.select_related(
            "loan",
            "loan__application",
            "recorded_by"
        ).all().order_by("-payment_date")

    # Bookkeeper → optionally see all or only their own
    if user.role == User.Role.BOOKKEEPER:
        return Payment.objects.select_related(
            "loan",
            "loan__application",
            "recorded_by"
        ).all().order_by("-payment_date")

    # Member → only payments tied to their own loans
    return Payment.objects.select_related(
        "loan",
        "loan__application",
        "recorded_by"
    ).filter(
        loan__application__member=user
    ).order_by("-payment_date")


def get_all_schedules_for_user(user):
    """
    Returns queryset of payment schedules user can see.
    """

    # GM / Treasurer
    if user.role in [User.Role.GM, User.Role.TREASURER]:
        return PaymentSchedule.objects.select_related(
            "loan",
            "loan__application"
        ).all()

    # Bookkeeper
    if user.role == User.Role.BOOKKEEPER:
        return PaymentSchedule.objects.select_related(
            "loan",
            "loan__application"
        ).all()

    # Member
    return PaymentSchedule.objects.select_related(
        "loan",
        "loan__application"
    ).filter(
        loan__application__member=user
    )


def update_overdue_schedules():
    """
    Marks payment schedules as OVERDUE if their due_date has passed.
    """

    today = timezone.now().date()

    overdue_schedules = PaymentSchedule.objects.filter(
        status=PaymentSchedule.Status.PENDING,
        due_date__lt=today
    )

    updated_count = overdue_schedules.update(
        status=PaymentSchedule.Status.OVERDUE
    )

    return updated_count