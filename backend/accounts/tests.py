
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status

from accounts.models import Profile


class AccountsAPITestCase(APITestCase):

    def setUp(self):

        self.register_url = '/api/accounts/register/'
        self.login_url = '/api/accounts/login/'
        self.refresh_url = '/api/accounts/token/refresh/'
        self.logout_url = '/api/accounts/logout/'
        self.profile_url = '/api/accounts/profile/'
        self.profile_update_url = '/api/accounts/profile/update/'
        self.change_password_url = '/api/accounts/change-password/'

        self.password = 'TestPassword123!'

        self.user = User.objects.create_user(
            username='accounts_test_user',
            email='accountstest@example.com',
            password=self.password,
            first_name='Test',
            last_name='User'
        )

        self.profile = Profile.objects.create(
            user=self.user,
            role='EMPLOYEE',
            department='Engineering',
            phone='9876543210'
        )

    def authenticate_user(self):

        response = self.client.post(
            self.login_url,
            {
                'username': self.user.username,
                'password': self.password
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.client.credentials(
            HTTP_AUTHORIZATION='Bearer ' + response.data['access']
        )

        return response.data

    # 1. Registration

    def test_user_registration_success(self):

        response = self.client.post(
            self.register_url,
            {
                'username': 'new_employee',
                'email': 'newemployee@example.com',
                'password': 'NewPassword123!',
                'first_name': 'New',
                'last_name': 'Employee',
                'department': 'IT',
                'phone': '9876543211'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertTrue(
            User.objects.filter(username='new_employee').exists()
        )

        new_user = User.objects.get(username='new_employee')

        self.assertTrue(new_user.check_password('NewPassword123!'))
        self.assertEqual(new_user.profile.role, 'EMPLOYEE')
        self.assertEqual(new_user.profile.department, 'IT')

    def test_registration_duplicate_email(self):

        response = self.client.post(
            self.register_url,
            {
                'username': 'another_employee',
                'email': 'ACCOUNTSTEST@example.com',
                'password': 'NewPassword123!'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_registration_short_password(self):

        response = self.client.post(
            self.register_url,
            {
                'username': 'short_password_user',
                'email': 'short@example.com',
                'password': '123'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    # 2. JWT Login

    def test_login_success(self):

        response = self.client.post(
            self.login_url,
            {
                'username': self.user.username,
                'password': self.password
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_login_invalid_password(self):

        response = self.client.post(
            self.login_url,
            {
                'username': self.user.username,
                'password': 'WrongPassword123!'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    # 3. JWT Refresh

    def test_token_refresh_success(self):

        tokens = self.authenticate_user()

        response = self.client.post(
            self.refresh_url,
            {
                'refresh': tokens['refresh']
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertIn('access', response.data)

    # 4. Logout and Token Blacklist

    def test_logout_success_and_refresh_token_blacklisted(self):

        tokens = self.authenticate_user()

        logout_response = self.client.post(
            self.logout_url,
            {
                'refresh': tokens['refresh']
            },
            format='json'
        )

        self.assertEqual(
            logout_response.status_code,
            status.HTTP_200_OK
        )

        refresh_response = self.client.post(
            self.refresh_url,
            {
                'refresh': tokens['refresh']
            },
            format='json'
        )

        self.assertEqual(
            refresh_response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_logout_invalid_refresh_token(self):

        self.authenticate_user()

        response = self.client.post(
            self.logout_url,
            {
                'refresh': 'invalid.refresh.token'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_logout_rejects_another_users_refresh_token(self):

        other_user = User.objects.create_user(
            username='another_test_user',
            email='anotheruser@example.com',
            password='AnotherPassword123!'
        )

        other_tokens_response = self.client.post(
            self.login_url,
            {
                'username': other_user.username,
                'password': 'AnotherPassword123!'
            },
            format='json'
        )

        self.assertEqual(
            other_tokens_response.status_code,
            status.HTTP_200_OK
        )

        other_refresh_token = other_tokens_response.data['refresh']

        # Authenticate as the original user.
        self.authenticate_user()

        response = self.client.post(
            self.logout_url,
            {
                'refresh': other_refresh_token
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    # 5. Profile Access

    def test_profile_authenticated_access(self):

        self.authenticate_user()

        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertEqual(
            response.data['username'],
            self.user.username
        )

        self.assertEqual(
            response.data['department'],
            'Engineering'
        )

    def test_profile_unauthenticated_access(self):

        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    # 6. Profile Update

    def test_profile_update_success(self):

        self.authenticate_user()

        response = self.client.patch(
            self.profile_update_url,
            {
                'first_name': 'Updated',
                'department': 'Software',
                'phone': '9999999999'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.user.refresh_from_db()
        self.profile.refresh_from_db()

        self.assertEqual(self.user.first_name, 'Updated')
        self.assertEqual(self.profile.department, 'Software')
        self.assertEqual(self.profile.phone, '9999999999')

    # 7. Change Password

    def test_change_password_success(self):

        self.authenticate_user()

        response = self.client.post(
            self.change_password_url,
            {
                'current_password': self.password,
                'new_password': 'UpdatedPassword123!',
                'confirm_password': 'UpdatedPassword123!'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.user.refresh_from_db()

        self.assertTrue(
            self.user.check_password('UpdatedPassword123!')
        )

    def test_change_password_wrong_current_password(self):

        self.authenticate_user()

        response = self.client.post(
            self.change_password_url,
            {
                'current_password': 'WrongPassword123!',
                'new_password': 'UpdatedPassword123!',
                'confirm_password': 'UpdatedPassword123!'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_change_password_mismatch(self):

        self.authenticate_user()

        response = self.client.post(
            self.change_password_url,
            {
                'current_password': self.password,
                'new_password': 'UpdatedPassword123!',
                'confirm_password': 'DifferentPassword123!'
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )
