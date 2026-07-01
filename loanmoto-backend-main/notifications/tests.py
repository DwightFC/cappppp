from unittest.mock import Mock, patch

from django.test import TestCase, override_settings

from notifications.sms import send_sms_many


class SmsProviderTest(TestCase):
    @override_settings(
        SMS_PROVIDER_MODE="basic_json",
        SMS_PROVIDER_URL="http://122.202.125.129:8080/message",
        SMS_BASIC_USERNAME="sms",
        SMS_BASIC_PASSWORD="secret",
    )
    @patch("notifications.sms.requests.post")
    def test_basic_json_provider_payload(self, mock_post):
        response = Mock()
        response.ok = True
        response.headers = {"content-type": "application/json"}
        response.json.return_value = {"status": "ok"}
        mock_post.return_value = response

        sent = send_sms_many(["+19162255887", "+19162255888"], "Hello, doctors!")

        self.assertTrue(sent)
        mock_post.assert_called_once_with(
            "http://122.202.125.129:8080/message",
            json={
                "textMessage": {"text": "Hello, doctors!"},
                "phoneNumbers": ["+19162255887", "+19162255888"],
            },
            auth=("sms", "secret"),
            headers={"Content-Type": "application/json"},
            timeout=10,
        )

    @override_settings(
        SMS_PROVIDER_MODE="semaphore",
        SMS_PROVIDER_URL="https://semaphore.co/api/v4/messages",
        SMS_API_KEY="api-key",
        SMS_SENDER_NAME="LoanMoto",
    )
    @patch("notifications.sms.requests.post")
    def test_semaphore_provider_still_works(self, mock_post):
        response = Mock()
        response.ok = True
        response.headers = {}
        response.text = "OK"
        mock_post.return_value = response

        sent = send_sms_many(["09170000000"], "LoanMoto test")

        self.assertTrue(sent)
        mock_post.assert_called_once_with(
            "https://semaphore.co/api/v4/messages",
            params={
                "apikey": "api-key",
                "sendername": "LoanMoto",
                "message": "LoanMoto test",
                "number": "09170000000",
            },
            timeout=10,
        )

# Create your tests here.
