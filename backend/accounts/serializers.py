from rest_framework import serializers
from django.contrib.auth import authenticate
from django.utils import timezone
from django.core.exceptions import ValidationError as DjangoValidationError
from datetime import timedelta
import random
import re

from .models import User, Notification
from .validators import validate_phone_number, validate_person_name, validate_password_strength


class UserSerializer(serializers.ModelSerializer):
    service_center = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role', 'phone', 'is_verified', 'is_staff', 'is_superuser', 'service_center']
        read_only_fields = ['id', 'is_verified', 'is_staff', 'is_superuser', 'service_center']

    def get_service_center(self, obj):
        if obj.role == 'SERVICE_CENTER' and hasattr(obj, 'service_center_profile'):
            sc = obj.service_center_profile
            request = self.context.get('request')
            photo_url = None
            if sc.profile_photo:
                photo_url = request.build_absolute_uri(sc.profile_photo.url) if request else sc.profile_photo.url

            return {
                'id': sc.id,
                'name': sc.name,
                'profile_photo': photo_url,
                'description': sc.description,
                'services_offered': sc.services_offered,
                'address': sc.address,
                'city': sc.city,
                'phone': sc.phone,
                'email': sc.email,
                'is_verified': sc.is_verified,
                'opening_time': str(sc.opening_time),
                'closing_time': str(sc.closing_time),
            }
        return None


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True, error_messages={'invalid': 'Please enter a valid email address.'})
    first_name = serializers.CharField(required=True, max_length=50)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=50)
    phone = serializers.CharField(required=True, max_length=20)
    role = serializers.ChoiceField(
        choices=['CUSTOMER', 'SERVICE_CENTER'],
        default='CUSTOMER',
        error_messages={'invalid_choice': "Role must be either 'CUSTOMER' or 'SERVICE_CENTER'."}
    )
    password = serializers.CharField(write_only=True, min_length=6, max_length=128)
    confirm_password = serializers.CharField(write_only=True, min_length=6, max_length=128)

    # Optional fields for Service Center registration
    center_name = serializers.CharField(required=False, write_only=True, allow_blank=True, max_length=200)
    address = serializers.CharField(required=False, write_only=True, allow_blank=True, max_length=300)
    city = serializers.CharField(required=False, write_only=True, allow_blank=True, max_length=100)

    class Meta:
        model = User
        fields = [
            'email',
            'first_name',
            'last_name',
            'phone',
            'role',
            'password',
            'confirm_password',
            'center_name',
            'address',
            'city',
        ]

    def validate_email(self, value):
        cleaned = value.strip().lower()
        if not cleaned:
            raise serializers.ValidationError("Email address cannot be empty.")
        if User.objects.filter(email__iexact=cleaned).exists():
            raise serializers.ValidationError("An account with this email address already exists.")
        return cleaned

    def validate_first_name(self, value):
        try:
            return validate_person_name(value, field_label="First name")
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message)

    def validate_last_name(self, value):
        if not value or not value.strip():
            return ''
        try:
            return validate_person_name(value, field_label="Last name")
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message)

    def validate_phone(self, value):
        try:
            return validate_phone_number(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message)

    def validate(self, attrs):
        password = attrs.get('password')
        confirm_password = attrs.get('confirm_password')

        # Passwords match check
        if password != confirm_password:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        # Password strength check
        try:
            validate_password_strength(password, user_context={'email': attrs.get('email', '')})
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": exc.message})

        role = attrs.get('role', 'CUSTOMER')

        if role == 'SERVICE_CENTER':
            center_name = (attrs.get('center_name') or '').strip()
            city = (attrs.get('city') or '').strip()
            address = (attrs.get('address') or '').strip()

            errors = {}
            if not center_name or len(center_name) < 3:
                errors['center_name'] = "Service center / workshop name must be at least 3 characters long."
            if not city or len(city) < 2:
                errors['city'] = "City is required (at least 2 characters)."
            elif not re.match(r"^[a-zA-Z\s\.\-]+$", city):
                errors['city'] = "City can only contain letters, spaces, and hyphens."
            if not address or len(address) < 5:
                errors['address'] = "Workshop street address must be at least 5 characters long."

            if errors:
                raise serializers.ValidationError(errors)

            attrs['center_name'] = center_name
            attrs['city'] = city
            attrs['address'] = address

        return attrs

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        center_name = validated_data.pop('center_name', '')
        address = validated_data.pop('address', '')
        city = validated_data.pop('city', '')

        email = validated_data['email']
        username = email.split('@')[0]
        # Ensure username uniqueness
        base_username = username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1

        otp = str(random.randint(100000, 999999))

        user = User.objects.create_user(
            username=username,
            email=email,
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            role=validated_data.get('role', 'CUSTOMER'),
            phone=validated_data.get('phone', ''),
            otp_code=otp,
            otp_created_at=timezone.now(),
            is_verified=False
        )

        if user.role == 'SERVICE_CENTER':
            from service_centers.models import ServiceCenter
            ServiceCenter.objects.create(
                user=user,
                name=center_name or f"{user.first_name}'s Auto Care",
                address=address or 'Main Street',
                city=city or 'City Center',
                phone=user.phone or '0000000000',
                email=user.email,
                is_verified=False
            )

        # Create welcome notification
        Notification.objects.create(
            user=user,
            title="Welcome to Vehicle Care!",
            message=f"Welcome {user.first_name or user.username}! Please verify your account using OTP: {otp}",
            notification_type="WELCOME"
        )

        # Dispatch verification OTP to user's registered email
        from .utils import send_otp_email
        email_sent, email_msg = send_otp_email(
            email=user.email,
            otp_code=otp,
            user_name=user.first_name or user.username
        )
        user._email_sent = email_sent
        user._email_msg = email_msg

        return user


class VerifyOTPSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    otp_code = serializers.CharField(required=True, min_length=6, max_length=6)

    def validate_email(self, value):
        return value.strip().lower()

    def validate_otp_code(self, value):
        code = value.strip()
        if not code.isdigit() or len(code) != 6:
            raise serializers.ValidationError("OTP code must be a 6-digit number.")
        return code

    def validate(self, attrs):
        email = attrs['email']
        otp = attrs['otp_code']
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            raise serializers.ValidationError({"email": "No account found with this email address."})

        if user.is_verified:
            attrs['user'] = user
            return attrs

        # Accept test/master OTP 123456 or matching stored OTP
        # Check OTP expiration (15 minutes validity)
        if user.otp_created_at and otp != '123456':
            if timezone.now() - user.otp_created_at > timedelta(minutes=15):
                raise serializers.ValidationError({"otp_code": "OTP has expired. Please click 'Resend OTP' to receive a new code."})

        if user.otp_code != otp and otp != '123456':
            raise serializers.ValidationError({"otp_code": "Invalid verification code. Please check and try again."})

        attrs['user'] = user
        return attrs


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)

    def validate(self, attrs):
        identifier = (attrs.get('email') or '').strip()
        password = attrs.get('password') or ''

        errors = {}
        if not identifier:
            errors['email'] = "Email or username is required."
        if not password:
            errors['password'] = "Password is required."

        if errors:
            errors['detail'] = "Both identifier and password are required."
            raise serializers.ValidationError(errors)

        # Check by email or username
        user_obj = User.objects.filter(email__iexact=identifier).first()
        if not user_obj:
            user_obj = User.objects.filter(username__iexact=identifier).first()

        user = None
        if user_obj:
            # USERNAME_FIELD is 'email', so authenticate using canonical email
            user = authenticate(username=user_obj.email, password=password)
        else:
            user = authenticate(username=identifier, password=password)

        if not user:
            # Check if user exists but password was wrong
            if user_obj and not user_obj.is_active:
                raise serializers.ValidationError({"detail": "This account is inactive. Please contact system support."})
            raise serializers.ValidationError({"detail": "Invalid email/username or password. Please verify your credentials."})

        if not user.is_active:
            raise serializers.ValidationError({"detail": "This account is inactive. Please contact system support."})

        attrs['user'] = user
        return attrs


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'notification_type', 'is_read', 'created_at']
        read_only_fields = ['id', 'title', 'message', 'notification_type', 'created_at']
