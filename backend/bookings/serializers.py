from rest_framework import serializers
from django.utils import timezone
from datetime import timedelta
from .models import Booking
from vehicles.models import Vehicle
from service_centers.models import ServiceCenter
from vehicles.serializers import VehicleSerializer
from service_centers.serializers import ServiceCenterSerializer


class BookingSerializer(serializers.ModelSerializer):
    vehicle_details = VehicleSerializer(source='vehicle', read_only=True)
    service_center_details = ServiceCenterSerializer(source='service_center', read_only=True)
    customer_name = serializers.ReadOnlyField(source='customer.get_full_name')
    customer_email = serializers.ReadOnlyField(source='customer.email')
    customer_phone = serializers.ReadOnlyField(source='customer.phone')
    has_invoice = serializers.SerializerMethodField()
    service_record = serializers.SerializerMethodField()
    service_type = serializers.CharField(required=True, max_length=120)
    customer_notes = serializers.CharField(required=False, allow_blank=True, max_length=1000, default='')

    class Meta:
        model = Booking
        fields = [
            'id',
            'customer',
            'customer_name',
            'customer_email',
            'customer_phone',
            'vehicle',
            'vehicle_details',
            'service_center',
            'service_center_details',
            'service_type',
            'booking_date',
            'preferred_time',
            'status',
            'customer_notes',
            'rejection_reason',
            'has_invoice',
            'service_record',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'customer', 'status', 'created_at', 'updated_at', 'has_invoice', 'service_record']

    def get_has_invoice(self, obj):
        return hasattr(obj, 'invoice')

    def get_service_record(self, obj):
        if hasattr(obj, 'service_record') and obj.service_record:
            sr = obj.service_record
            return {
                'id': sr.id,
                'service_type': sr.service_type,
                'work_performed': sr.work_performed,
                'mileage_at_service': sr.mileage_at_service,
                'completion_date': str(sr.completion_date),
                'next_due_mileage': sr.next_due_mileage,
                'next_due_date': str(sr.next_due_date) if sr.next_due_date else None,
                'created_at': sr.created_at,
            }
        return None

    def validate_vehicle(self, vehicle):
        request = self.context.get('request')
        if request and request.user.role == 'CUSTOMER':
            if vehicle.owner != request.user:
                raise serializers.ValidationError("You can only book services for your own vehicles.")
        return vehicle

    def validate_service_type(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Service type must be at least 3 characters long.")
        return cleaned

    def validate(self, attrs):
        request = self.context.get('request')
        vehicle = attrs.get('vehicle')
        service_center = attrs.get('service_center')
        booking_date = attrs.get('booking_date')
        preferred_time = attrs.get('preferred_time')

        # Check date not in the past
        today = timezone.now().date()
        if booking_date and booking_date < today:
            raise serializers.ValidationError({"booking_date": "Booking date cannot be in the past."})

        # Check date not beyond 90 days
        if booking_date and booking_date > today + timedelta(days=90):
            raise serializers.ValidationError({"booking_date": "Appointments can only be scheduled up to 90 days in advance."})

        # Check service center verification for customer bookings
        if request and request.user.role == 'CUSTOMER' and service_center:
            if not service_center.is_verified:
                raise serializers.ValidationError({
                    "service_center": f"'{service_center.name}' is pending admin verification and not taking appointments."
                })

        # Check preferred time within service center operating hours
        if service_center and preferred_time:
            if preferred_time < service_center.opening_time or preferred_time > service_center.closing_time:
                open_str = service_center.opening_time.strftime('%H:%M')
                close_str = service_center.closing_time.strftime('%H:%M')
                raise serializers.ValidationError({
                    "preferred_time": f"Preferred time must fall within {service_center.name}'s working hours ({open_str} - {close_str})."
                })

        # Check for duplicate pending/active booking on the same day for the same vehicle
        instance = getattr(self, 'instance', None)
        qs = Booking.objects.filter(
            vehicle=vehicle,
            booking_date=booking_date,
            status__in=['PENDING', 'ACCEPTED', 'IN_PROGRESS']
        )
        if instance:
            qs = qs.exclude(id=instance.id)

        if qs.exists():
            raise serializers.ValidationError({"booking_date": "An active booking already exists for this vehicle on the selected date."})

        return attrs

    def create(self, validated_data):
        validated_data['customer'] = self.context['request'].user
        validated_data['status'] = 'PENDING'
        return super().create(validated_data)


class BookingStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Booking.STATUS_CHOICES)
    rejection_reason = serializers.CharField(required=False, allow_blank=True, default='', max_length=500)

    def validate(self, attrs):
        new_status = attrs.get('status')
        reason = (attrs.get('rejection_reason') or '').strip()

        if new_status == 'REJECTED':
            if not reason or len(reason) < 3:
                raise serializers.ValidationError({
                    "rejection_reason": "A rejection reason (at least 3 characters) is required when rejecting a booking."
                })

        attrs['rejection_reason'] = reason
        return attrs
