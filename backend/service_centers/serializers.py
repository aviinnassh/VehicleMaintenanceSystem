from rest_framework import serializers
from django.core.exceptions import ValidationError as DjangoValidationError
import re
from .models import ServiceCenter
from accounts.validators import validate_phone_number


class ServiceCenterSerializer(serializers.ModelSerializer):
    owner_email = serializers.ReadOnlyField(source='user.email')
    owner_name = serializers.ReadOnlyField(source='user.get_full_name')
    name = serializers.CharField(required=True, max_length=200)
    city = serializers.CharField(required=True, max_length=100)
    address = serializers.CharField(required=True)
    phone = serializers.CharField(required=True, max_length=20)
    email = serializers.EmailField(required=True)
    profile_photo = serializers.ImageField(required=False, allow_null=True)
    profile_photo_url = serializers.SerializerMethodField()
    description = serializers.CharField(required=False, allow_blank=True, default='', max_length=2000)
    services_offered = serializers.CharField(required=False, allow_blank=True, default='', max_length=500)

    class Meta:
        model = ServiceCenter
        fields = [
            'id',
            'user',
            'owner_email',
            'owner_name',
            'name',
            'profile_photo',
            'profile_photo_url',
            'description',
            'services_offered',
            'address',
            'city',
            'phone',
            'email',
            'is_verified',
            'opening_time',
            'closing_time',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'user', 'is_verified', 'created_at', 'updated_at', 'profile_photo_url']

    def get_profile_photo_url(self, obj):
        if obj.profile_photo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.profile_photo.url)
            return obj.profile_photo.url
        return None

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Service center name must be at least 3 characters long.")
        return cleaned

    def validate_city(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("City must be at least 2 characters long.")
        if not re.match(r"^[a-zA-Z\s\.\-]+$", cleaned):
            raise serializers.ValidationError("City can only contain letters, spaces, and hyphens.")
        return cleaned

    def validate_address(self, value):
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError("Street address must be at least 5 characters long.")
        return cleaned

    def validate_phone(self, value):
        try:
            return validate_phone_number(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message)

    def validate_email(self, value):
        return value.strip().lower()

    def validate(self, attrs):
        opening_time = attrs.get('opening_time')
        closing_time = attrs.get('closing_time')

        # If partial update, take from instance if not in attrs
        instance = getattr(self, 'instance', None)
        if instance:
            if opening_time is None:
                opening_time = instance.opening_time
            if closing_time is None:
                closing_time = instance.closing_time

        if opening_time and closing_time:
            if closing_time <= opening_time:
                raise serializers.ValidationError({
                    "closing_time": "Closing time must be later than opening time."
                })

        return attrs
