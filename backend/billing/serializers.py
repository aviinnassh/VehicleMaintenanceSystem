from rest_framework import serializers
from decimal import Decimal, InvalidOperation
from .models import Invoice, InvoiceItem
from bookings.serializers import BookingSerializer


class InvoiceItemSerializer(serializers.ModelSerializer):
    description = serializers.CharField(required=True, max_length=255)
    quantity = serializers.IntegerField(required=True, min_value=1, max_value=1000)
    unit_price = serializers.DecimalField(required=True, max_digits=10, decimal_places=2, min_value=Decimal('0.00'), max_value=Decimal('1000000.00'))

    class Meta:
        model = InvoiceItem
        fields = ['id', 'invoice', 'item_type', 'description', 'quantity', 'unit_price', 'total_price']
        read_only_fields = ['id', 'total_price']

    def validate_description(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Item description must be at least 2 characters long.")
        return cleaned


class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True, read_only=True)
    booking_details = BookingSerializer(source='booking', read_only=True)
    customer_name = serializers.ReadOnlyField(source='booking.customer.get_full_name')
    vehicle_info = serializers.SerializerMethodField()
    service_center_name = serializers.ReadOnlyField(source='booking.service_center.name')

    class Meta:
        model = Invoice
        fields = [
            'id',
            'booking',
            'booking_details',
            'customer_name',
            'vehicle_info',
            'service_center_name',
            'service_charges',
            'parts_cost',
            'tax_rate',
            'tax_amount',
            'total_amount',
            'is_paid',
            'payment_date',
            'payment_method',
            'transaction_id',
            'notes',
            'items',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'service_charges', 'parts_cost', 'tax_amount', 'total_amount', 'created_at', 'updated_at']

    def get_vehicle_info(self, obj):
        v = obj.booking.vehicle
        return f"{v.make} {v.model} ({v.registration_number})"


class CreateInvoiceWithItemsSerializer(serializers.Serializer):
    booking_id = serializers.IntegerField(required=True, min_value=1)
    tax_rate = serializers.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal('18.00'),
        min_value=Decimal('0.00'),
        max_value=Decimal('50.00')
    )
    notes = serializers.CharField(required=False, allow_blank=True, default='', max_length=1000)
    items = serializers.ListField(
        child=serializers.DictField(),
        allow_empty=False,
        min_length=1,
        max_length=50
    )

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("At least one line item is required to generate an invoice.")

        valid_types = {'LABOR', 'PART', 'SERVICE', 'OTHER'}
        validated_items = []

        for idx, item in enumerate(value, start=1):
            item_type = str(item.get('item_type', 'PART')).upper()
            if item_type not in valid_types:
                raise serializers.ValidationError(
                    f"Item #{idx}: invalid item type '{item_type}'. Must be one of: {', '.join(sorted(valid_types))}."
                )

            desc = str(item.get('description', '')).strip()
            if not desc or len(desc) < 2:
                raise serializers.ValidationError(f"Item #{idx}: description must be at least 2 characters long.")

            try:
                quantity = int(item.get('quantity', 1))
                if quantity < 1 or quantity > 1000:
                    raise serializers.ValidationError(f"Item #{idx}: quantity must be between 1 and 1000.")
            except (ValueError, TypeError):
                raise serializers.ValidationError(f"Item #{idx}: quantity must be a valid whole number.")

            try:
                price = Decimal(str(item.get('unit_price', '0.00')))
                if price < Decimal('0.00') or price > Decimal('1000000.00'):
                    raise serializers.ValidationError(f"Item #{idx}: unit price must be between 0 and 1,000,000.")
            except (ValueError, TypeError, InvalidOperation):
                raise serializers.ValidationError(f"Item #{idx}: unit price must be a valid monetary amount.")

            validated_items.append({
                'item_type': item_type,
                'description': desc,
                'quantity': quantity,
                'unit_price': price,
            })

        return validated_items
