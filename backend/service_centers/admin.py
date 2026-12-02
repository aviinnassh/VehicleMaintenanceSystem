from django.contrib import admin
from .models import ServiceCenter


@admin.register(ServiceCenter)
class ServiceCenterAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'city', 'phone', 'email', 'is_verified', 'opening_time', 'closing_time', 'created_at')
    list_filter = ('is_verified', 'city', 'created_at')
    search_fields = ('name', 'city', 'address', 'phone', 'email', 'services_offered')
    list_editable = ('is_verified',)
    ordering = ('-created_at',)
