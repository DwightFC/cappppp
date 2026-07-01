from django.test import TestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User


class UserInfoViewTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='member',
            password='testpass123',
            email='member@example.com',
            role=User.Role.MEMBER,
            phone_number='09170000000',
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_member_can_update_phone_number(self):
        response = self.client.patch('/api/accounts/me/', {
            'phone_number': '09171112222',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.phone_number, '09171112222')

    def test_member_cannot_update_protected_profile_fields(self):
        response = self.client.patch('/api/accounts/me/', {
            'username': 'new-member',
            'email': 'new@example.com',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, 'member')
        self.assertEqual(self.user.email, 'member@example.com')

    def test_member_can_upload_two_valid_ids(self):
        first_file = SimpleUploadedFile('id-front.jpg', b'front-id', content_type='image/jpeg')
        second_file = SimpleUploadedFile('id-back.jpg', b'back-id', content_type='image/jpeg')

        first_response = self.client.post('/api/accounts/credentials/upload/', {
            'file': first_file,
            'type': 'VALID_ID',
        }, format='multipart')
        second_response = self.client.post('/api/accounts/credentials/upload/', {
            'file': second_file,
            'type': 'VALID_ID',
        }, format='multipart')

        self.assertEqual(first_response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(first_response.data['requires_more_ids'])
        self.assertEqual(second_response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second_response.data['valid_id_count'], 2)
        self.assertFalse(second_response.data['requires_more_ids'])

    def test_upload_requires_file(self):
        response = self.client.post('/api/accounts/credentials/upload/', {
            'type': 'VALID_ID',
        }, format='multipart')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_member_can_accept_terms(self):
        response = self.client.post('/api/accounts/terms/accept/', {
            'accepted': True,
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertIsNotNone(self.user.terms_accepted_at)
        self.assertEqual(response.data['terms_version'], self.user.terms_version)

    def test_terms_acceptance_requires_acceptance_flag(self):
        response = self.client.post('/api/accounts/terms/accept/', {
            'accepted': False,
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class AdminUserManagementTest(TestCase):
    def setUp(self):
        self.gm = User.objects.create_user(
            username='gm',
            password='testpass123',
            role=User.Role.GM,
        )
        self.member = User.objects.create_user(
            username='member',
            password='testpass123',
            email='member@example.com',
            role=User.Role.MEMBER,
        )
        self.client = APIClient()

    def test_gm_can_create_user(self):
        self.client.force_authenticate(user=self.gm)

        response = self.client.post('/api/accounts/users/', {
            'username': 'bookkeeper1',
            'password': 'strongpass123',
            'email': 'bookkeeper@example.com',
            'role': User.Role.BOOKKEEPER,
            'phone_number': '09170000001',
            'verification_status': User.VerificationStatus.APPROVED,
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created_user = User.objects.get(username='bookkeeper1')
        self.assertEqual(created_user.role, User.Role.BOOKKEEPER)
        self.assertTrue(created_user.check_password('strongpass123'))

    def test_gm_can_update_user(self):
        self.client.force_authenticate(user=self.gm)

        response = self.client.patch(f'/api/accounts/users/{self.member.id}/', {
            'email': 'updated@example.com',
            'role': User.Role.TREASURER,
            'phone_number': '09179990000',
            'verification_status': User.VerificationStatus.REJECTED,
            'is_active': False,
            'password': 'newpass123',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.member.refresh_from_db()
        self.assertEqual(self.member.email, 'updated@example.com')
        self.assertEqual(self.member.role, User.Role.TREASURER)
        self.assertEqual(self.member.phone_number, '09179990000')
        self.assertEqual(self.member.verification_status, User.VerificationStatus.REJECTED)
        self.assertFalse(self.member.is_active)
        self.assertTrue(self.member.check_password('newpass123'))

    def test_member_cannot_manage_users(self):
        self.client.force_authenticate(user=self.member)

        response = self.client.post('/api/accounts/users/', {
            'username': 'unauthorized',
            'password': 'strongpass123',
            'role': User.Role.MEMBER,
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
