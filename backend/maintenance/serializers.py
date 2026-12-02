from rest_framework import serializers
from django.utils import timezone
from .models import MaintenanceRule, ServiceRecord
from vehicles.serializers import VehicleSerializer
from service_centers.serializers import ServiceCenterSerializer


class MaintenanceRuleSerializer(serializers.ModelSerializer):
    service_type = serializers.CharField(required=True, max_length=120)
    mileage_interval = serializers.IntegerField(required=True, min_value=500, max_value=200000)
    time_interval_months = serializers.IntegerField(required=True, min_value=1, max_value=120)

    class Meta:
        model = MaintenanceRule
        fields = ['id', 'service_type', 'vehicle_type', 'mileage_interval', 'time_interval_months', 'description']

    def validate_service_type(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Service type must be at least 3 characters long.")
        return cleaned


class ServiceRecordSerializer(serializers.ModelSerializer):
    vehicle_details = VehicleSerializer(source='vehicle', read_only=True)
    service_center_details = ServiceCenterSerializer(source='service_center', read_only=True)
    service_type = serializers.CharField(required=True, max_length=120)
    work_performed = serializers.CharField(required=True)
    mileage_at_service = serializers.IntegerField(required=True, min_value=0, max_value=1000000)

    class Meta:
        model = ServiceRecord
        fields = [
            'id',
            'booking',
            'vehicle',
            'vehicle_details',
            'service_center',
            'service_center_details',
            'service_type',
            'work_performed',
            'mileage_at_service',
            'completion_date',
            'next_due_mileage',
            'next_due_date',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_work_performed(self, value):
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError("Please provide a detailed description of work performed (at least 5 characters).")
        return cleaned

    def validate(self, attrs):
        completion_date = attrs.get('completion_date')
        if completion_date and completion_date > timezone.now().date():
            raise serializers.ValidationError({"completion_date": "Service completion date cannot be in the future."})

        vehicle = attrs.get('vehicle')
        mileage_at_service = attrs.get('mileage_at_service')
        if vehicle and mileage_at_service is not None:
            if mileage_at_service < vehicle.current_mileage:
                raise serializers.ValidationError({
                    "mileage_at_service": f"Service mileage ({mileage_at_service} km) cannot be lower than the vehicle's current mileage ({vehicle.current_mileage} km)."
                })

        booking = attrs.get('booking')
        if booking:
            if vehicle and booking.vehicle_id != vehicle.id:
                raise serializers.ValidationError({"vehicle": "Selected vehicle does not match the booking vehicle."})
            service_center = attrs.get('service_center')
            if service_center and booking.service_center_id != service_center.id:
                raise serializers.ValidationError({"service_center": "Selected service center does not match the booking service center."})

        return attrs
