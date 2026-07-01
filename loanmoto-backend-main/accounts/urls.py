from django.urls import path
from accounts.views import AcceptTermsView, ApproveUserView, RegisterView, UploadCredentialView, UserDetailView, UserInfoView, UserListView, LoginView, LogoutView

urlpatterns = [
    path('register/', RegisterView.as_view()),
    path('login/', LoginView.as_view()),
    path('logout/', LogoutView.as_view()),
    path('me/', UserInfoView.as_view()),
    path('terms/accept/', AcceptTermsView.as_view()),
    path('credentials/upload/', UploadCredentialView.as_view()),
    path('users/', UserListView.as_view()),
    path('users/<int:pk>/', UserDetailView.as_view()),
    path('verify/<int:user_id>/approve/', ApproveUserView.as_view()),
]
