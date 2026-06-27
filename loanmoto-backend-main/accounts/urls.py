from django.urls import path
from accounts.views import ApproveUserView, RegisterView, UserInfoView, UserListView, LoginView, LogoutView

urlpatterns = [
    path('register/', RegisterView.as_view()),
    path('login/', LoginView.as_view()),
    path('logout/', LogoutView.as_view()),
    path('me/', UserInfoView.as_view()),
    path('users/', UserListView.as_view()),
    path('verify/<int:user_id>/approve/', ApproveUserView.as_view()),
]