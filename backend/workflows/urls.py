

from django.urls import path

from .views import (
    WorkflowListCreateView,
    WorkflowDetailView,
    WorkflowRequestListCreateView,
    WorkflowRequestDetailView,
    ReviewRequestView,
    ManagerInboxView,
    WorkflowRequestHistoryView,
    DashboardAnalyticsView,
)

urlpatterns = [
    path(
        '',
        WorkflowListCreateView.as_view(),
        name='workflow_list_create'
    ),

    path(
        '<int:pk>/',
        WorkflowDetailView.as_view(),
        name='workflow_detail'
    ),

    path(
        'requests/',
        WorkflowRequestListCreateView.as_view(),
        name='request_list_create'
    ),

    path(
        'requests/<int:pk>/',
        WorkflowRequestDetailView.as_view(),
        name='request_detail'
    ),

    path(
        'requests/<int:pk>/review/',
        ReviewRequestView.as_view(),
        name='request_review'
    ),

    path(
        'manager/inbox/',
        ManagerInboxView.as_view(),
        name='manager_inbox'
    ),

    path(
        'requests/<int:pk>/history/',
        WorkflowRequestHistoryView.as_view(),
        name='request_history'
    ),

    path(
        'analytics/',
        DashboardAnalyticsView.as_view(),
        name='dashboard_analytics'
    ),
]
