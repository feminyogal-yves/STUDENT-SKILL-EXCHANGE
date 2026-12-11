from django.contrib.auth.models import User
from django.db.models import Q
from django.utils import timezone

from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode

from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    StudentProfile,
    Skill,
    StudentSkill,
    ExchangeRequest,
    SkillSession,
    Message,
    Review,
)

from .serializers import (
    UserSerializer,
    StudentProfileSerializer,
    SkillSerializer,
    StudentSkillSerializer,
    ExchangeRequestSerializer,
    SkillSessionSerializer,
    MessageSerializer,
    ReviewSerializer,
)


# ============================================================
# REGISTRATION
# ============================================================

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):

        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')
        full_name = request.data.get('full_name')

        if not all([
            username,
            email,
            password,
            full_name
        ]):
            return Response(
                {
                    'error': (
                        'Username, email, password and '
                        'full name are required.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(
            username=username
        ).exists():

            return Response(
                {
                    'error': 'Username already exists.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(
            email=email
        ).exists():

            return Response(
                {
                    'error': 'Email already exists.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password
        )

        profile = StudentProfile.objects.create(
            user=user,
            full_name=full_name
        )

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                'message': 'Registration successful.',

                'user': UserSerializer(
                    user
                ).data,

                'profile': StudentProfileSerializer(
                    profile
                ).data,

                'access': str(
                    refresh.access_token
                ),

                'refresh': str(refresh),
            },
            status=status.HTTP_201_CREATED
        )


# ============================================================
# CURRENT USER
# ============================================================

class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):

        profile = StudentProfile.objects.filter(
            user=request.user
        ).first()

        return Response(
            {
                'user': UserSerializer(
                    request.user
                ).data,

                'profile': (
                    StudentProfileSerializer(
                        profile
                    ).data
                    if profile
                    else None
                ),
            }
        )


# ============================================================
# PROFILE
# ============================================================

class StudentProfileViewSet(
    viewsets.ModelViewSet
):
    serializer_class = StudentProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        return StudentProfile.objects.filter(
            user=self.request.user
        )

    def perform_update(self, serializer):

        serializer.save()


# ============================================================
# SKILLS
# ============================================================

class SkillViewSet(
    viewsets.ModelViewSet
):
    serializer_class = SkillSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        queryset = Skill.objects.all().order_by(
            'name'
        )

        search = self.request.query_params.get(
            'search'
        )

        if search:

            queryset = queryset.filter(
                Q(name__icontains=search) |
                Q(category__icontains=search) |
                Q(description__icontains=search)
            )

        category = self.request.query_params.get(
            'category'
        )

        if category:

            queryset = queryset.filter(
                category__iexact=category
            )

        return queryset


# ============================================================
# STUDENT SKILLS
# ============================================================


class StudentSkillViewSet(viewsets.ModelViewSet):
    serializer_class = StudentSkillSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        profile = StudentProfile.objects.filter(
            user=self.request.user
        ).first()

        if not profile:
            return StudentSkill.objects.none()

        return StudentSkill.objects.filter(
            student=profile
        ).select_related(
            'skill'
        )

    def perform_create(self, serializer):
        profile = StudentProfile.objects.get(
            user=self.request.user
        )

        serializer.save(student=profile)

    @action(
        detail=False,
        methods=['get'],
        url_path='discover'
    )
    def discover(self, request):
        profile = StudentProfile.objects.filter(
            user=request.user
        ).first()

        queryset = StudentSkill.objects.filter(
            skill_type='offered'
        ).exclude(
            student=profile
        ).select_related(
            'student',
            'student__user',
            'skill'
        ).order_by('-created_at')

        search = request.query_params.get('search')

        if search:
            queryset = queryset.filter(
                Q(skill__name__icontains=search) |
                Q(skill__category__icontains=search) |
                Q(student__full_name__icontains=search)
            )

        category = request.query_params.get('category')

        if category:
            queryset = queryset.filter(
                skill__category__iexact=category
            )

        serializer = self.get_serializer(
            queryset,
            many=True
        )

        return Response(serializer.data)



# ============================================================
# EXCHANGE REQUESTS
# ============================================================

class ExchangeRequestViewSet(
    viewsets.ModelViewSet
):
    serializer_class = ExchangeRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        profile = StudentProfile.objects.filter(
            user=self.request.user
        ).first()

        if not profile:
            return ExchangeRequest.objects.none()

        return ExchangeRequest.objects.filter(
            Q(requester=profile) |
            Q(recipient=profile)
        ).select_related(
            'requester',
            'recipient',
            'offered_skill',
            'wanted_skill'
        ).order_by(
            '-created_at'
        )

    def perform_create(self, serializer):

        profile = StudentProfile.objects.get(
            user=self.request.user
        )

        serializer.save(
            requester=profile,
            status=ExchangeRequest.PENDING
        )

    @action(
        detail=True,
        methods=['post']
    )
    def accept(self, request, pk=None):

        exchange_request = self.get_object()

        profile = StudentProfile.objects.get(
            user=request.user
        )

        if exchange_request.recipient != profile:

            return Response(
                {
                    'error':
                    'Only the recipient can accept this request.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        exchange_request.status = (
            ExchangeRequest.ACCEPTED
        )

        exchange_request.save()

        return Response(
            {
                'message':
                'Exchange request accepted.',

                'request':
                ExchangeRequestSerializer(
                    exchange_request
                ).data
            }
        )

    @action(
        detail=True,
        methods=['post']
    )
    def reject(self, request, pk=None):

        exchange_request = self.get_object()

        profile = StudentProfile.objects.get(
            user=request.user
        )

        if exchange_request.recipient != profile:

            return Response(
                {
                    'error':
                    'Only the recipient can reject this request.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        exchange_request.status = (
            ExchangeRequest.REJECTED
        )

        exchange_request.save()

        return Response(
            {
                'message':
                'Exchange request rejected.'
            }
        )

    @action(
        detail=True,
        methods=['post']
    )
    def cancel(self, request, pk=None):

        exchange_request = self.get_object()

        profile = StudentProfile.objects.get(
            user=request.user
        )

        if exchange_request.requester != profile:

            return Response(
                {
                    'error':
                    'Only the requester can cancel this request.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        exchange_request.status = (
            ExchangeRequest.CANCELLED
        )

        exchange_request.save()

        return Response(
            {
                'message':
                'Exchange request cancelled.'
            }
        )


# ============================================================
# SESSIONS
# ============================================================

class SkillSessionViewSet(
    viewsets.ModelViewSet
):
    serializer_class = SkillSessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        profile = StudentProfile.objects.filter(
            user=self.request.user
        ).first()

        if not profile:
            return SkillSession.objects.none()

        return SkillSession.objects.filter(
            Q(organizer=profile) |
            Q(peer=profile)
        ).select_related(
            'organizer',
            'peer',
            'offered_skill',
            'wanted_skill'
        ).order_by(
            'scheduled_at'
        )

    def perform_create(self, serializer):

        profile = StudentProfile.objects.get(
            user=self.request.user
        )

        serializer.save(
            organizer=profile,
            status=SkillSession.SCHEDULED
        )

    @action(
        detail=True,
        methods=['post']
    )
    def complete(self, request, pk=None):

        session = self.get_object()

        profile = StudentProfile.objects.get(
            user=request.user
        )

        if (
            session.organizer != profile
            and
            session.peer != profile
        ):

            return Response(
                {
                    'error':
                    'You are not part of this session.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        session.status = SkillSession.COMPLETED
        session.completed_at = timezone.now()

        session.save()

        return Response(
            {
                'message':
                'Session marked as completed.',

                'session':
                SkillSessionSerializer(
                    session
                ).data
            }
        )

    @action(
        detail=True,
        methods=['post']
    )
    def cancel(self, request, pk=None):

        session = self.get_object()

        profile = StudentProfile.objects.get(
            user=request.user
        )

        if (
            session.organizer != profile
            and
            session.peer != profile
        ):

            return Response(
                {
                    'error':
                    'You are not part of this session.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        session.status = SkillSession.CANCELLED

        session.save()

        return Response(
            {
                'message':
                'Session cancelled.'
            }
        )


# ============================================================
# MESSAGES
# ============================================================

class MessageViewSet(
    viewsets.ModelViewSet
):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        profile = StudentProfile.objects.filter(
            user=self.request.user
        ).first()

        if not profile:
            return Message.objects.none()

        return Message.objects.filter(
            Q(sender=profile) |
            Q(receiver=profile)
        ).select_related(
            'sender',
            'receiver'
        ).order_by(
            'created_at'
        )

    def perform_create(self, serializer):

        profile = StudentProfile.objects.get(
            user=self.request.user
        )

        serializer.save(
            sender=profile
        )

    @action(
        detail=True,
        methods=['post']
    )
    def mark_read(self, request, pk=None):

        message = self.get_object()

        profile = StudentProfile.objects.get(
            user=request.user
        )

        if message.receiver != profile:

            return Response(
                {
                    'error':
                    'Only the receiver can mark this message as read.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        message.is_read = True

        message.save()

        return Response(
            {
                'message':
                'Message marked as read.'
            }
        )


# ============================================================
# REVIEWS
# ============================================================

class ReviewViewSet(
    viewsets.ModelViewSet
):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        profile = StudentProfile.objects.filter(
            user=self.request.user
        ).first()

        if not profile:
            return Review.objects.none()

        return Review.objects.filter(
            Q(reviewer=profile) |
            Q(reviewed_student=profile)
        ).select_related(
            'reviewer',
            'reviewed_student',
            'session'
        ).order_by(
            '-created_at'
        )

    def perform_create(self, serializer):

        profile = StudentProfile.objects.get(
            user=self.request.user
        )

        session_id = self.request.data.get(
            'session'
        )

        try:

            session = SkillSession.objects.get(
                id=session_id
            )

        except SkillSession.DoesNotExist:

            raise serializers.ValidationError(
                {
                    'session':
                    'Session does not exist.'
                }
            )

        if session.status != SkillSession.COMPLETED:

            raise serializers.ValidationError(
                {
                    'session':
                    'You can only review a completed session.'
                }
            )

        if (
            session.organizer != profile
            and
            session.peer != profile
        ):

            raise serializers.ValidationError(
                {
                    'session':
                    'You were not part of this session.'
                }
            )

        if session.organizer == profile:

            reviewed_student = session.peer

        else:

            reviewed_student = session.organizer

        serializer.save(
            reviewer=profile,
            reviewed_student=reviewed_student
        )
        # ============================================================
# PASSWORD RESET
# ============================================================


class PasswordResetRequestView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        email = request.data.get('email', '').strip()

        if not email:
            return Response(
                {
                    'message': (
                        'If an account exists with that email, '
                        'a password reset link will be sent.'
                    )
                },
                status=status.HTTP_200_OK
            )

        users = User.objects.filter(
            email__iexact=email,
            is_active=True
        )

        for user in users:

            uid = urlsafe_base64_encode(
                force_bytes(user.pk)
            )

            token = default_token_generator.make_token(
                user
            )

            print("\n--- GENERATED TOKEN DEBUG ---")
            print("Generated token length:", len(token))
            print("Contains equals sign:", "=" in token)
            print("-----------------------------\n")

            reset_link = (
                f"http://localhost:5173/reset-password/"
                f"{uid}/{token}"
            )

            print("\n--- PLAIN RESET LINK ---")
            print(reset_link)
            print("------------------------\n")

            subject = "Student Skill Exchange - Password Reset"

            message = f"""
Hello {user.username},

We received a request to reset your Student Skill Exchange password.

Click the link below to create a new password:

{reset_link}

If you did not request this password reset, you can ignore this email.

Regards,
Student Skill Exchange Team
"""

            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=False
            )

        return Response(
            {
                'message': (
                    'If an account exists with that email, '
                    'a password reset link will be sent.'
                )
            },
            status=status.HTTP_200_OK
        )


class PasswordResetConfirmView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        uid = request.data.get('uid')
        token = request.data.get('token')

        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')

        # Check required fields
        if not all([uid, token, new_password, confirm_password]):
            return Response(
                {'error': 'All fields are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check whether passwords match
        if new_password != confirm_password:
            return Response(
                {'error': 'Passwords do not match.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Find the user
        try:
            user_id = force_str(urlsafe_base64_decode(uid))

            user = User.objects.get(
                pk=user_id,
                is_active=True
            )

        except (
            TypeError,
            ValueError,
            OverflowError,
            User.DoesNotExist
        ):
            return Response(
                {'error': 'Invalid or expired reset link.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Debug token validation
        token_is_valid = default_token_generator.check_token(user, token)

        print("\n--- PASSWORD RESET DEBUG ---")
        print("UID received:", uid)
        print("User ID found:", user.pk)
        print("Token length:", len(token))
        print("Token valid:", token_is_valid)
        print("----------------------------\n")

        if not token_is_valid:
            return Response(
                {'error': 'Invalid or expired reset link.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate the new password
        try:
            validate_password(new_password, user)

        except ValidationError as error:
            return Response(
                {'error': list(error.messages)},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Save the new password
        user.set_password(new_password)
        user.save()

        return Response(
            {'message': 'Your password has been reset successfully.'},
            status=status.HTTP_200_OK
        )
