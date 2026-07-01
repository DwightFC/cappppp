from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

class LoanApplication(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    member = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="loan_applications"
    )

    amount_requested = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(1000), MaxValueValidator(20000)]
    )
    class LoanType(models.TextChoices):
        PERSONAL = 'PERSONAL', 'Personal Loan'
        EMERGENCY = 'EMERGENCY', 'Emergency Loan'
        BUSINESS = 'BUSINESS', 'Business Loan'

    class InterestType(models.TextChoices):
        FLAT = 'flat', 'Flat rate'
        DIMINISHING = 'diminishing', 'Diminishing rate'

    loan_type = models.CharField(max_length=20, choices=LoanType.choices, default=LoanType.PERSONAL)
    interest_type = models.CharField(max_length=20, choices=InterestType.choices, default=InterestType.FLAT)
    purpose = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    risk_score_snapshot = models.IntegerField(null=True, blank=True)
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0, null=True, blank=True)
    applied_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.member.username} - {self.amount_requested}"


class LoanApplicationDocument(models.Model):
    application = models.ForeignKey(
        LoanApplication,
        on_delete=models.CASCADE,
        related_name="documents"
    )
    file = models.FileField(upload_to="loan_application_documents/")
    name = models.CharField(max_length=255, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name or f"Document {self.id}"
     
class Loan(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        COMPLETED = "COMPLETED", "Completed"
        DEFAULTED = "DEFAULTED", "Defaulted"

    application = models.OneToOneField(LoanApplication, on_delete=models.PROTECT, related_name="loan")
    principal = models.DecimalField(max_digits=12, decimal_places=2)
    interest_rate = models.DecimalField(max_digits=5, decimal_places=2)
    total_payable = models.DecimalField(max_digits=12, decimal_places=2)
    monthly_due = models.DecimalField(max_digits=12, decimal_places=2)
    remaining_balance = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    disbursed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(check=models.Q(principal__gt=0), name="principal_gt_zero"),
            models.CheckConstraint(check=models.Q(interest_rate__gte=0), name="interest_non_negative"),
        ]

    def __str__(self):
        return f"Loan #{self.id} - {self.principal}"
