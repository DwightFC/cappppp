from django.core.management.base import BaseCommand

from payments.services import send_due_date_reminders, update_overdue_schedules


class Command(BaseCommand):
    help = "Send payment due-date reminders and overdue SMS notifications."

    def add_arguments(self, parser):
        parser.add_argument(
            "--days-ahead",
            type=int,
            default=3,
            help="Send reminders for payments due within this many days.",
        )

    def handle(self, *args, **options):
        overdue_count = update_overdue_schedules()
        reminder_count = send_due_date_reminders(days_ahead=options["days_ahead"])

        self.stdout.write(self.style.SUCCESS(
            f"Marked {overdue_count} schedule(s) overdue and sent {reminder_count} due-date reminder(s)."
        ))
