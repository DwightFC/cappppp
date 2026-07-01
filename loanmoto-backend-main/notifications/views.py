from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.db.models import Case, When, Value, IntegerField

from notifications.models import Notification
from .sms import send_sms_many


class NotificationListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        notifications = Notification.objects.filter(user=request.user).annotate(
            unread_first=Case(
                When(is_read=False, then=Value(0)),
                default=Value(1),
                output_field=IntegerField(),
            )
        ).order_by('unread_first', '-created_at')

        data = [
            {
                "id": n.id,
                "message": n.message,
                "type": n.type,
                "is_read": n.is_read,
                "created_at": n.created_at,
            }
            for n in notifications
        ]

        return Response(data)


class NotificationReadView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, notification_id):
        notification = get_object_or_404(Notification, id=notification_id, user=request.user)
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=['is_read'])
        return Response({"detail": "Notification marked as read.", "id": notification.id, "is_read": notification.is_read})


class NotificationMarkAllReadView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"detail": "Notifications marked as read.", "updated": updated}, status=status.HTTP_200_OK)


class TestSmsView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        numbers = request.data.get('numbers') or request.data.get('phoneNumbers')
        if not numbers:
            number = request.data.get('number') or user.phone_number
            numbers = [number] if number else []
        message = request.data.get('message') or f"Test SMS from LoanMoto for {user.username}."

        if not numbers:
            return Response({"detail": "No phone number provided and user profile has no phone number."}, status=400)

        success = send_sms_many(numbers, message)
        if success:
            return Response({"detail": "Test SMS sent.", "numbers": numbers})

        return Response({"detail": "Test SMS failed to send."}, status=500)
