from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator


class StudentProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile'
    )

    full_name = models.CharField(max_length=150)

    bio = models.TextField(blank=True)

    profile_picture = models.ImageField(
        upload_to='profile_pictures/',
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.full_name


class Skill(models.Model):

    CATEGORY_CHOICES = [
        ('Programming', 'Programming'),
        ('Languages', 'Languages'),
        ('Design', 'Design'),
        ('Business', 'Business'),
        ('Music', 'Music'),
        ('Photography', 'Photography'),
        ('Academic', 'Academic'),
        ('Other', 'Other'),
    ]

    name = models.CharField(max_length=100)

    category = models.CharField(
        max_length=100,
        choices=CATEGORY_CHOICES,
        default='Other'
    )

    description = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.category})"


class StudentSkill(models.Model):

    OFFERED = 'offered'
    WANTED = 'wanted'

    SKILL_TYPE_CHOICES = [
        (OFFERED, 'Offered'),
        (WANTED, 'Wanted'),
    ]

    student = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='student_skills'
    )

    skill = models.ForeignKey(
        Skill,
        on_delete=models.CASCADE,
        related_name='student_skills'
    )

    skill_type = models.CharField(
        max_length=20,
        choices=SKILL_TYPE_CHOICES
    )

    proficiency_level = models.CharField(
        max_length=50,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['student', 'skill', 'skill_type'],
                name='unique_student_skill_type'
            )
        ]

    def __str__(self):
        return (
            f"{self.student.full_name} - "
            f"{self.skill.name} ({self.skill_type})"
        )


class ExchangeRequest(models.Model):

    PENDING = 'pending'
    ACCEPTED = 'accepted'
    REJECTED = 'rejected'
    CANCELLED = 'cancelled'

    STATUS_CHOICES = [
        (PENDING, 'Pending'),
        (ACCEPTED, 'Accepted'),
        (REJECTED, 'Rejected'),
        (CANCELLED, 'Cancelled'),
    ]

    requester = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='sent_exchange_requests'
    )

    recipient = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='received_exchange_requests'
    )

    offered_skill = models.ForeignKey(
        Skill,
        on_delete=models.CASCADE,
        related_name='offered_exchange_requests'
    )

    wanted_skill = models.ForeignKey(
        Skill,
        on_delete=models.CASCADE,
        related_name='wanted_exchange_requests'
    )

    message = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=PENDING
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return (
            f"{self.requester.full_name} → "
            f"{self.recipient.full_name} "
            f"({self.status})"
        )


class SkillSession(models.Model):

    SCHEDULED = 'scheduled'
    COMPLETED = 'completed'
    CANCELLED = 'cancelled'

    STATUS_CHOICES = [
        (SCHEDULED, 'Scheduled'),
        (COMPLETED, 'Completed'),
        (CANCELLED, 'Cancelled'),
    ]

    organizer = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='organized_sessions'
    )

    peer = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='peer_sessions'
    )

    offered_skill = models.ForeignKey(
        Skill,
        on_delete=models.CASCADE,
        related_name='sessions_as_offered_skill'
    )

    wanted_skill = models.ForeignKey(
        Skill,
        on_delete=models.CASCADE,
        related_name='sessions_as_wanted_skill'
    )

    topic = models.CharField(max_length=200)

    scheduled_at = models.DateTimeField()

    duration_minutes = models.PositiveIntegerField(
        default=60
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=SCHEDULED
    )

    completed_at = models.DateTimeField(
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.topic} - {self.scheduled_at}"


class Message(models.Model):

    sender = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='sent_messages'
    )

    receiver = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='received_messages'
    )

    message = models.TextField()

    is_read = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return (
            f"{self.sender.full_name} → "
            f"{self.receiver.full_name}"
        )


class Review(models.Model):

    reviewer = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='given_reviews'
    )

    reviewed_student = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name='received_reviews'
    )

    session = models.ForeignKey(
        SkillSession,
        on_delete=models.CASCADE,
        related_name='reviews'
    )

    rating = models.PositiveIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5)
        ]
    )

    comment = models.TextField(
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['reviewer', 'session'],
                name='unique_reviewer_session'
            )
        ]

    def __str__(self):
        return (
            f"{self.reviewer.full_name} → "
            f"{self.reviewed_student.full_name}: "
            f"{self.rating}/5"
        )