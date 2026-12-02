from django.db import models
from django.conf import settings


class ServiceCenter(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='service_center_profile',
        limit_choices_to={'role': 'SERVICE_CENTER'}
    )
    name = models.CharField(max_length=200)
    profile_photo = models.ImageField(upload_to='service_centers/', blank=True, null=True)
    description = models.TextField(blank=True, default='')
    services_offered = models.CharField(
        max_length=500,
        blank=True,
        default='General Service, Oil Change, Brake Inspection, Wheel Alignment'
    )
    address = models.TextField()
    city = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    is_verified = models.BooleanField(default=False)
    opening_time = models.TimeField(default='09:00:00')
    closing_time = models.TimeField(default='18:00:00')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        status = "Verified" if self.is_verified else "Pending Verification"
        return f"{self.name} ({self.city}) - [{status}]"
