
from rest_framework import serializers

from .models import (
    Workflow,
    WorkflowRequest,
    WorkflowRequestHistory,
)


class WorkflowSerializer(serializers.ModelSerializer):

    created_by = serializers.CharField(
        source='created_by.username',
        read_only=True
    )

    class Meta:
        model = Workflow

        fields = [
            'id',
            'name',
            'description',
            'created_by',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'created_by',
            'created_at',
            'updated_at',
        ]


class WorkflowRequestSerializer(serializers.ModelSerializer):

    submitted_by = serializers.CharField(
        source='submitted_by.username',
        read_only=True
    )

    reviewed_by = serializers.CharField(
        source='reviewed_by.username',
        read_only=True
    )

    workflow_name = serializers.CharField(
        source='workflow.name',
        read_only=True
    )

    class Meta:
        model = WorkflowRequest

        fields = [
            'id',
            'workflow',
            'workflow_name',
            'submitted_by',
            'title',
            'description',
            'status',
            'reviewed_by',
            'review_comment',
            'submitted_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'submitted_by',
            'status',
            'reviewed_by',
            'review_comment',
            'submitted_at',
            'updated_at',
        ]

    def validate_workflow(self, value):

        if value.status != 'ACTIVE':
            raise serializers.ValidationError(
                "You cannot submit a request to an inactive workflow."
            )

        return value


class ReviewRequestSerializer(serializers.ModelSerializer):

    class Meta:
        model = WorkflowRequest

        fields = [
            'status',
            'review_comment',
        ]

    def validate_status(self, value):

        if value not in ['APPROVED', 'REJECTED']:
            raise serializers.ValidationError(
                "Status must be APPROVED or REJECTED."
            )

        return value

    def validate(self, attrs):

        if self.instance.status in ['APPROVED', 'REJECTED']:
            raise serializers.ValidationError(
                "This request has already been reviewed."
            )

        return attrs


class WorkflowRequestHistorySerializer(serializers.ModelSerializer):

    action_by = serializers.CharField(
        source='action_by.username',
        read_only=True
    )

    class Meta:
        model = WorkflowRequestHistory

        fields = [
            'id',
            'workflow_request',
            'action_by',
            'previous_status',
            'new_status',
            'comment',
            'created_at',
        ]

        read_only_fields = fields