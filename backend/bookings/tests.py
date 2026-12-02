from django.test import TestCase
from django.utils import timezone
from datetime import timedelta, time
from accounts.models import User
from vehicles.models import Vehicle
from service_centers.models import ServiceCenter
from bookings.models import Booking
from bookings.serializers import BookingSerializer, BookingStatusUpdateSerializer


class BookingValidationTests(TestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="book_customer",
            email="book_customer@example.com",
            password="StrongPassword123!",
            first_name="Amit",
            last_name="Sharma",
            role="CUSTOMER"
        )
        self.sc_user = User.objects.create_user(
            username="sc_admin",
            email="sc_admin@example.com",
            password="StrongPassword123!",
            first_name="Raj",
            last_name="Patel",
            role="SERVICE_CENTER"
        )
        self.unverified_sc_user = User.objects.create_user(
            username="sc_unverified_admin",
            email="sc_unverified_admin@example.com",
            password="StrongPassword123!",
            first_name="Manoj",
            last_name="Kumar",
            role="SERVICE_CENTER"
        )
        self.service_center = ServiceCenter.objects.create(
            user=self.sc_user,
            name="Elite Auto Works",
            address="42 Express Way",
            city="Pune",
            phone="+919876543210",
            email="elite@example.com",
            is_verified=True,
            opening_time=time(9, 0),
            closing_time=time(18, 0)
        )
        self.unverified_center = ServiceCenter.objects.create(
            user=self.unverified_sc_user,
            name="Unverified Garage",
            address="12 Back Alley",
            city="Pune",
            phone="+919876543219",
            email="unverified@example.com",
            is_verified=False,
            opening_time=time(9, 0),
            closing_time=time(18, 0)
        )
        self.vehicle = Vehicle.objects.create(
            owner=self.customer,
            make="Hyundai",
            model="i20",
            year=2020,
            current_mileage=25000,
            registration_number="MH12XY9876",
            fuel_type="PETROL"
        )

    def test_valid_booking_creation(self):
        tomorrow = timezone.now().date() + timedelta(days=1)
        data = {
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'Engine Oil & Filter Change',
            'booking_date': tomorrow,
            'preferred_time': '11:00:00',
            'customer_notes': 'Please check brake fluid as well'
        }
        req = type('Req', (), {'user': self.customer})()
        serializer = BookingSerializer(data=data, context={'request': req})
        self.assertTrue(serializer.is_valid(), serializer.errors)
        booking = serializer.save()
        self.assertEqual(booking.customer, self.customer)
        self.assertEqual(booking.status, 'PENDING')

    def test_booking_past_date_rejected(self):
        yesterday = timezone.now().date() - timedelta(days=1)
        data = {
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'General Inspection',
            'booking_date': yesterday,
            'preferred_time': '10:00:00'
        }
        req = type('Req', (), {'user': self.customer})()
        serializer = BookingSerializer(data=data, context={'request': req})
        self.assertFalse(serializer.is_valid())
        self.assertIn('booking_date', serializer.errors)

    def test_booking_too_far_in_future_rejected(self):
        far_future = timezone.now().date() + timedelta(days=120)
        data = {
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'General Inspection',
            'booking_date': far_future,
            'preferred_time': '10:00:00'
        }
        req = type('Req', (), {'user': self.customer})()
        serializer = BookingSerializer(data=data, context={'request': req})
        self.assertFalse(serializer.is_valid())
        self.assertIn('booking_date', serializer.errors)

    def test_booking_unverified_service_center_rejected(self):
        tomorrow = timezone.now().date() + timedelta(days=2)
        data = {
            'vehicle': self.vehicle.id,
            'service_center': self.unverified_center.id,
            'service_type': 'Tire Rotation',
            'booking_date': tomorrow,
            'preferred_time': '10:00:00'
        }
        req = type('Req', (), {'user': self.customer})()
        serializer = BookingSerializer(data=data, context={'request': req})
        self.assertFalse(serializer.is_valid())
        self.assertIn('service_center', serializer.errors)

    def test_preferred_time_outside_operating_hours(self):
        tomorrow = timezone.now().date() + timedelta(days=1)
        data = {
            'vehicle': self.vehicle.id,
            'service_center': self.service_center.id,
            'service_type': 'Wheel Alignment',
            'booking_date': tomorrow,
            'preferred_time': '21:30:00'  # Service center closes at 18:00
        }
        req = type('Req', (), {'user': self.customer})()
        serializer = BookingSerializer(data=data, context={'request': req})
        self.assertFalse(serializer.is_valid())
        self.assertIn('preferred_time', serializer.errors)

    def test_rejection_without_reason_fails(self):
        data = {
            'status': 'REJECTED',
            'rejection_reason': ''
        }
        serializer = BookingStatusUpdateSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('rejection_reason', serializer.errors)

    def test_rejection_with_reason_succeeds(self):
        data = {
            'status': 'REJECTED',
            'rejection_reason': 'Workshop fully booked for the date'
        }
        serializer = BookingStatusUpdateSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
