from rest_framework import serializers
from loans.models import LoanApplication, Loan
from payments.models import PaymentSchedule

class LoanApplicationSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(source='member', read_only=True)
    member_id = serializers.IntegerField(source='member.id', read_only=True)
    applied_at = serializers.DateTimeField(read_only=True)
    credit_score = serializers.SerializerMethodField()
    credit_rating = serializers.SerializerMethodField()

    class Meta:
        model = LoanApplication
        fields = ['id', 'user', 'member_id', 'amount_requested', 'loan_type', 'interest_type', 'purpose', 'status', 'applied_at', 'risk_score_snapshot', 'credit_score', 'credit_rating', 'amount_paid']

    def get_credit_score(self, obj):
        return obj.member.credit_score if hasattr(obj.member, 'credit_score') else None

    def get_credit_rating(self, obj):
        return obj.member.credit_rating if hasattr(obj.member, 'credit_rating') else None

    def validate_amount_requested(self, value):
        if value < 1000:
            raise serializers.ValidationError("Loan amount must be at least 1,000.")
        if value > 20000:
            raise serializers.ValidationError("Loan amount cannot exceed 20,000.")
        return value

class LoanSerializer(serializers.ModelSerializer):
    application = LoanApplicationSerializer(read_only=True)
    next_payment_due_date = serializers.SerializerMethodField()
    next_payment_amount_due = serializers.SerializerMethodField()
    next_payment_status = serializers.SerializerMethodField()

    class Meta:
        model = Loan
        fields = [
            'id', 'application', 'principal', 'interest_rate',
            'total_payable', 'monthly_due', 'remaining_balance', 'status', 'disbursed_at',
            'next_payment_due_date', 'next_payment_amount_due', 'next_payment_status'
        ]

    def _get_next_schedule(self, obj):
        return obj.schedules.filter(
            status__in=[PaymentSchedule.Status.PENDING, PaymentSchedule.Status.OVERDUE],
            amount_due__gt=0,
        ).order_by('due_date').first()

    def get_next_payment_due_date(self, obj):
        schedule = self._get_next_schedule(obj)
        return schedule.due_date.isoformat() if schedule else None

    def get_next_payment_amount_due(self, obj):
        schedule = self._get_next_schedule(obj)
        return str(schedule.amount_due) if schedule else None

    def get_next_payment_status(self, obj):
        schedule = self._get_next_schedule(obj)
        return schedule.status if schedule else None
