from django.db import transaction
from decimal import Decimal
from django.db.models import Sum
from .models import Loan, LoanApplication
from payments.models import PaymentSchedule
from django.utils import timezone
from datetime import timedelta
from audit.services import log_action
from accounts.permissions import require_role
from accounts.models import User
from accounts.services import update_credit_score
from notifications.services import create_notification
from notifications.models import Notification

MAX_ACTIVE_LOAN_PRINCIPAL = Decimal("20000.00")
MAX_ACTIVE_LOAN_COUNT = 2
HIGH_RISK_SCORE_THRESHOLD = 400


def member_has_unpaid_loans(member):
    return Loan.objects.filter(
        application__member=member,
        remaining_balance__gt=0,
    ).exists()


def member_is_high_risk(member):
    score = update_credit_score(member)
    member.refresh_from_db(fields=["credit_score", "credit_rating"])
    rating = str(member.credit_rating or "").strip().lower()
    return score < HIGH_RISK_SCORE_THRESHOLD or rating in {"high risk", "high", "poor"}


def validate_high_risk_loan_restriction(member):
    if member_is_high_risk(member) and member_has_unpaid_loans(member):
        raise ValueError(
            "High-risk members with unpaid loans cannot apply for a new loan. "
            "Please pay off all outstanding loans before applying again."
        )


def get_active_loan_principal_total(member):
    total = Loan.objects.filter(
        application__member=member,
        status=Loan.Status.ACTIVE,
    ).aggregate(total=Sum("principal"))["total"]

    return total or Decimal("0.00")


def get_active_loan_count(member):
    return Loan.objects.filter(
        application__member=member,
        status=Loan.Status.ACTIVE,
    ).count()


def get_pending_loan_application_count(member, exclude_application_id=None):
    queryset = LoanApplication.objects.filter(
        member=member,
        status=LoanApplication.Status.PENDING,
    )
    if exclude_application_id is not None:
        queryset = queryset.exclude(id=exclude_application_id)
    return queryset.count()


def get_open_loan_count(member, exclude_application_id=None):
    return get_active_loan_count(member) + get_pending_loan_application_count(
        member,
        exclude_application_id=exclude_application_id,
    )


def validate_active_loan_principal_limit(member, requested_amount, exclude_application_id=None):
    validate_high_risk_loan_restriction(member)

    open_loan_count = get_open_loan_count(member, exclude_application_id=exclude_application_id)
    if open_loan_count >= MAX_ACTIVE_LOAN_COUNT:
        raise ValueError(
            "Open loan count limit exceeded. "
            f"Members can have at most {MAX_ACTIVE_LOAN_COUNT} pending and active loans combined."
        )

    requested_amount = Decimal(str(requested_amount))
    active_total = get_active_loan_principal_total(member)
    projected_total = active_total + requested_amount

    if projected_total > MAX_ACTIVE_LOAN_PRINCIPAL:
        remaining_capacity = max(Decimal("0.00"), MAX_ACTIVE_LOAN_PRINCIPAL - active_total)
        raise ValueError(
            "Active loan principal limit exceeded. "
            f"Members can have at most {MAX_ACTIVE_LOAN_PRINCIPAL:,.2f} in active loans. "
            f"Remaining available amount: {remaining_capacity:,.2f}."
        )


def calculate_payment_schedule_amounts(principal, interest_rate, duration_months, interest_type):
    principal = Decimal(str(principal))
    monthly_rate = Decimal(str(interest_rate)) / Decimal("100")
    duration_months = max(1, int(duration_months))

    if interest_type == "diminishing":
        monthly_principal = principal / Decimal(duration_months)
        remaining_principal = principal
        amounts = []
        for _month in range(duration_months):
            interest = remaining_principal * monthly_rate
            amounts.append(monthly_principal + interest)
            remaining_principal -= monthly_principal
        return amounts

    interest = principal * monthly_rate * Decimal(duration_months)
    total_payable = principal + interest
    return [total_payable / Decimal(duration_months) for _month in range(duration_months)]


def generate_payment_schedule(loan, duration_months):
    schedule_amounts = calculate_payment_schedule_amounts(
        loan.principal,
        loan.interest_rate,
        duration_months,
        loan.application.interest_type,
    )
    for month, amount_due in enumerate(schedule_amounts):
        PaymentSchedule.objects.create(
            loan=loan,
            due_date=timezone.now().date() + timedelta(days=30 * (month + 1)),
            amount_due=amount_due
        )

def mark_loan_defaulted(system_user):
    """
    Marks loans as DEFAULTED if they have 3 or more overdue schedules.
    """

    with transaction.atomic():

        loans = Loan.objects.filter(
            status=Loan.Status.ACTIVE
        )

        defaulted_loans = []

        for loan in loans:

            overdue_count = PaymentSchedule.objects.filter(
                loan=loan,
                status=PaymentSchedule.Status.OVERDUE
            ).count()

            if overdue_count >= 3:

                old_data = {
                    "status": loan.status,
                    "remaining_balance": str(loan.remaining_balance)
                }

                loan.status = Loan.Status.DEFAULTED
                loan.save()

                update_credit_score(loan.application.member)

                new_data = {
                    "status": loan.status,
                    "overdue_schedules": overdue_count
                }

                log_action(system_user, "Loan Defaulted", loan, old_data, new_data)

                create_notification(
                    loan.application.member,
                    (
                        f"Loan #{loan.id} has been marked DEFAULTED after {overdue_count} overdue payments. "
                        f"Remaining balance: {loan.remaining_balance}. Please contact support for next steps."
                    ),
                    Notification.Type.LOAN_OVERDUE
                )

                defaulted_loans.append(loan.id)

        return defaulted_loans


def approve_loan(application_id, interest_rate, duration_months, user):
    from loans.models import LoanApplication
    from payments.models import PaymentSchedule
    from loans.models import Loan
    from django.db import transaction
    from decimal import Decimal
    from django.utils import timezone
    from datetime import timedelta
    from notifications.services import create_notification
    from notifications.models import Notification

    require_role(user, [User.Role.GM])

    with transaction.atomic():
        
        application = LoanApplication.objects.select_for_update().get(id=application_id)
        if application.status != LoanApplication.Status.PENDING:
            raise ValueError("Loan already processed.")

        validate_active_loan_principal_limit(
            application.member,
            application.amount_requested,
            exclude_application_id=application.id,
        )

        # Capture old data for audit
        old_data = {
            "status": application.status,
            "amount_requested": str(application.amount_requested)
        }

        # Calculate loan
        principal = application.amount_requested
        schedule_amounts = calculate_payment_schedule_amounts(
            principal,
            interest_rate,
            duration_months,
            application.interest_type,
        )
        total_payable = sum(schedule_amounts, Decimal("0.00"))
        monthly_due = total_payable / duration_months

        # Create loan
        loan = Loan.objects.create(
            application=application,
            principal=principal,
            interest_rate=interest_rate,
            total_payable=total_payable,
            monthly_due=monthly_due,
            remaining_balance=total_payable
        )

        # Generate schedule
        for month, amount_due in enumerate(schedule_amounts):
            PaymentSchedule.objects.create(
                loan=loan,
                due_date=timezone.now().date() + timedelta(days=30 * (month + 1)),
                amount_due=amount_due
            )

        # Update application
        application.status = LoanApplication.Status.APPROVED
        application.save()

        # Log audit
        new_data = {
            "status": application.status,
            "loan_id": loan.id,
            "total_payable": str(loan.total_payable)
        }
        log_action(user, "Loan Approved", application, old_data, new_data)

        first_due_date = (timezone.now().date() + timedelta(days=30)).strftime('%Y-%m-%d')
        create_notification(
            application.member,
            (
                f"Loan #{loan.id} approved for {application.member.username} by {user.username}. "
                f"Principal: {principal}, interest rate: {interest_rate}%. Total payable: {total_payable}. "
                f"Disbursed: {loan.disbursed_at.strftime('%Y-%m-%d')}. First payment due: {first_due_date}."
            ),
            Notification.Type.LOAN_APPROVED
        )

        return loan
    

def get_all_loans_for_user(user):
    """
    Returns queryset of loans user is allowed to see.
    """

    if not hasattr(user, 'role'):
        return Loan.objects.none()

    # GM / Treasurer see everything
    if user.role in [User.Role.GM, User.Role.TREASURER]:
        return Loan.objects.all()

    # Bookkeeper sees all loans (or restrict if needed)
    if user.role == User.Role.BOOKKEEPER:
        return Loan.objects.all()

    # Member sees only their own loans
    if user.role == User.Role.MEMBER:
        return Loan.objects.filter(application__member=user)

    return Loan.objects.none()

def reject_loan(application_id, user):
    """
    Rejects a pending loan application.
    Only GM can perform this action.
    """

    require_role(user, [User.Role.GM])

    with transaction.atomic():

        application = LoanApplication.objects.select_for_update().get(id=application_id)

        if application.status != LoanApplication.Status.PENDING:
            raise ValueError("Loan already processed.")

        # Capture old data
        old_data = {
            "status": application.status,
            "amount_requested": str(application.amount_requested)
        }

        # Update status
        application.status = LoanApplication.Status.REJECTED
        application.save()

        # Audit log
        new_data = {
            "status": application.status
        }

        log_action(user, "Loan Rejected", application, old_data, new_data)

        create_notification(
            application.member,
            (
                f"Loan application #{application.id} for {application.amount_requested} was rejected by {user.username}. "
                f"Please contact your manager for more information."
            ),
            Notification.Type.LOAN_OVERDUE
        )

        return application
