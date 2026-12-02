from django.db import models
from django.conf import settings


class Vehicle(models.Model):
    FUEL_CHOICES = [
        ('PETROL', 'Petrol'),
        ('DIESEL', 'Diesel'),
        ('ELECTRIC', 'Electric'),
        ('HYBRID', 'Hybrid'),
        ('CNG', 'CNG'),
    ]

    VEHICLE_TYPE_CHOICES = [
        ('TWO_WHEELER', '2-Wheeler (Bike / Scooter)'),
        ('FOUR_WHEELER', '4-Wheeler (Car / SUV)'),
    ]

    TWO_WHEELER_KEYWORDS = [
        'activa', 'splendor', 'pulsar', 'bullet', 'royal enfield', 'jupiter', 'dio',
        'access', 'ntorq', 'passion', 'shine', 'apache', 'r15', 'fz', 'duke', 'rc',
        'chetak', 'ola', 'ather', 'vespa', 'hunter', 'classic 350', 'meteor', 'himalayan',
        'scooter', 'bike', 'motorcycle', 'glamour', 'platina', 'unicorn', 'raider',
        'avenger', 'dominar', 'cb350', 'gixxer', 'burgman', 'aerox', 'ray z'
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='vehicles'
    )
    registration_number = models.CharField(max_length=20, unique=True)
    make = models.CharField(max_length=50) # e.g. Honda, Toyota, Hyundai
    model = models.CharField(max_length=50) # e.g. City, Innova, Creta
    year = models.PositiveIntegerField()
    current_mileage = models.PositiveIntegerField(default=0, help_text="Mileage in kilometers")
    fuel_type = models.CharField(max_length=20, choices=FUEL_CHOICES, default='PETROL')
    vehicle_type = models.CharField(
        max_length=20,
        choices=VEHICLE_TYPE_CHOICES,
        default='FOUR_WHEELER',
        help_text="Classification: Two-Wheeler (Bike/Scooter) or Four-Wheeler (Car/SUV)"
    )
    photo = models.ImageField(upload_to='vehicles/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        # Auto-detect vehicle type if defaulted or not explicitly selected
        combined = f"{self.make} {self.model}".lower()
        if any(kw in combined for kw in self.TWO_WHEELER_KEYWORDS):
            self.vehicle_type = 'TWO_WHEELER'
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.make} {self.model} ({self.registration_number})"
