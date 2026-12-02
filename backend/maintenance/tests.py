from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from accounts.models import User
from vehicles.models import Vehicle
from service_centers.models import ServiceCenter
from bookings.models import Booking
from maintenance.models import ServiceRecord
from maintenance.serializers import ServiceRecordSerializer, MaintenanceRuleSerializer


class MaintenanceValidationTests(TestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="maint_cust",
            email="maint_cust@example.com",
            password="StrongPassword123!",
            role="CUSTOMER"
        )
        self.sc_user = User.objects.create_user(
            username="maint_sc",
            email="maint_sc@example.com",
            password="StrongPassword123!",
            role="SERVICE_CENTER"
        )
        self.service_center = ServiceCenter.objects.create(
            user=self.sc_user,
            name="Apex Motors",
            address="102 Ring Road",
            city="Pune",
            phone="+919876543210",
            email="apex@example.com"
        )
        self.vehicle = Vehicle.objects.create(
            owner=self.customer,
            make="Honda",
            model="City",
            year=2021,
            current_mileage=20000,
            registration_number="MH12AB9988"
        )
        self.booking = Booking.objects.create(
            customer=self.customer,
            vehicle=self.vehicle,
            service_center=self.service_center,
            service_type="Brake Overhaul",
            booking_date="2026-11-01",
            preferred_time="10:00:00",
            status="IN_PROGRESS"
        )

    def test_valid_service_record(self):
        data = {
            'booking': self.booking.id,
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'Brake Overhaul',
            'work_performed': 'Replaced front and rear brake pads and bled brake lines.',
            'mileage_at_service': 20500,
            'completion_date': str(timezone.now().date())
        }
        serializer = ServiceRecordSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_future_completion_date_rejected(self):
        future_date = timezone.now().date() + timedelta(days=5)
        data = {
            'booking': self.booking.id,
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'Brake Overhaul',
            'work_performed': 'Completed brake pad replacement.',
            'mileage_at_service': 20500,
            'completion_date': str(future_date)
        }
        serializer = ServiceRecordSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('completion_date', serializer.errors)

    def test_service_mileage_lower_than_vehicle_current_mileage_rejected(self):
        # vehicle has 20000 km
        data = {
            'booking': self.booking.id,
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'Brake Overhaul',
            'work_performed': 'Completed brake pad replacement.',
            'mileage_at_service': 18000,  # Lower than current 20000
            'completion_date': str(timezone.now().date())
        }
        serializer = ServiceRecordSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('mileage_at_service', serializer.errors)

    def test_work_performed_too_short_rejected(self):
        data = {
            'booking': self.booking.id,
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'Brake Overhaul',
            'work_performed': 'Done',  # Less than 5 characters
            'mileage_at_service': 20500,
            'completion_date': str(timezone.now().date())
        }
        serializer = ServiceRecordSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('work_performed', serializer.errors)
