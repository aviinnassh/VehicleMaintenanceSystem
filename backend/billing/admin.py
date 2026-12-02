from django.contrib import admin
from .models import Invoice, InvoiceItem


class InvoiceItemInline(admin.TabularInline):
    model = InvoiceItem
    extra = 1


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ('id', 'booking', 'service_charges', 'parts_cost', 'tax_amount', 'total_amount', 'is_paid', 'payment_date', 'created_at')
    list_filter = ('is_paid', 'created_at')
    search_fields = ('booking__id', 'booking__customer__username', 'booking__service_center__name')
    list_editable = ('is_paid',)
    inlines = [InvoiceItemInline]
    ordering = ('-created_at',)


@admin.register(InvoiceItem)
class InvoiceItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'invoice', 'item_type', 'description', 'quantity', 'unit_price', 'total_price')
    list_filter = ('item_type',)
    search_fields = ('description', 'invoice__id')
