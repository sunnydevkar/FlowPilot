
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from unittest.mock import patch

from accounts.models import Profile
from .models import Workflow, WorkflowRequest, WorkflowRequestHistory


class WorkflowAPITestCase(APITestCase):

    def setUp(self):
        self.workflow_url = '/api/workflows/'
        self.request_url = '/api/workflows/requests/'
        self.inbox_url = '/api/workflows/manager/inbox/'
        self.analytics_url = '/api/workflows/analytics/'

        self.employee = User.objects.create_user(
            username='workflow_employee',
            password='TestPassword123!'
        )
        Profile.objects.create(user=self.employee, role='EMPLOYEE')

        self.employee2 = User.objects.create_user(
            username='workflow_employee2',
            password='TestPassword123!'
        )
        Profile.objects.create(user=self.employee2, role='EMPLOYEE')

        self.manager = User.objects.create_user(
            username='workflow_manager',
            password='TestPassword123!'
        )
        Profile.objects.create(user=self.manager, role='MANAGER')

        self.admin = User.objects.create_user(
            username='workflow_admin',
            password='TestPassword123!'
        )
        Profile.objects.create(user=self.admin, role='ADMIN')

        self.workflow = Workflow.objects.create(
            name='Laptop Approval',
            description='Laptop purchase approval.',
            created_by=self.admin,
            status='ACTIVE'
        )

        self.inactive_workflow = Workflow.objects.create(
            name='Inactive Workflow',
            description='Inactive test workflow.',
            created_by=self.admin,
            status='INACTIVE'
        )

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def create_request(
        self,
        employee=None,
        workflow=None,
        request_status='PENDING'
    ):
        return WorkflowRequest.objects.create(
            workflow=workflow or self.workflow,
            submitted_by=employee or self.employee,
            title='Laptop Request',
            description='Requesting a new laptop.',
            status=request_status
        )

    # WORKFLOW CREATE AND LIST

    def test_manager_can_create_workflow(self):
        self.authenticate(self.manager)

        response = self.client.post(
            self.workflow_url,
            {
                'name': 'Travel Approval',
                'description': 'Travel expense approval.',
                'status': 'ACTIVE'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )
        self.assertTrue(
            Workflow.objects.filter(name='Travel Approval').exists()
        )

    def test_employee_cannot_create_workflow(self):
        self.authenticate(self.employee)

        response = self.client.post(
            self.workflow_url,
            {
                'name': 'Unauthorized Workflow',
                'description': 'Employee creation test.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_employee_sees_only_active_workflows(self):
        self.authenticate(self.employee)

        response = self.client.get(self.workflow_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        names = [item['name'] for item in response.data]
        self.assertIn('Laptop Approval', names)
        self.assertNotIn('Inactive Workflow', names)

    def test_manager_can_see_inactive_workflows(self):
        self.authenticate(self.manager)

        response = self.client.get(self.workflow_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        names = [item['name'] for item in response.data]
        self.assertIn('Inactive Workflow', names)

    # WORKFLOW UPDATE AND DELETE

    def test_manager_can_update_workflow(self):
        self.authenticate(self.manager)

        response = self.client.patch(
            f'{self.workflow_url}{self.workflow.id}/',
            {'name': 'Updated Laptop Approval'},
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.workflow.refresh_from_db()
        self.assertEqual(
            self.workflow.name,
            'Updated Laptop Approval'
        )

    def test_employee_cannot_update_workflow(self):
        self.authenticate(self.employee)

        response = self.client.patch(
            f'{self.workflow_url}{self.workflow.id}/',
            {'name': 'Unauthorized Update'},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_manager_cannot_delete_workflow(self):
        self.authenticate(self.manager)

        response = self.client.delete(
            f'{self.workflow_url}{self.workflow.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )
        self.assertTrue(
            Workflow.objects.filter(id=self.workflow.id).exists()
        )

    def test_employee_cannot_delete_workflow(self):
        self.authenticate(self.employee)

        response = self.client.delete(
            f'{self.workflow_url}{self.workflow.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

        self.assertTrue(
            Workflow.objects.filter(id=self.workflow.id).exists()
        )

    def test_admin_can_delete_workflow(self):
        self.authenticate(self.admin)

        response = self.client.delete(
            f'{self.workflow_url}{self.inactive_workflow.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT
        )
        self.assertFalse(
            Workflow.objects.filter(
                id=self.inactive_workflow.id
            ).exists()
        )

    # REQUEST SUBMISSION

    def test_employee_can_submit_request(self):
        self.authenticate(self.employee)

        response = self.client.post(
            self.request_url,
            {
                'workflow': self.workflow.id,
                'title': 'New Laptop Request',
                'description': 'Need a laptop for development.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        request_obj = WorkflowRequest.objects.get(
            title='New Laptop Request'
        )

        self.assertEqual(request_obj.submitted_by, self.employee)
        self.assertEqual(request_obj.status, 'PENDING')

        self.assertTrue(
            WorkflowRequestHistory.objects.filter(
                workflow_request=request_obj,
                new_status='PENDING',
                comment='Request submitted.'
            ).exists()
        )

    def test_manager_cannot_submit_request(self):
        self.authenticate(self.manager)

        response = self.client.post(
            self.request_url,
            {
                'workflow': self.workflow.id,
                'title': 'Manager Request',
                'description': 'Unauthorized submission.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_admin_cannot_submit_request(self):
        self.authenticate(self.admin)

        response = self.client.post(
            self.request_url,
            {
                'workflow': self.workflow.id,
                'title': 'Admin Request',
                'description': 'Unauthorized submission.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_employee_cannot_submit_to_inactive_workflow(self):
        self.authenticate(self.employee)

        response = self.client.post(
            self.request_url,
            {
                'workflow': self.inactive_workflow.id,
                'title': 'Inactive Workflow Request',
                'description': 'This request should fail.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    # REQUEST LIST AND DETAIL

    def test_employee_sees_only_own_requests(self):
        self.create_request(employee=self.employee)
        self.create_request(employee=self.employee2)

        self.authenticate(self.employee)

        response = self.client.get(self.request_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]['submitted_by'],
            self.employee.username
        )

    def test_employee_cannot_view_other_employee_request(self):
        other_request = self.create_request(employee=self.employee2)

        self.authenticate(self.employee)

        response = self.client.get(
            f'{self.request_url}{other_request.id}/'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )

    # MANAGER INBOX AND REVIEW

    def test_manager_can_view_pending_inbox(self):
        self.create_request(request_status='PENDING')
        self.create_request(
            employee=self.employee2,
            request_status='APPROVED'
        )

        self.authenticate(self.manager)

        response = self.client.get(self.inbox_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['status'], 'PENDING')

    def test_employee_cannot_access_manager_inbox(self):
        self.authenticate(self.employee)

        response = self.client.get(self.inbox_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_manager_can_approve_request_and_create_history(self):
        request_obj = self.create_request()
        self.authenticate(self.manager)

        with patch(
            'workflows.views.send_request_status_email_task.delay'
        ) as mocked_email:

            with self.captureOnCommitCallbacks(execute=True):
                response = self.client.patch(
                    f'{self.request_url}{request_obj.id}/review/',
                    {
                        'status': 'APPROVED',
                        'review_comment': 'Approved by manager.'
                    },
                    format='json'
                )

            mocked_email.assert_called_once_with(request_obj.id)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        request_obj.refresh_from_db()
        self.assertEqual(request_obj.status, 'APPROVED')
        self.assertEqual(request_obj.reviewed_by, self.manager)

        self.assertEqual(
            WorkflowRequestHistory.objects.filter(
                workflow_request=request_obj
            ).count(),
            1
        )

    def test_manager_can_reject_request(self):
        request_obj = self.create_request()
        self.authenticate(self.manager)

        with patch(
            'workflows.views.send_request_status_email_task.delay'
        ):
            with self.captureOnCommitCallbacks(execute=True):
                response = self.client.patch(
                    f'{self.request_url}{request_obj.id}/review/',
                    {
                        'status': 'REJECTED',
                        'review_comment': 'Rejected by manager.'
                    },
                    format='json'
                )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        request_obj.refresh_from_db()
        self.assertEqual(request_obj.status, 'REJECTED')

    def test_employee_cannot_review_request(self):
        request_obj = self.create_request()
        self.authenticate(self.employee)

        response = self.client.patch(
            f'{self.request_url}{request_obj.id}/review/',
            {
                'status': 'APPROVED',
                'review_comment': 'Unauthorized review.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

        request_obj.refresh_from_db()
        self.assertEqual(request_obj.status, 'PENDING')

    def test_duplicate_review_is_rejected(self):
        request_obj = self.create_request(request_status='APPROVED')
        self.authenticate(self.manager)

        response = self.client.patch(
            f'{self.request_url}{request_obj.id}/review/',
            {
                'status': 'REJECTED',
                'review_comment': 'Duplicate review attempt.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_invalid_review_status_is_rejected(self):
        request_obj = self.create_request()
        self.authenticate(self.manager)

        response = self.client.patch(
            f'{self.request_url}{request_obj.id}/review/',
            {
                'status': 'PENDING',
                'review_comment': 'Invalid status test.'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_review_without_status_is_rejected(self):
        request_obj = self.create_request()
        self.authenticate(self.manager)

        response = self.client.patch(
            f'{self.request_url}{request_obj.id}/review/',
            {'review_comment': 'Missing status test.'},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    # AUDIT HISTORY

    def test_employee_can_view_own_request_history(self):
        request_obj = self.create_request()

        WorkflowRequestHistory.objects.create(
            workflow_request=request_obj,
            action_by=self.employee,
            previous_status='',
            new_status='PENDING',
            comment='Request submitted.'
        )

        self.authenticate(self.employee)

        response = self.client.get(
            f'{self.request_url}{request_obj.id}/history/'
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_employee_cannot_view_other_employee_history(self):
        request_obj = self.create_request(employee=self.employee2)

        WorkflowRequestHistory.objects.create(
            workflow_request=request_obj,
            action_by=self.employee2,
            previous_status='',
            new_status='PENDING',
            comment='Request submitted.'
        )

        self.authenticate(self.employee)

        response = self.client.get(
            f'{self.request_url}{request_obj.id}/history/'
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_manager_can_view_any_request_history(self):
        request_obj = self.create_request(employee=self.employee2)

        WorkflowRequestHistory.objects.create(
            workflow_request=request_obj,
            action_by=self.employee2,
            previous_status='',
            new_status='PENDING',
            comment='Request submitted.'
        )

        self.authenticate(self.manager)

        response = self.client.get(
            f'{self.request_url}{request_obj.id}/history/'
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    # DASHBOARD ANALYTICS

    def test_employee_analytics_shows_only_own_requests(self):
        self.create_request(
            employee=self.employee,
            request_status='PENDING'
        )
        self.create_request(
            employee=self.employee,
            request_status='APPROVED'
        )
        self.create_request(
            employee=self.employee2,
            request_status='REJECTED'
        )

        self.authenticate(self.employee)

        response = self.client.get(self.analytics_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['role'], 'EMPLOYEE')
        self.assertEqual(response.data['total_requests'], 2)
        self.assertEqual(response.data['pending_requests'], 1)
        self.assertEqual(response.data['approved_requests'], 1)
        self.assertNotIn('employee_statistics', response.data)

    def test_manager_analytics_shows_all_requests(self):
        self.create_request(employee=self.employee)
        self.create_request(
            employee=self.employee2,
            request_status='APPROVED'
        )

        self.authenticate(self.manager)

        response = self.client.get(self.analytics_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['role'], 'MANAGER')
        self.assertEqual(response.data['total_requests'], 2)
        self.assertEqual(len(response.data['employee_statistics']), 2)

    def test_admin_analytics_access(self):
        self.create_request()
        self.authenticate(self.admin)

        response = self.client.get(self.analytics_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['role'], 'ADMIN')
        self.assertEqual(response.data['total_requests'], 1)

    def test_unauthenticated_user_cannot_access_analytics(self):
        response = self.client.get(self.analytics_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )
