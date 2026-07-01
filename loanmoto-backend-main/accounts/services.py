from decimal import Decimal
from django.utils import timezone
from loans.models import Loan
from payments.models import Payment, PaymentSchedule
from accounts.models import User
from audit.services import log_action


def update_credit_score(user):
    score = 500
    loans = Loan.objects.filter(application__member=user)

    completed_loans = loans.filter(status=Loan.Status.COMPLETED).count()
    score += completed_loans * 15

    late_payments = Payment.objects.filter(
        loan__in=loans,
        is_late=True
    ).count()
    score -= late_payments * 10

    overdue_loan_count = PaymentSchedule.objects.filter(
        loan__in=loans,
        status=PaymentSchedule.Status.OVERDUE
    ).values("loan_id").distinct().count()
    score -= overdue_loan_count * 60

    defaulted_loans = loans.filter(status=Loan.Status.DEFAULTED).count()
    score -= defaulted_loans * 120

    membership_days = (timezone.now() - user.created_at).days
    if membership_days >= 365:
        score += 10

    score = max(300, min(score, 850))

    if score >= 750:
        rating = "Excellent"
    elif score >= 650:
        rating = "Good"
    elif score >= 400:
        rating = "Fair"
    else:
        rating = "High Risk"

    user.credit_score = score
    user.credit_rating = rating
    user.save(update_fields=["credit_score", "credit_rating"])

    return score


def approve_user_verification(user_id, admin_user):

    user = User.objects.get(id=user_id)

    old_data = {
        "verification_status": user.verification_status
    }

    user.verification_status = "APPROVED"
    user.is_verified = True
    user.save()

    new_data = {
        "verification_status": user.verification_status
    }

    log_action(admin_user, "User Verified", user, old_data, new_data)

    return user


def reject_user_verification(user_id, admin_user):

    user = User.objects.get(id=user_id)

    old_data = {
        "verification_status": user.verification_status
    }

    user.verification_status = "REJECTED"
    user.is_verified = False
    user.save()

    new_data = {
        "verification_status": user.verification_status
    }

    log_action(admin_user, "User Verification Rejected", user, old_data, new_data)

    return user
