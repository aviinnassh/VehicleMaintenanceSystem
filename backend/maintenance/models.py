from django.db import models
from vehicles.models import Vehicle
from service_centers.models import ServiceCenter


class MaintenanceRule(models.Model):
    APPLIES_TO_CHOICES = [
        ('ALL', 'All Vehicles'),
        ('TWO_WHEELER', '2-Wheeler (Bike / Scooter)'),
        ('FOUR_WHEELER', '4-Wheeler (Car / SUV)'),
    ]

    service_type = models.CharField(max_length=120)
    vehicle_type = models.CharField(
        max_length=20,
        choices=APPLIES_TO_CHOICES,
        default='ALL',
        help_text="Target vehicle classification: 2-Wheeler, 4-Wheeler, or All"
    )
    mileage_interval = models.PositiveIntegerField(help_text="Service interval in kilometers")
    time_interval_months = models.PositiveIntegerField(help_text="Service interval in months")
    description = models.TextField(blank=True, default='')

    class Meta:
        unique_together = ('service_type', 'vehicle_type')

    def __str__(self):
        return f"[{self.vehicle_type}] {self.service_type} (Every {self.mileage_interval} km / {self.time_interval_months} mo)"


class ServiceRecord(models.Model):
    booking = models.OneToOneField(
        'bookings.Booking',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='service_record'
    )
    vehicle = models.ForeignKey(
        Vehicle,
        on_delete=models.CASCADE,
        related_name='service_records'
    )
    service_center = models.ForeignKey(
        ServiceCenter,
        on_delete=models.CASCADE,
        related_name='service_records'
    )
    service_type = models.CharField(max_length=120)
    work_performed = models.TextField()
    mileage_at_service = models.PositiveIntegerField()
    completion_date = models.DateField()
    next_due_mileage = models.PositiveIntegerField(null=True, blank=True)
    next_due_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-completion_date']

    def __str__(self):
        return f"Service on {self.vehicle.registration_number} - {self.service_type} ({self.completion_date})"
