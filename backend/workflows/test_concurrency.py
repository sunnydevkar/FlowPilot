
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import patch

from django.contrib.auth.models import User
from django.db import close_old_connections
from django.test import TransactionTestCase, override_settings

from rest_framework.test import APIClient

from accounts.models import Profile
from .models import (
    Workflow,
    WorkflowRequest,
    WorkflowRequestHistory,
)


@override_settings(
    ALLOWED_HOSTS=['testserver', '127.0.0.1', 'localhost']
)
class ReviewConcurrencyTest(TransactionTestCase):

    reset_sequences = True

    def setUp(self):

        self.employee = User.objects.create_user(
            username='concurrency_employee',
            password='TestPassword123!'
        )

        Profile.objects.create(
            user=self.employee,
            role='EMPLOYEE'
        )

        self.manager1 = User.objects.create_user(
            username='concurrency_manager1',
            password='TestPassword123!'
        )

        Profile.objects.create(
            user=self.manager1,
            role='MANAGER'
        )

        self.manager2 = User.objects.create_user(
            username='concurrency_manager2',
            password='TestPassword123!'
        )

        Profile.objects.create(
            user=self.manager2,
            role='MANAGER'
        )

        self.workflow = Workflow.objects.create(
            name='Concurrency Test Workflow',
            description='Testing simultaneous reviews.',
            created_by=self.employee,
            status='ACTIVE'
        )

        self.workflow_request = WorkflowRequest.objects.create(
            workflow=self.workflow,
            submitted_by=self.employee,
            title='Concurrency Test Request',
            description='Testing simultaneous manager reviews.',
            status='PENDING'
        )

        WorkflowRequestHistory.objects.create(
            workflow_request=self.workflow_request,
            action_by=self.employee,
            previous_status='',
            new_status='PENDING',
            comment='Request submitted.'
        )

    @patch('workflows.views.send_request_status_email_task.delay')
    def test_two_managers_cannot_review_same_request_simultaneously(
        self,
        mocked_email
    ):

        barrier = Barrier(2)

        request_url = (
            f'/api/workflows/requests/'
            f'{self.workflow_request.id}/review/'
        )

        def submit_review(manager_id, review_status):

            close_old_connections()

            try:

                manager = User.objects.get(id=manager_id)

                client = APIClient()
                client.force_authenticate(user=manager)

                barrier.wait(timeout=10)

                response = client.patch(
                    request_url,
                    {
                        'status': review_status,
                        'review_comment': (
                            f'Concurrent review: {review_status}'
                        )
                    },
                    format='json',
                    HTTP_HOST='testserver'
                )

                response_data = getattr(
                    response,
                    'data',
                    response.content.decode(
                        'utf-8',
                        errors='replace'
                    )
                )

                return {
                    'manager': manager.username,
                    'status_code': response.status_code,
                    'response': response_data,
                }

            finally:

                close_old_connections()

        with ThreadPoolExecutor(max_workers=2) as executor:

            future1 = executor.submit(
                submit_review,
                self.manager1.id,
                'APPROVED'
            )

            future2 = executor.submit(
                submit_review,
                self.manager2.id,
                'REJECTED'
            )

            result1 = future1.result(timeout=30)
            result2 = future2.result(timeout=30)

        print('\nManager 1 Result:', result1)
        print('Manager 2 Result:', result2)

        status_codes = [
            result1['status_code'],
            result2['status_code'],
        ]

        self.assertCountEqual(
            status_codes,
            [200, 400],
            msg=(
                f'Unexpected results: {result1}, {result2}'
            )
        )

        self.workflow_request.refresh_from_db()

        print(
            '\nFinal Request Status:',
            self.workflow_request.status
        )

        print(
            'Final Reviewer:',
            self.workflow_request.reviewed_by.username
        )

        self.assertIn(
            self.workflow_request.status,
            ['APPROVED', 'REJECTED']
        )

        self.assertIn(
            self.workflow_request.reviewed_by_id,
            [self.manager1.id, self.manager2.id]
        )

        history_count = WorkflowRequestHistory.objects.filter(
            workflow_request=self.workflow_request
        ).count()

        print('Final History Count:', history_count)

        self.assertEqual(history_count, 2)

        print('Email Task Call Count:', mocked_email.call_count)

        self.assertEqual(mocked_email.call_count, 1)