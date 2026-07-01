import logging

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


def _normalize_phone_numbers(phone_numbers):
    if isinstance(phone_numbers, str):
        return [phone_numbers]
    return [number for number in (phone_numbers or []) if number]


def _is_successful_response(response):
    content_type = response.headers.get("content-type", "")
    if content_type.startswith("application/json"):
        response_data = response.json()
    else:
        response_data = None

    if not response.ok:
        logger.warning(
            "SMS send failed: status=%s, response=%s",
            response.status_code,
            response_data if response_data is not None else response.text,
        )
        return False

    if isinstance(response_data, dict):
        return response_data.get("success", False) or response_data.get("status", "").lower() in {"ok", "success", "sent"}

    return True


def _send_semaphore_sms(phone_numbers, message):
    api_key = settings.SMS_API_KEY
    if not api_key:
        logger.warning("SMS API key is not configured; skipping SMS send.")
        return False

    sent_any = False
    for phone_number in phone_numbers:
        payload = {
            "apikey": api_key,
            "sendername": settings.SMS_SENDER_NAME,
            "message": message,
            "number": phone_number,
        }
        response = requests.post(settings.SMS_PROVIDER_URL, params=payload, timeout=10)
        sent_any = _is_successful_response(response) or sent_any

    return sent_any


def _send_basic_json_sms(phone_numbers, message):
    username = settings.SMS_BASIC_USERNAME
    password = settings.SMS_BASIC_PASSWORD
    if not username or not password:
        logger.warning("SMS basic auth credentials are not configured; skipping SMS send.")
        return False

    payload = {
        "textMessage": {
            "text": message,
        },
        "phoneNumbers": phone_numbers,
    }
    response = requests.post(
        settings.SMS_PROVIDER_URL,
        json=payload,
        auth=(username, password),
        headers={"Content-Type": "application/json"},
        timeout=10,
    )
    return _is_successful_response(response)


def send_sms(phone_number, message):
    return send_sms_many([phone_number], message)


def send_sms_many(phone_numbers, message):
    numbers = _normalize_phone_numbers(phone_numbers)
    if not numbers:
        logger.warning("No phone number available for SMS recipient.")
        return False

    try:
        mode = str(settings.SMS_PROVIDER_MODE or "semaphore").lower()
        if mode in {"basic_json", "basic-json", "json_basic"}:
            success = _send_basic_json_sms(numbers, message)
        else:
            success = _send_semaphore_sms(numbers, message)

        if success:
            logger.info("SMS sent to %s", ", ".join(numbers))
            return True
    except Exception as exc:
        logger.exception("SMS send error for %s: %s", ", ".join(numbers), exc)

    return False
