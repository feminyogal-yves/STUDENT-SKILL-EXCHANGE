from django.urls import path, include

from rest_framework.routers import DefaultRouter

from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .views import (
    RegisterView,
    CurrentUserView,
    StudentProfileViewSet,
    SkillViewSet,
    StudentSkillViewSet,
    ExchangeRequestViewSet,
    SkillSessionViewSet,
    MessageViewSet,
    ReviewViewSet,
    PasswordResetRequestView,
    PasswordResetConfirmView,
)


router = DefaultRouter()

router.register(
    r'profiles',
    StudentProfileViewSet,
    basename='profiles'
)

router.register(
    r'skills',
    SkillViewSet,
    basename='skills'
)

router.register(
    r'student-skills',
    StudentSkillViewSet,
    basename='student-skills'
)

router.register(
    r'exchange-requests',
    ExchangeRequestViewSet,
    basename='exchange-requests'
)

router.register(
    r'sessions',
    SkillSessionViewSet,
    basename='sessions'
)

router.register(
    r'messages',
    MessageViewSet,
    basename='messages'
)

router.register(
    r'reviews',
    ReviewViewSet,
    basename='reviews'
)


urlpatterns = [

    path(
        'register/',
        RegisterView.as_view(),
        name='register'
    ),

    path(
        'login/',
        TokenObtainPairView.as_view(),
        name='login'
    ),

    path(
        'token/refresh/',
        TokenRefreshView.as_view(),
        name='token-refresh'
    ),

    path(
        'me/',
        CurrentUserView.as_view(),
        name='current-user'
    ),

    path(
        '',
        include(router.urls)
    ),
    path(
    'password-reset/',
    PasswordResetRequestView.as_view(),
    name='password-reset'
),

path(
    'password-reset/confirm/',
    PasswordResetConfirmView.as_view(),
    name='password-reset-confirm'
),
]