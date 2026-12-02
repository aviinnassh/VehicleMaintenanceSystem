from django.db import models
from decimal import Decimal


class Invoice(models.Model):
    booking = models.OneToOneField(
        'bookings.Booking',
        on_delete=models.CASCADE,
        related_name='invoice'
    )
    service_charges = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    parts_cost = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('18.00'), help_text="Tax percentage (e.g., 18% GST)")
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    is_paid = models.BooleanField(default=False)
    payment_date = models.DateTimeField(null=True, blank=True)
    payment_method = models.CharField(max_length=50, blank=True, default='')  # 'UPI', 'CARD', 'NETBANKING'
    transaction_id = models.CharField(max_length=100, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def calculate_totals(self):
        """Calculates service_charges, parts_cost, tax_amount and total_amount from items."""
        items = self.items.all()
        labor_total = sum(item.total_price for item in items if item.item_type == 'LABOR')
        parts_total = sum(item.total_price for item in items if item.item_type in ['PART', 'OTHER'])

        self.service_charges = labor_total
        self.parts_cost = parts_total
        subtotal = labor_total + parts_total
        self.tax_amount = round(subtotal * (self.tax_rate / Decimal('100.00')), 2)
        self.total_amount = subtotal + self.tax_amount
        return self.total_amount

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Invoice #{self.id} for Booking #{self.booking_id} - Total: ₹{self.total_amount}"


class InvoiceItem(models.Model):
    ITEM_TYPES = [
        ('LABOR', 'Service / Labor Charge'),
        ('PART', 'Spare Part'),
        ('OTHER', 'Consumables / Other'),
    ]

    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.CASCADE,
        related_name='items'
    )
    item_type = models.CharField(max_length=20, choices=ITEM_TYPES, default='PART')
    description = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)

    def save(self, *args, **kwargs):
        self.total_price = Decimal(self.quantity) * Decimal(self.unit_price)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.description} ({self.quantity} x ₹{self.unit_price})"
