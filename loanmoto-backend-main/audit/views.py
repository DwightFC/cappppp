from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import BasicAuthentication
from audit.models import AuditLog
from audit.serializers import AuditLogSerializer
from accounts.permissions import require_role


class AuditLogListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [BasicAuthentication]
    serializer_class = AuditLogSerializer

    def get_queryset(self):
        require_role(self.request.user, [self.request.user.Role.GM])
        return AuditLog.objects.order_by('-timestamp')[:100]
