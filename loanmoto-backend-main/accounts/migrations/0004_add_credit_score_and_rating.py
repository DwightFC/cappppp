from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0003_user_verification_status_alter_user_phone_number_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='credit_score',
            field=models.IntegerField(default=500),
        ),
        migrations.AddField(
            model_name='user',
            name='credit_rating',
            field=models.CharField(default='Fair', max_length=20),
        ),
    ]
