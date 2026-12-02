from django.test import TestCase
from django.utils import timezone
from accounts.models import User
from vehicles.models import Vehicle
from vehicles.serializers import VehicleSerializer


class VehicleValidationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="veh_owner",
            email="veh_owner@example.com",
            password="StrongPassword123!",
            first_name="David",
            last_name="Miller",
            role="CUSTOMER"
        )
        self.vehicle = Vehicle.objects.create(
            owner=self.user,
            make="Toyota",
            model="Corolla",
            year=2021,
            current_mileage=15000,
            registration_number="MH02AB1234",
            fuel_type="PETROL"
        )

    def test_valid_vehicle_creation(self):
        data = {
            'make': 'Honda',
            'model': 'City',
            'year': 2022,
            'current_mileage': 8000,
            'registration_number': 'KA01CD5678',
            'fuel_type': 'PETROL'
        }
        serializer = VehicleSerializer(data=data, context={'request': type('Req', (), {'user': self.user})()})
        self.assertTrue(serializer.is_valid(), serializer.errors)
        veh = serializer.save()
        self.assertEqual(veh.registration_number, 'KA01CD5678')
        self.assertEqual(veh.owner, self.user)

    def test_invalid_registration_no_numbers(self):
        data = {
            'make': 'Honda',
            'model': 'City',
            'year': 2022,
            'current_mileage': 5000,
            'registration_number': 'JUSTLETTERS',
            'fuel_type': 'PETROL'
        }
        serializer = VehicleSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('registration_number', serializer.errors)

    def test_duplicate_registration_number(self):
        data = {
            'make': 'Hyundai',
            'model': 'Creta',
            'year': 2023,
            'current_mileage': 2000,
            'registration_number': 'mh02ab1234',  # same registration in lowercase
            'fuel_type': 'DIESEL'
        }
        serializer = VehicleSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('registration_number', serializer.errors)

    def test_invalid_year_too_old(self):
        data = {
            'make': 'Ford',
            'model': 'Model T',
            'year': 1920,
            'current_mileage': 50000,
            'registration_number': 'DL04EF9999',
            'fuel_type': 'PETROL'
        }
        serializer = VehicleSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('year', serializer.errors)

    def test_invalid_year_future(self):
        data = {
            'make': 'Tesla',
            'model': 'Model Y',
            'year': timezone.now().year + 5,
            'current_mileage': 0,
            'registration_number': 'DL04EF9999',
            'fuel_type': 'ELECTRIC'
        }
        serializer = VehicleSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('year', serializer.errors)

    def test_negative_mileage(self):
        data = {
            'make': 'Honda',
            'model': 'Amaze',
            'year': 2020,
            'current_mileage': -100,
            'registration_number': 'KA05GH1122',
            'fuel_type': 'PETROL'
        }
        serializer = VehicleSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('current_mileage', serializer.errors)

    def test_mileage_rollback_rejected(self):
        # Current mileage of self.vehicle is 15000
        data = {
            'current_mileage': 12000  # Attempting to roll back odometer
        }
        serializer = VehicleSerializer(instance=self.vehicle, data=data, partial=True)
        self.assertFalse(serializer.is_valid())
        self.assertIn('current_mileage', serializer.errors)

    def test_valid_mileage_increment(self):
        data = {
            'current_mileage': 16500
        }
        serializer = VehicleSerializer(instance=self.vehicle, data=data, partial=True)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        updated = serializer.save()
        self.assertEqual(updated.current_mileage, 16500)

    def test_vehicle_photo_url_serialization(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        image_content = b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\x3b'
        uploaded = SimpleUploadedFile('test_car.gif', image_content, content_type='image/gif')

        self.vehicle.photo = uploaded
        self.vehicle.save()

        serializer = VehicleSerializer(instance=self.vehicle)
        self.assertIsNotNone(serializer.data.get('photo'))
        self.assertIsNotNone(serializer.data.get('photo_url'))
