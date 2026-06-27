from django.urls import path
from notifications.views import NotificationListView, NotificationReadView, NotificationMarkAllReadView, TestSmsView

urlpatterns = [
    path("", NotificationListView.as_view(), name="notifications"),
    path("<int:notification_id>/read/", NotificationReadView.as_view(), name="notifications-mark-read"),
    path("mark-all-read/", NotificationMarkAllReadView.as_view(), name="notifications-mark-all-read"),
    path("test-sms/", TestSmsView.as_view(), name="notifications-test-sms"),
]