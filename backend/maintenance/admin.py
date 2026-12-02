from django.contrib import admin
from .models import MaintenanceRule, ServiceRecord


@admin.register(MaintenanceRule)
class MaintenanceRuleAdmin(admin.ModelAdmin):
    list_display = ('id', 'service_type', 'mileage_interval', 'time_interval_months')
    search_fields = ('service_type', 'description')


@admin.register(ServiceRecord)
class ServiceRecordAdmin(admin.ModelAdmin):
    list_display = ('id', 'vehicle', 'service_center', 'service_type', 'completion_date', 'mileage_at_service', 'next_due_date', 'next_due_mileage')
    list_filter = ('completion_date', 'service_type')
    search_fields = ('service_type', 'work_performed', 'vehicle__registration_number', 'service_center__name')
    ordering = ('-completion_date',)
