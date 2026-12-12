from django.contrib import admin

from .models import (
    StudentProfile,
    Skill,
    StudentSkill,
    ExchangeRequest,
    SkillSession,
    Message,
    Review,
)


@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = (
        'full_name',
        'user',
        'created_at',
    )

    search_fields = (
        'full_name',
        'user__username',
        'user__email',
    )


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'category',
        'created_at',
    )

    search_fields = (
        'name',
        'category',
    )


@admin.register(StudentSkill)
class StudentSkillAdmin(admin.ModelAdmin):
    list_display = (
        'student',
        'skill',
        'skill_type',
        'proficiency_level',
    )

    list_filter = (
        'skill_type',
        'proficiency_level',
    )


@admin.register(ExchangeRequest)
class ExchangeRequestAdmin(admin.ModelAdmin):
    list_display = (
        'requester',
        'recipient',
        'offered_skill',
        'wanted_skill',
        'status',
        'created_at',
    )

    list_filter = (
        'status',
    )


@admin.register(SkillSession)
class SkillSessionAdmin(admin.ModelAdmin):
    list_display = (
        'topic',
        'organizer',
        'peer',
        'scheduled_at',
        'duration_minutes',
        'status',
    )

    list_filter = (
        'status',
    )


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = (
        'sender',
        'receiver',
        'is_read',
        'created_at',
    )

    list_filter = (
        'is_read',
    )


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = (
        'reviewer',
        'reviewed_student',
        'session',
        'rating',
        'created_at',
    )

    list_filter = (
        'rating',
    )