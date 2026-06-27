import logging

from notifications.models import Notification
from .sms import send_sms


def create_notification(user, message, notification_type):

    Notification.objects.create(
        user=user,
        message=message,
        type=notification_type
    )

    if user and user.phone_number:
        success = send_sms(user.phone_number, message)
        if not success:
            logger = logging.getLogger(__name__)
            logger.warning("Failed to send SMS notification for user %s", user.id)