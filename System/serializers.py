from django.contrib.auth.models import User
from rest_framework import serializers

from .models import (
    StudentProfile,
    Skill,
    StudentSkill,
    ExchangeRequest,
    SkillSession,
    Message,
    Review,
)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email']


class StudentProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    email = serializers.EmailField(
        source='user.email',
        read_only=True
    )

    class Meta:
        model = StudentProfile
        fields = [
            'id',
            'username',
            'email',
            'full_name',
            'bio',
            'profile_picture',
            'created_at',
            'updated_at',
        ]


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = [
            'id',
            'name',
            'category',
            'description',
            'created_at',
        ]


class StudentSkillSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source='student.full_name',
        read_only=True
    )

    skill_name = serializers.CharField(
        source='skill.name',
        read_only=True
    )

    skill_category = serializers.CharField(
        source='skill.category',
        read_only=True
    )

    class Meta:
        model = StudentSkill
        fields = [
            'id',
            'student',
            'student_name',
            'skill',
            'skill_name',
            'skill_category',
            'skill_type',
            'proficiency_level',
            'created_at',
        ]

        read_only_fields = [
            'student',
        ]


class ExchangeRequestSerializer(serializers.ModelSerializer):
    requester_name = serializers.CharField(
        source='requester.full_name',
        read_only=True
    )

    recipient_name = serializers.CharField(
        source='recipient.full_name',
        read_only=True
    )

    offered_skill_name = serializers.CharField(
        source='offered_skill.name',
        read_only=True
    )

    wanted_skill_name = serializers.CharField(
        source='wanted_skill.name',
        read_only=True
    )

    class Meta:
        model = ExchangeRequest
        fields = [
            'id',
            'requester',
            'requester_name',
            'recipient',
            'recipient_name',
            'offered_skill',
            'offered_skill_name',
            'wanted_skill',
            'wanted_skill_name',
            'message',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'requester',
            'status',
            'created_at',
            'updated_at',
        ]


class SkillSessionSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(
        source='organizer.full_name',
        read_only=True
    )

    peer_name = serializers.CharField(
        source='peer.full_name',
        read_only=True
    )

    offered_skill_name = serializers.CharField(
        source='offered_skill.name',
        read_only=True
    )

    wanted_skill_name = serializers.CharField(
        source='wanted_skill.name',
        read_only=True
    )

    class Meta:
        model = SkillSession
        fields = [
            'id',
            'organizer',
            'organizer_name',
            'peer',
            'peer_name',
            'offered_skill',
            'offered_skill_name',
            'wanted_skill',
            'wanted_skill_name',
            'topic',
            'scheduled_at',
            'duration_minutes',
            'status',
            'completed_at',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'organizer',
            'status',
            'completed_at',
            'created_at',
            'updated_at',
        ]


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(
        source='sender.full_name',
        read_only=True
    )

    receiver_name = serializers.CharField(
        source='receiver.full_name',
        read_only=True
    )

    class Meta:
        model = Message
        fields = [
            'id',
            'sender',
            'sender_name',
            'receiver',
            'receiver_name',
            'message',
            'is_read',
            'created_at',
        ]

        read_only_fields = [
            'sender',
            'is_read',
            'created_at',
        ]


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(
        source='reviewer.full_name',
        read_only=True
    )

    reviewed_student_name = serializers.CharField(
        source='reviewed_student.full_name',
        read_only=True
    )

    class Meta:
        model = Review
        fields = [
            'id',
            'reviewer',
            'reviewer_name',
            'reviewed_student',
            'reviewed_student_name',
            'session',
            'rating',
            'comment',
            'created_at',
        ]

        read_only_fields = [
            'reviewer',
            'reviewed_student',
            'created_at',
        ]

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                'Rating must be between 1 and 5.'
            )

        return value