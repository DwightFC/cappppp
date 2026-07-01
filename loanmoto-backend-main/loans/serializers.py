from rest_framework import serializers
from loans.models import LoanApplication, Loan, LoanApplicationDocument
from loans.services import validate_active_loan_principal_limit
from payments.models import PaymentSchedule

class LoanApplicationDocumentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = LoanApplicationDocument
        fields = ['id', 'name', 'file_url', 'uploaded_at']

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return None


class LoanApplicationSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(source='member', read_only=True)
    member_id = serializers.IntegerField(source='member.id', read_only=True)
    applied_at = serializers.DateTimeField(read_only=True)
    credit_score = serializers.SerializerMethodField()
    credit_rating = serializers.SerializerMethodField()
    documents = LoanApplicationDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = LoanApplication
        fields = ['id', 'user', 'member_id', 'amount_requested', 'loan_type', 'interest_type', 'purpose', 'status', 'applied_at', 'risk_score_snapshot', 'credit_score', 'credit_rating', 'amount_paid', 'documents']

    def get_credit_score(self, obj):
        return obj.member.credit_score if hasattr(obj.member, 'credit_score') else None

    def get_credit_rating(self, obj):
        return obj.member.credit_rating if hasattr(obj.member, 'credit_rating') else None

    def validate_amount_requested(self, value):
        if value < 1000:
            raise serializers.ValidationError("Loan amount must be at least 1,000.")
        if value > 20000:
            raise serializers.ValidationError("Loan amount cannot exceed 20,000.")
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            try:
                validate_active_loan_principal_limit(request.user, value)
            except ValueError as exc:
                raise serializers.ValidationError(str(exc))
        return value

class LoanSerializer(serializers.ModelSerializer):
    application = LoanApplicationSerializer(read_only=True)
    next_payment_due_date = serializers.SerializerMethodField()
    next_payment_amount_due = serializers.SerializerMethodField()
    next_payment_status = serializers.SerializerMethodField()
    overdue_schedule_count = serializers.SerializerMethodField()
    default_trigger = serializers.SerializerMethodField()
    default_reason = serializers.SerializerMethodField()

    class Meta:
        model = Loan
        fields = [
            'id', 'application', 'principal', 'interest_rate',
            'total_payable', 'monthly_due', 'remaining_balance', 'status', 'disbursed_at',
            'next_payment_due_date', 'next_payment_amount_due', 'next_payment_status',
            'overdue_schedule_count', 'default_trigger', 'default_reason'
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

    def get_overdue_schedule_count(self, obj):
        return obj.schedules.filter(status=PaymentSchedule.Status.OVERDUE).count()

    def get_default_trigger(self, obj):
        overdue_count = self.get_overdue_schedule_count(obj)
        if obj.status == Loan.Status.DEFAULTED:
            return f"{overdue_count} overdue schedule(s); default threshold is 3."
        if overdue_count >= 3:
            return f"{overdue_count} overdue schedule(s); eligible for default review."
        return f"{overdue_count}/3 overdue schedules."

    def get_default_reason(self, obj):
        overdue_count = self.get_overdue_schedule_count(obj)
        if obj.status == Loan.Status.DEFAULTED:
            return "Marked DEFAULTED after reaching at least 3 overdue payment schedules."
        if overdue_count >= 3:
            return "At the default threshold; this active loan will be marked DEFAULTED when the default check runs."
        return "Not defaulted; default threshold is 3 overdue payment schedules."
