from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User
from service_centers.models import ServiceCenter
from service_centers.serializers import ServiceCenterSerializer


class ServiceCenterValidationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="sc_user_test",
            email="sc_test@example.com",
            password="StrongPassword123!",
            first_name="Sanjay",
            last_name="Gupta",
            role="SERVICE_CENTER"
        )
        self.center = ServiceCenter.objects.create(
            user=self.user,
            name="Sanjay Motors",
            address="Plot 10, Industrial Estate",
            city="Delhi",
            phone="+919876543210",
            email="sanjay@motors.com",
            opening_time="09:00:00",
            closing_time="19:00:00",
            is_verified=True,
            services_offered="Oil Change, Wheel Alignment, AC Repair"
        )

        self.customer = User.objects.create_user(
            username="cust_user",
            email="cust@example.com",
            password="StrongPassword123!",
            first_name="Anita",
            role="CUSTOMER"
        )

    def test_closing_time_before_opening_time_rejected(self):
        data = {
            'opening_time': '18:00:00',
            'closing_time': '09:00:00',
        }
        serializer = ServiceCenterSerializer(instance=self.center, data=data, partial=True)
        self.assertFalse(serializer.is_valid())
        self.assertIn('closing_time', serializer.errors)

    def test_invalid_phone_rejected(self):
        data = {
            'phone': '0000000000'
        }
        serializer = ServiceCenterSerializer(instance=self.center, data=data, partial=True)
        self.assertFalse(serializer.is_valid())
        self.assertIn('phone', serializer.errors)

    def test_valid_profile_update(self):
        data = {
            'name': 'Sanjay Premium Auto Care',
            'phone': '+91 9811223344',
            'city': 'New Delhi',
            'opening_time': '08:30:00',
            'closing_time': '20:30:00',
            'description': 'Premier multi-brand auto workshop with modern computer diagnostic tools.',
            'services_offered': 'Engine Tuning, Brake Service, AC Repair, General Service'
        }
        serializer = ServiceCenterSerializer(instance=self.center, data=data, partial=True)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        updated = serializer.save()
        self.assertEqual(updated.name, 'Sanjay Premium Auto Care')
        self.assertEqual(updated.description, 'Premier multi-brand auto workshop with modern computer diagnostic tools.')

    def test_my_profile_api_endpoint(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.get('/api/service-centers/my-profile/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['name'], 'Sanjay Motors')

        # Update via my-profile
        patch_res = self.client.patch('/api/service-centers/my-profile/', {
            'description': 'Trusted auto care since 2010',
            'services_offered': 'Oil Change, Brake Inspection'
        })
        self.assertEqual(patch_res.status_code, 200)
        self.center.refresh_from_db()
        self.assertEqual(self.center.description, 'Trusted auto care since 2010')

    def test_search_and_cities_endpoints(self):
        self.client.force_authenticate(user=self.customer)

        # Search by keyword
        res = self.client.get('/api/service-centers/?search=Motors')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)

        # Filter by city
        city_res = self.client.get('/api/service-centers/?city=Delhi')
        self.assertEqual(city_res.status_code, 200)
        self.assertEqual(len(city_res.data), 1)

        # Unique cities list
        cities_res = self.client.get('/api/service-centers/cities/')
        self.assertEqual(cities_res.status_code, 200)
        self.assertIn('Delhi', cities_res.data)
