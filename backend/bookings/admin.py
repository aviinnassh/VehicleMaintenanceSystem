from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('id', 'customer', 'service_center', 'vehicle', 'service_type', 'booking_date', 'preferred_time', 'status', 'created_at')
    list_filter = ('status', 'booking_date', 'created_at')
    search_fields = ('service_type', 'customer__username', 'customer__email', 'service_center__name', 'vehicle__registration_number')
    list_editable = ('status',)
    ordering = ('-booking_date', '-preferred_time')
