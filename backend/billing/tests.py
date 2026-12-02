from django.test import TestCase
from decimal import Decimal
from accounts.models import User
from vehicles.models import Vehicle
from service_centers.models import ServiceCenter
from bookings.models import Booking
from billing.serializers import CreateInvoiceWithItemsSerializer, InvoiceItemSerializer


class BillingValidationTests(TestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="billing_cust",
            email="billing_cust@example.com",
            password="StrongPassword123!",
            role="CUSTOMER"
        )
        self.sc_user = User.objects.create_user(
            username="billing_sc",
            email="billing_sc@example.com",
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
            make="Maruti",
            model="Swift",
            year=2021,
            current_mileage=18000,
            registration_number="MH14CD1122"
        )
        self.booking = Booking.objects.create(
            customer=self.customer,
            vehicle=self.vehicle,
            service_center=self.service_center,
            service_type="Oil Change",
            booking_date="2026-11-01",
            preferred_time="10:00:00",
            status="IN_PROGRESS"
        )

    def test_valid_invoice_creation(self):
        data = {
            'booking_id': self.booking.id,
            'tax_rate': '18.00',
            'notes': '3 months warranty on replaced oil filter',
            'items': [
                {'item_type': 'LABOR', 'description': 'Oil replacement service', 'quantity': 1, 'unit_price': '450.00'},
                {'item_type': 'PART', 'description': 'Synthetic 5W-30 Oil 3.5L', 'quantity': 1, 'unit_price': '1850.00'},
                {'item_type': 'PART', 'description': 'Oil Filter OEM', 'quantity': 1, 'unit_price': '350.00'},
            ]
        }
        serializer = CreateInvoiceWithItemsSerializer(data=data)
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_empty_items_rejected(self):
        data = {
            'booking_id': self.booking.id,
            'items': []
        }
        serializer = CreateInvoiceWithItemsSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('items', serializer.errors)

    def test_invalid_item_type_rejected(self):
        data = {
            'booking_id': self.booking.id,
            'items': [
                {'item_type': 'INVALID_TYPE', 'description': 'Test item', 'quantity': 1, 'unit_price': '100.00'}
            ]
        }
        serializer = CreateInvoiceWithItemsSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('items', serializer.errors)

    def test_invalid_quantity_rejected(self):
        data = {
            'booking_id': self.booking.id,
            'items': [
                {'item_type': 'PART', 'description': 'Brake pads', 'quantity': 0, 'unit_price': '1200.00'}
            ]
        }
        serializer = CreateInvoiceWithItemsSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('items', serializer.errors)

    def test_negative_unit_price_rejected(self):
        data = {
            'booking_id': self.booking.id,
            'items': [
                {'item_type': 'PART', 'description': 'Spark plugs', 'quantity': 4, 'unit_price': '-250.00'}
            ]
        }
        serializer = CreateInvoiceWithItemsSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('items', serializer.errors)

    def test_excessive_tax_rate_rejected(self):
        data = {
            'booking_id': self.booking.id,
            'tax_rate': '85.00',  # Exceeds max 50%
            'items': [
                {'item_type': 'LABOR', 'description': 'Diagnostics', 'quantity': 1, 'unit_price': '500.00'}
            ]
        }
        serializer = CreateInvoiceWithItemsSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('tax_rate', serializer.errors)
