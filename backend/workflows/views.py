
import logging

from django.utils import timezone
from datetime import date
from django.db.models.functions import TruncMonth
from django.db import transaction
from django.db.models import Count, Q

from rest_framework import generics, serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied

from drf_spectacular.utils import extend_schema, inline_serializer

from .models import (
    Workflow,
    WorkflowRequest,
    WorkflowRequestHistory,
)

from .serializers import (
    WorkflowSerializer,
    WorkflowRequestSerializer,
    ReviewRequestSerializer,
    WorkflowRequestHistorySerializer,
)

from .permissions import IsManager, IsAdmin, IsEmployee
from .tasks import send_request_status_email_task


logger = logging.getLogger(__name__)


# -----------------------------------------
# WORKFLOW LIST AND CREATE
# -----------------------------------------

class WorkflowListCreateView(generics.ListCreateAPIView):

    serializer_class = WorkflowSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsManager()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user

        if hasattr(user, 'profile') and user.profile.role in ['MANAGER', 'ADMIN']:
            return Workflow.objects.all()

        return Workflow.objects.filter(status='ACTIVE')

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


# -----------------------------------------
# WORKFLOW DETAIL, UPDATE AND DELETE
# -----------------------------------------

class WorkflowDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = WorkflowSerializer

    def get_permissions(self):

        if self.request.method == 'DELETE':
            return [IsAuthenticated(), IsAdmin()]

        if self.request.method in ['PUT', 'PATCH']:
            return [IsAuthenticated(), IsManager()]

        return [IsAuthenticated()]

    def get_queryset(self):

        user = self.request.user

        if (
            hasattr(user, 'profile')
            and user.profile.role in ['MANAGER', 'ADMIN']
        ):
            return Workflow.objects.all()

        return Workflow.objects.filter(status='ACTIVE')


# -----------------------------------------
# WORKFLOW REQUEST LIST AND CREATE
# -----------------------------------------

class WorkflowRequestListCreateView(generics.ListCreateAPIView):

    serializer_class = WorkflowRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsAuthenticated(), IsEmployee()]

        return [IsAuthenticated()]

    def get_queryset(self):

        return WorkflowRequest.objects.filter(
            submitted_by=self.request.user
        ).select_related(
            'workflow',
            'submitted_by',
            'reviewed_by'
        )

    @transaction.atomic
    def perform_create(self, serializer):

        request_obj = serializer.save(
            submitted_by=self.request.user
        )

        WorkflowRequestHistory.objects.create(
            workflow_request=request_obj,
            action_by=self.request.user,
            previous_status='',
            new_status=request_obj.status,
            comment='Request submitted.'
        )


# -----------------------------------------
# WORKFLOW REQUEST DETAIL
# -----------------------------------------

class WorkflowRequestDetailView(generics.RetrieveAPIView):

    serializer_class = WorkflowRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user

        if (
            hasattr(user, 'profile')
            and user.profile.role in ['MANAGER', 'ADMIN']
        ):

            return WorkflowRequest.objects.select_related(
                'workflow',
                'submitted_by',
                'reviewed_by'
            )

        return WorkflowRequest.objects.filter(
            submitted_by=user
        ).select_related(
            'workflow',
            'submitted_by',
            'reviewed_by'
        )


# -----------------------------------------
# REVIEW WORKFLOW REQUEST
# -----------------------------------------

class ReviewRequestView(generics.UpdateAPIView):

    serializer_class = ReviewRequestSerializer
    permission_classes = [IsAuthenticated, IsManager]

    queryset = WorkflowRequest.objects.select_for_update()

    @transaction.atomic
    def update(self, request, *args, **kwargs):

        return super().update(request, *args, **kwargs)

    def perform_update(self, serializer):

        request_obj = serializer.instance
        previous_status = request_obj.status

        # Status must be provided during review
        new_status = serializer.validated_data.get('status')

        if not new_status:
            from rest_framework.exceptions import ValidationError

            raise ValidationError({
                'status': 'Status is required for reviewing a request.'
            })

        # Prevent invalid status transitions
        if previous_status not in ['PENDING', 'IN_REVIEW']:

            from rest_framework.exceptions import ValidationError

            raise ValidationError({
                'status': 'This request cannot be reviewed in its current state.'
            })

        # Save review details
        request_obj = serializer.save(
            reviewed_by=self.request.user
        )

        # Create audit history
        WorkflowRequestHistory.objects.create(
            workflow_request=request_obj,
            action_by=self.request.user,
            previous_status=previous_status,
            new_status=request_obj.status,
            comment=request_obj.review_comment
        )

        # Queue email only after successful database commit
        def enqueue_email():

            try:

                send_request_status_email_task.delay(request_obj.id)

                logger.info(
                    "Email task queued for WorkflowRequest ID: %s",
                    request_obj.id
                )

            except Exception:

                logger.exception(
                    "Failed to queue email task for WorkflowRequest ID: %s",
                    request_obj.id
                )

        # Send email ONLY for APPROVED or REJECTED status
        if request_obj.status in ['APPROVED', 'REJECTED']:

            transaction.on_commit(enqueue_email)


# -----------------------------------------
# MANAGER INBOX
# -----------------------------------------

class ManagerInboxView(generics.ListAPIView):

    serializer_class = WorkflowRequestSerializer
    permission_classes = [IsAuthenticated, IsManager]

    def get_queryset(self):

        return WorkflowRequest.objects.filter(
            status='PENDING'
        ).select_related(
            'workflow',
            'submitted_by',
            'reviewed_by'
        )


# -----------------------------------------
# WORKFLOW REQUEST AUDIT HISTORY
# -----------------------------------------

