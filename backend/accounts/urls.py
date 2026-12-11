
from django.urls import path

from .views import (
    RegisterView,
    ProfileView,
    ProfileUpdateView,
    ChangePasswordView,
    LogoutView,
)

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),

    path('login/', TokenObtainPairView.as_view(), name='login'),

    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    path('profile/', ProfileView.as_view(), name='profile'),

    path('profile/update/', ProfileUpdateView.as_view(), name='profile_update'),

    path('change-password/', ChangePasswordView.as_view(), name='change_password'),

    path('logout/', LogoutView.as_view(), name='logout'),
]
