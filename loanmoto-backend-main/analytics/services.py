from decimal import Decimal
from django.utils import timezone
from django.db.models import Sum, F, Count, Q
from loans.models import Loan
from payments.models import Payment, PaymentSchedule
from analytics.models import RiskAssessment
from django.http import HttpResponse
import csv


def calculate_risk_score(user, requested_amount):
    loans = Loan.objects.filter(
        application__member=user
    )

    completed_loans = loans.filter(
        status=Loan.Status.COMPLETED
    ).count()

    defaulted_loans = loans.filter(
        status=Loan.Status.DEFAULTED
    ).count()

    late_payments = Payment.objects.filter(
        loan__in=loans,
        is_late=True
    ).count()

    overdue_schedules = PaymentSchedule.objects.filter(
        loan__in=loans,
        status=PaymentSchedule.Status.OVERDUE
    ).count()

    # ---------------------------------
    # Base from credit score
    # ---------------------------------
    credit_score = user.credit_score

    if credit_score >= 800:
        score = 60
    elif credit_score >= 700:
        score = 50
    elif credit_score >= 600:
        score = 40
    elif credit_score >= 500:
        score = 25
    else:
        score = 10

    # ---------------------------------
    # Positive factors
    # ---------------------------------
    score += completed_loans * 5

    membership_days = (
        timezone.now() - user.created_at
    ).days

    if membership_days >= 365:
        score += 5

    # ---------------------------------
    # Negative factors
    # ---------------------------------
    score -= late_payments * 10
    score -= overdue_schedules * 15
    score -= defaulted_loans * 30

    # ---------------------------------
    # Loan Amount Behavior Analysis
    # ---------------------------------
    previous_loans = loans.exclude(
        principal__isnull=True
    )

    if previous_loans.exists():

        average_loan = sum(
            loan.principal for loan in previous_loans
        ) / previous_loans.count()

        ratio = Decimal(str(requested_amount)) / average_loan

        if ratio >= 6:
            score -= 35
        elif ratio >= 4:
            score -= 20
        elif ratio >= 2:
            score -= 10

    # ---------------------------------
    # Clamp
    # ---------------------------------
    score = max(0, min(score, 100))

    # ---------------------------------
    # Category
    # ---------------------------------
    if score >= 80:
        category = "Low Risk"
    elif score >= 50:
        category = "Medium Risk"
    else:
        category = "High Risk"

    assessment = RiskAssessment.objects.create(
        member=user,
        score=score,
        category=category,
        evaluated_on=timezone.now()
    )

    return assessment


def get_total_loans_issued():
    """
    Returns total principal amount issued in loans.
    """

    result = Loan.objects.aggregate(
        total_loans=Sum("principal")
    )

    return result["total_loans"] or 0


def get_total_interest_revenue():
    """
    Calculates total realized interest revenue from completed loans.
    """

    result = Loan.objects.filter(
        Q(status=Loan.Status.COMPLETED) | Q(remaining_balance__lte=0)
    ).aggregate(
        interest_revenue=Sum(
            F("total_payable") - F("principal")
        )
    )

    return result["interest_revenue"] or 0



def get_delinquency_rate():
    """
    Percentage of loans with overdue payments.
    """

    total_loans = Loan.objects.count()

    if total_loans == 0:
        return 0

    overdue_loans = Loan.objects.filter(
        schedules__status=PaymentSchedule.Status.OVERDUE
    ).distinct().count()

    rate = (overdue_loans / total_loans) * 100

    return round(rate, 2)


def get_risk_distribution():
    """
    Returns count of loans by risk category.
    """

    distribution = RiskAssessment.objects.values(
        "category"
    ).annotate(
        total=Count("id")
    )

    return list(distribution)


def export_loans_csv():
    """
    Exports loan data into a CSV file.
    """

    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = 'attachment; filename="loans_report.csv"'

    writer = csv.writer(response)

    # Header row
    writer.writerow([
        "Loan ID",
        "Borrower",
        "Principal",
        "Interest Rate",
        "Total Payable",
        "Remaining Balance",
        "Status"
    ])

    loans = Loan.objects.select_related("application__member").all()

    for loan in loans:
        writer.writerow([
            loan.id,
            loan.application.member.username,
            loan.principal,
            loan.interest_rate,
            loan.total_payable,
            loan.remaining_balance,
            loan.status
        ])

    return response

def calculate_member_risk(member):
    """
    Calculates borrower risk based on payment behavior.
    """

    loans = Loan.objects.filter(application__member=member)

    overdue_count = PaymentSchedule.objects.filter(
        loan__in=loans,
        status=PaymentSchedule.Status.OVERDUE
    ).count()

    late_payments = Payment.objects.filter(
        loan__in=loans,
        is_late=True
    ).count()

    active_loans = loans.filter(status=Loan.Status.ACTIVE).count()

    score = 100
    score -= overdue_count * 15
    score -= late_payments * 10
    score -= active_loans * 5

    if score < 0:
        score = 0

    if score >= 80:
        category = "LOW"
    elif score >= 50:
        category = "MEDIUM"
    else:
        category = "HIGH"

    assessment = RiskAssessment.objects.create(
        member=member,
        score=score,
        category=category
    )

    return assessment








































# ________________________________________________--OPTIONAL
def get_member_dashboard(user):
    loans = Loan.objects.filter(application__member=user)
    total_due = sum([loan.remaining_balance for loan in loans])
    risk = RiskAssessment.objects.filter(member=user).order_by('-evaluated_on').first()
    return {
        "total_loans": loans.count(),
        "total_due": total_due,
        "latest_risk_score": risk.score if risk else None,
        "risk_category": risk.category if risk else None
    }