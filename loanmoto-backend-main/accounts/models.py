from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):

    class Role(models.TextChoices):
        GM = "GM", "General Manager"
        TREASURER = "TREASURER", "Treasurer"
        BOOKKEEPER = "BOOKKEEPER", "Bookkeeper"
        MEMBER = "MEMBER", "Member"

    class VerificationStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.MEMBER
    )

    credit_score = models.IntegerField(default=500)
    credit_rating = models.CharField(max_length=20, default="Fair")

    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING
    )

    phone_number = models.CharField(max_length=15, blank=True, null=True)
    terms_accepted_at = models.DateTimeField(blank=True, null=True)
    terms_version = models.CharField(max_length=20, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.username} ({self.role})"
    

class UserCredential(models.Model):

    class Type(models.TextChoices):
        VALID_ID = "VALID_ID", "Valid ID"
        PROOF_OF_ADDRESS = "PROOF_OF_ADDRESS", "Proof of Address"

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    file = models.FileField(upload_to="credentials/")
    type = models.CharField(max_length=50, choices=Type.choices)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.type}"
