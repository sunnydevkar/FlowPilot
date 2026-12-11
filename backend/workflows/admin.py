
from django.contrib import admin
from .models import (
    Workflow,
    WorkflowRequest,
    WorkflowRequestHistory,
)


@admin.register(Workflow)
class WorkflowAdmin(admin.ModelAdmin):

    list_display = ('name', 'created_by', 'status', 'created_at')

    list_filter = ('status', 'created_at')

    search_fields = ('name', 'description')


@admin.register(WorkflowRequest)
class WorkflowRequestAdmin(admin.ModelAdmin):

    list_display = (
        'title',
        'workflow',
        'submitted_by',
        'status',
        'reviewed_by',
        'submitted_at',
    )

    list_filter = ('status', 'submitted_at')

    search_fields = ('title', 'description', 'submitted_by__username')


@admin.register(WorkflowRequestHistory)
class WorkflowRequestHistoryAdmin(admin.ModelAdmin):

    list_display = (
        'workflow_request',
        'action_by',
        'previous_status',
        'new_status',
        'created_at',
    )

    list_filter = ('previous_status', 'new_status', 'created_at')

    search_fields = (
        'workflow_request__title',
        'action_by__username',
        'comment',
    )

    readonly_fields = (
        'workflow_request',
        'action_by',
        'previous_status',
        'new_status',
        'comment',
        'created_at',
    )
