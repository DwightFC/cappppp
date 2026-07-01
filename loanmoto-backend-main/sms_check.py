import os

import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'loanmoto.settings')
django.setup()

from accounts.models import User
from django.conf import settings
from notifications.sms import send_sms


def mask_secret(value):
    if not value:
        return 'not configured'
    if len(value) <= 4:
        return '****'
    return f'{value[:2]}****{value[-2:]}'


def main():
    print('SMS_API_KEY', mask_secret(settings.SMS_API_KEY))
    print('SMS_PROVIDER_URL', settings.SMS_PROVIDER_URL)
    print('SMS_SENDER_NAME', settings.SMS_SENDER_NAME)
    print('send_sms callable', callable(send_sms))

    users = User.objects.exclude(phone_number__isnull=True).exclude(phone_number__exact='')
    print('total users with phone:', users.count())
    for user in users[:20]:
        print('USER', user.username, user.phone_number)


if __name__ == '__main__':
    main()
