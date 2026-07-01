from django.contrib import admin
from .models import LoanApplication, Loan, LoanApplicationDocument
admin.site.register(LoanApplication)
admin.site.register(Loan)
admin.site.register(LoanApplicationDocument)
