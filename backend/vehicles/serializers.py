from rest_framework import serializers
from django.utils import timezone
import re
from .models import Vehicle


class VehicleSerializer(serializers.ModelSerializer):
    owner_name = serializers.ReadOnlyField(source='owner.get_full_name')
    owner_email = serializers.ReadOnlyField(source='owner.email')
    make = serializers.CharField(required=True, max_length=50)
    model = serializers.CharField(required=True, max_length=50)
    registration_number = serializers.CharField(required=True, max_length=20)
    year = serializers.IntegerField(required=True)
    current_mileage = serializers.IntegerField(required=False, default=0, min_value=0, max_value=1000000)
    fuel_type = serializers.ChoiceField(choices=Vehicle.FUEL_CHOICES, default='PETROL')
    vehicle_type = serializers.ChoiceField(choices=Vehicle.VEHICLE_TYPE_CHOICES, default='FOUR_WHEELER', required=False)
    photo = serializers.ImageField(required=False, allow_null=True)
    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = Vehicle
        fields = [
            'id',
            'owner',
            'owner_name',
            'owner_email',
            'registration_number',
            'make',
            'model',
            'year',
            'current_mileage',
            'fuel_type',
            'vehicle_type',
            'photo',
            'photo_url',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'owner', 'photo_url', 'created_at', 'updated_at']

    def get_photo_url(self, obj):
        if obj.photo:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.photo.url) if request else obj.photo.url
        return None

    def validate_make(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Vehicle make / brand must be at least 2 characters long.")
        if not re.search(r'[a-zA-Z]', cleaned):
            raise serializers.ValidationError("Vehicle make must contain letters.")
        return cleaned

    def validate_model(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Vehicle model cannot be empty.")
        return cleaned

    def validate_registration_number(self, value):
        reg = value.strip().upper()
        if len(reg) < 4 or len(reg) > 15:
            raise serializers.ValidationError("Registration number must be between 4 and 15 characters.")

        if not re.match(r'^[A-Z0-9\-\s]{4,15}$', reg):
            raise serializers.ValidationError("Registration number can only contain uppercase letters, numbers, spaces, and hyphens.")

        if not re.search(r'[A-Z]', reg) or not re.search(r'[0-9]', reg):
            raise serializers.ValidationError("Registration number must contain both letters and numbers (e.g. MH02AB1234).")

        # Check uniqueness during creation or update of different instance
        instance = getattr(self, 'instance', None)
        qs = Vehicle.objects.filter(registration_number__iexact=reg)
        if instance:
            qs = qs.exclude(id=instance.id)
        if qs.exists():
            raise serializers.ValidationError("A vehicle with this registration number already exists.")
        return reg

    def validate_year(self, value):
        current_year = timezone.now().year
        if value < 1970 or value > current_year + 1:
            raise serializers.ValidationError(f"Manufacturing year must be between 1970 and {current_year + 1}.")
        return value

    def validate_current_mileage(self, value):
        if value < 0:
            raise serializers.ValidationError("Mileage cannot be negative.")
        if value > 1000000:
            raise serializers.ValidationError("Mileage cannot exceed 1,000,000 km.")

        instance = getattr(self, 'instance', None)
        if instance and value < instance.current_mileage:
            raise serializers.ValidationError(
                f"Updated mileage ({value} km) cannot be lower than previously recorded mileage ({instance.current_mileage} km)."
            )
        return value

    def create(self, validated_data):
        validated_data['owner'] = self.context['request'].user
        return super().create(validated_data)
