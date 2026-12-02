from django.contrib import admin
from django.utils.html import format_html
from .models import Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ('id', 'registration_number', 'owner', 'make', 'model', 'year', 'fuel_type', 'current_mileage', 'photo_thumbnail', 'created_at')
    list_filter = ('fuel_type', 'year')
    search_fields = ('registration_number', 'make', 'model', 'owner__username', 'owner__email')
    ordering = ('-created_at',)

    def photo_thumbnail(self, obj):
        if obj.photo:
            return format_html('<img src="{}" style="width: 45px; height: 35px; object-fit: cover; border-radius: 4px;" />', obj.photo.url)
        return "—"
    photo_thumbnail.short_description = "Photo"
