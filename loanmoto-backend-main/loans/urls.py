from django.urls import path, include
from loans.views import LoanListView, LoanDetailView, ApproveLoanView, RejectLoanView, LoanApplicationListView, LoanApplicationCreateView, UpdateApplicationPaymentView

urlpatterns = [
    path('', LoanListView.as_view(), name='loan-list'),
    path('applications/', LoanApplicationListView.as_view(), name='loan-application-list'),
    path('applications/create/', LoanApplicationCreateView.as_view(), name='loan-application-create'),
    path('<int:pk>/', LoanDetailView.as_view(), name='loan-detail'),
    path('<int:application_id>/approve/', ApproveLoanView.as_view(), name='loan-approve'),
    path('<int:application_id>/reject/', RejectLoanView.as_view(), name='loan-reject'),
    path('<int:application_id>/payment/', UpdateApplicationPaymentView.as_view(), name='update-payment'),
]