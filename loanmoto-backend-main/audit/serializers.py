from rest_framework import serializers
from audit.models import AuditLog

class AuditLogSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField()
    user_role = serializers.CharField(source='user.role', read_only=True)

    class Meta:
        model = AuditLog
        fields = [
            'id', 'user', 'user_role', 'action_type', 'model_name', 'object_id',
            'old_value', 'new_value', 'timestamp'
        ]