class WorkflowRequestHistoryView(generics.ListAPIView):

    serializer_class = WorkflowRequestHistorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        user = self.request.user
        request_id = self.kwargs['pk']

        if not hasattr(user, 'profile'):
            raise PermissionDenied(
                'User profile not found.'
            )

        role = user.profile.role

        if role in ['MANAGER', 'ADMIN']:

            return WorkflowRequestHistory.objects.filter(
                workflow_request_id=request_id
            ).select_related(
                'action_by',
                'workflow_request'
            )

        if role == 'EMPLOYEE':

            return WorkflowRequestHistory.objects.filter(
                workflow_request_id=request_id,
                workflow_request__submitted_by=user
            ).select_related(
                'action_by',
                'workflow_request'
            )

        raise PermissionDenied(
            'You do not have permission to view audit history.'
        )


# -----------------------------------------
# DASHBOARD ANALYTICS
# -----------------------------------------

class DashboardAnalyticsView(APIView):

    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={
            200: inline_serializer(
                name='DashboardAnalyticsResponse',
                fields={
                    'role': serializers.CharField(),
                    'active_workflows': serializers.IntegerField(),
                    'total_requests': serializers.IntegerField(),
                    'pending_requests': serializers.IntegerField(),
                    'approved_requests': serializers.IntegerField(),
                    'rejected_requests': serializers.IntegerField(),
                    'in_review_requests': serializers.IntegerField(),
                    'approval_rate': serializers.FloatField(),
                    'monthly_data': serializers.ListField(
                        child=serializers.DictField()
                    ),
                    'workflow_data': serializers.ListField(
                        child=serializers.DictField()
                    ),
                    'employee_statistics': serializers.ListField(
                        child=serializers.DictField(),
                        required=False
                    ),
                }
            ),
            403: inline_serializer(
                name='DashboardAnalyticsError',
                fields={
                    'detail': serializers.CharField()
                }
            ),
        }
    )
    def get(self, request):

        user = request.user

        if not hasattr(user, 'profile'):
            return Response(
                {'detail': 'User profile not found.'},
                status=403
            )

        role = user.profile.role

        # Role-based request access
        if role in ['MANAGER', 'ADMIN']:
            requests = WorkflowRequest.objects.all()

        elif role == 'EMPLOYEE':
            requests = WorkflowRequest.objects.filter(
                submitted_by=user
            )

        else:
            return Response(
                {'detail': 'Invalid user role.'},
                status=403
            )

        # Active workflows
        active_workflows = Workflow.objects.filter(
            status='ACTIVE'
        ).count()

        # Request counts
        total_requests = requests.count()

        approved_requests = requests.filter(
            status='APPROVED'
        ).count()

        pending_requests = requests.filter(
            status='PENDING'
        ).count()

        rejected_requests = requests.filter(
            status='REJECTED'
        ).count()

        in_review_requests = requests.filter(
            status='IN_REVIEW'
        ).count()

        # Approval rate
        approval_rate = (
            round((approved_requests / total_requests) * 100, 2)
            if total_requests > 0 else 0
        )

        # -----------------------------------------
        # MONTHLY REQUEST DATA - LAST 6 MONTHS
        # -----------------------------------------

        today = timezone.localdate()

        current_month = today.replace(day=1)

        months = []

        for i in range(5, -1, -1):

            month_number = current_month.month - i
            year = current_month.year

            while month_number <= 0:
                month_number += 12
                year -= 1

            months.append(date(year, month_number, 1))

        monthly_start = months[0]

        monthly_queryset = requests.filter(
            submitted_at__date__gte=monthly_start
        ).annotate(
            month=TruncMonth('submitted_at')
        ).values(
            'month'
        ).annotate(
            total=Count('id')
        ).order_by('month')

        monthly_counts = {
            item['month'].strftime('%Y-%m'): item['total']
            for item in monthly_queryset
        }

        monthly_data = []

        for month in months:

            month_key = month.strftime('%Y-%m')

            monthly_data.append({
                'month': month.strftime('%b'),
                'requests': monthly_counts.get(month_key, 0)
            })

        # -----------------------------------------
        # WORKFLOW-WISE REQUEST DATA
        # -----------------------------------------

        workflow_queryset = requests.values(
            'workflow__name'
        ).annotate(
            total=Count('id')
        ).order_by('-total')

        workflow_data = [
            {
                'name': item['workflow__name'],
                'requests': item['total']
            }
            for item in workflow_queryset
        ]

        # -----------------------------------------
        # RESPONSE DATA
        # -----------------------------------------

        data = {
            'role': role,
            'active_workflows': active_workflows,
            'total_requests': total_requests,
            'pending_requests': pending_requests,
            'approved_requests': approved_requests,
            'rejected_requests': rejected_requests,
            'in_review_requests': in_review_requests,
            'approval_rate': approval_rate,
            'monthly_data': monthly_data,
            'workflow_data': workflow_data,
        }

        # Employee-wise statistics for managers/admins
        if role in ['MANAGER', 'ADMIN']:

            employee_statistics = requests.values(
                'submitted_by__username',
                'submitted_by__first_name',
                'submitted_by__last_name'
            ).annotate(
                total_requests=Count('id'),
                pending_requests=Count(
                    'id',
                    filter=Q(status='PENDING')
                ),
                approved_requests=Count(
                    'id',
                    filter=Q(status='APPROVED')
                ),
                rejected_requests=Count(
                    'id',
                    filter=Q(status='REJECTED')
                ),
            ).order_by('-total_requests')

            data['employee_statistics'] = list(
                employee_statistics
            )

        return Response(data)
