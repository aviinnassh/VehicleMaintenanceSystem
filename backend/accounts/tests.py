from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from rest_framework.exceptions import ValidationError
from accounts.models import User
from accounts.serializers import RegisterSerializer, LoginSerializer, VerifyOTPSerializer


class AccountsValidationTests(TestCase):
    def setUp(self):
        self.existing_user = User.objects.create_user(
            username="existinguser",
            email="existing@example.com",
            password="SecurePassword123!",
            first_name="Jane",
            last_name="Doe",
            phone="+919876543210",
            role="CUSTOMER",
            is_verified=True
        )

    # ------------------ Register Form Validation Tests ------------------
    def test_valid_customer_registration(self):
        data = {
            'email': 'newcustomer@example.com',
            'first_name': 'Rahul',
            'last_name': 'Verma',
            'phone': '+91 9876543211',
            'role': 'CUSTOMER',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        user = serializer.save()
        self.assertEqual(user.email, 'newcustomer@example.com')
        self.assertEqual(user.first_name, 'Rahul')
        self.assertEqual(user.role, 'CUSTOMER')
        self.assertFalse(user.is_verified)
        self.assertTrue(user.check_password('StrongPassword123!'))

    def test_valid_service_center_registration(self):
        data = {
            'email': 'workshop@example.com',
            'first_name': 'Vikram',
            'last_name': 'Singh',
            'phone': '+91 9876543212',
            'role': 'SERVICE_CENTER',
            'center_name': 'Vikram Auto Works',
            'city': 'Bengaluru',
            'address': 'Plot 45, Industrial Area, Whitefield',
            'password': 'WorkshopPass123!',
            'confirm_password': 'WorkshopPass123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        user = serializer.save()
        self.assertEqual(user.role, 'SERVICE_CENTER')
        self.assertTrue(hasattr(user, 'service_center_profile'))
        self.assertEqual(user.service_center_profile.name, 'Vikram Auto Works')

    def test_register_password_mismatch(self):
        data = {
            'email': 'mismatch@example.com',
            'first_name': 'Test',
            'last_name': 'User',
            'phone': '+91 9876543213',
            'password': 'Password123!',
            'confirm_password': 'DifferentPassword123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('confirm_password', serializer.errors)

    def test_register_weak_password_all_digits(self):
        data = {
            'email': 'weakpass@example.com',
            'first_name': 'Test',
            'last_name': 'User',
            'phone': '+91 9876543214',
            'password': '123456',
            'confirm_password': '123456',
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)

    def test_register_duplicate_email(self):
        data = {
            'email': 'EXISTING@example.com',  # case-insensitive duplicate
            'first_name': 'Test',
            'last_name': 'User',
            'phone': '+91 9876543215',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('email', serializer.errors)

    def test_register_invalid_email_format(self):
        data = {
            'email': 'not-an-email',
            'first_name': 'Test',
            'last_name': 'User',
            'phone': '+91 9876543216',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('email', serializer.errors)

    def test_register_invalid_phone_letters(self):
        data = {
            'email': 'phonebad@example.com',
            'first_name': 'Test',
            'last_name': 'User',
            'phone': '12345abcde',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('phone', serializer.errors)

    def test_register_invalid_phone_all_same_digits(self):
        data = {
            'email': 'phonezeros@example.com',
            'first_name': 'Test',
            'last_name': 'User',
            'phone': '0000000000',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('phone', serializer.errors)

    def test_register_admin_role_rejected(self):
        data = {
            'email': 'fakeadmin@example.com',
            'first_name': 'Fake',
            'last_name': 'Admin',
            'phone': '+91 9876543217',
            'role': 'ADMIN',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('role', serializer.errors)

    def test_register_service_center_missing_fields(self):
        data = {
            'email': 'scmissing@example.com',
            'first_name': 'Workshop',
            'last_name': 'Owner',
            'phone': '+91 9876543218',
            'role': 'SERVICE_CENTER',
            'password': 'StrongPassword123!',
            'confirm_password': 'StrongPassword123!',
            # center_name, city, address missing
        }
        serializer = RegisterSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('center_name', serializer.errors)
        self.assertIn('city', serializer.errors)
        self.assertIn('address', serializer.errors)

    # ------------------ Login Form Validation Tests ------------------
    def test_valid_login_with_email(self):
        data = {
            'email': 'existing@example.com',
            'password': 'SecurePassword123!'
        }
        serializer = LoginSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(serializer.validated_data['user'], self.existing_user)

    def test_valid_login_with_username(self):
        data = {
            'email': 'existinguser',
            'password': 'SecurePassword123!'
        }
        serializer = LoginSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(serializer.validated_data['user'], self.existing_user)

    def test_login_missing_password(self):
        data = {
            'email': 'existing@example.com',
            'password': ''
        }
        serializer = LoginSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)

    def test_login_missing_email(self):
        data = {
            'email': '',
            'password': 'SomePassword'
        }
        serializer = LoginSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('email', serializer.errors)

    def test_login_invalid_password(self):
        data = {
            'email': 'existing@example.com',
            'password': 'WrongPassword123!'
        }
        serializer = LoginSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('detail', serializer.errors)

    def test_login_inactive_user(self):
        self.existing_user.is_active = False
        self.existing_user.save()
        data = {
            'email': 'existing@example.com',
            'password': 'SecurePassword123!'
        }
        serializer = LoginSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('detail', serializer.errors)
        self.assertIn('inactive', serializer.errors['detail'][0].lower())

    # ------------------ Verify OTP Validation Tests ------------------
    def test_verify_otp_valid(self):
        unverified_user = User.objects.create_user(
            username="unverified",
            email="unverified@example.com",
            password="Password123!",
            otp_code="654321",
            otp_created_at=timezone.now(),
            is_verified=False
        )
        data = {
            'email': 'unverified@example.com',
            'otp_code': '654321'
        }
        serializer = VerifyOTPSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_verify_otp_invalid_code(self):
        User.objects.create_user(
            username="unverified2",
            email="unverified2@example.com",
            password="Password123!",
            otp_code="654321",
            otp_created_at=timezone.now(),
            is_verified=False
        )
        data = {
            'email': 'unverified2@example.com',
            'otp_code': '999999'
        }
        serializer = VerifyOTPSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('otp_code', serializer.errors)

    def test_verify_otp_non_numeric(self):
        data = {
            'email': 'existing@example.com',
            'otp_code': 'ABCDEF'
        }
        serializer = VerifyOTPSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('otp_code', serializer.errors)

    def test_verify_otp_expired(self):
        User.objects.create_user(
            username="expireduser",
            email="expired@example.com",
            password="Password123!",
            otp_code="777888",
            otp_created_at=timezone.now() - timedelta(minutes=20),
            is_verified=False
        )
        data = {
            'email': 'expired@example.com',
            'otp_code': '777888'
        }
        serializer = VerifyOTPSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('otp_code', serializer.errors)
        self.assertIn('expired', serializer.errors['otp_code'][0].lower())
