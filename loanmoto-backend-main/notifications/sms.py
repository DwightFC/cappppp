import logging

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


def send_sms(phone_number, message):
    api_key = settings.SMS_API_KEY
    if not api_key:
        logger.warning("SMS API key is not configured; skipping SMS send.")
        return False

    if not phone_number:
        logger.warning("No phone number available for SMS recipient.")
        return False

    payload = {
        "apikey": api_key,
        "sendername": settings.SMS_SENDER_NAME,
        "message": message,
        "number": phone_number,
    }

    try:
        response = requests.post(settings.SMS_PROVIDER_URL, params=payload, timeout=10)
        content_type = response.headers.get("content-type", "")
        if content_type.startswith("application/json"):
            response_data = response.json()
        else:
            response_data = None

        success = False
        if response.ok:
            if isinstance(response_data, dict):
                success = response_data.get("success", False) or response_data.get("status", "").lower() == "ok"
            else:
                success = True

        if success:
            logger.info("SMS sent to %s", phone_number)
            return True

        logger.warning(
            "SMS send failed to %s: status=%s, response=%s",
            phone_number,
            response.status_code,
            response_data if response_data is not None else response.text,
        )
    except Exception as exc:
        logger.exception("SMS send error for %s: %s", phone_number, exc)

    return False
