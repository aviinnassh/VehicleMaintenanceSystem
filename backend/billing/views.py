from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from decimal import Decimal
from .models import Invoice, InvoiceItem
from .serializers import InvoiceSerializer, CreateInvoiceWithItemsSerializer
from bookings.models import Booking
from accounts.models import Notification


class InvoiceViewSet(viewsets.ModelViewSet):
    serializer_class = InvoiceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Invoice.objects.all().select_related('booking', 'booking__customer', 'booking__vehicle', 'booking__service_center').prefetch_related('items')
        if user.role == 'ADMIN' or user.is_staff:
            return qs
        if user.role == 'SERVICE_CENTER':
            return qs.filter(booking__service_center__user=user)
        return qs.filter(booking__customer=user)

    def create(self, request, *args, **kwargs):
        serializer = CreateInvoiceWithItemsSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        booking_id = data['booking_id']

        try:
            booking = Booking.objects.get(id=booking_id)
        except Booking.DoesNotExist:
            return Response({"booking_id": "Booking not found."}, status=status.HTTP_404_NOT_FOUND)

        # Check authorization
        user = request.user
        if not (user.role == 'ADMIN' or (user.role == 'SERVICE_CENTER' and booking.service_center.user == user)):
            return Response({"detail": "Only the assigned service center can generate an invoice for this booking."}, status=status.HTTP_403_FORBIDDEN)

        # Check if invoice already exists
        if hasattr(booking, 'invoice'):
            return Response({"detail": "An invoice already exists for this booking."}, status=status.HTTP_400_BAD_REQUEST)

        invoice = Invoice.objects.create(
            booking=booking,
            tax_rate=data.get('tax_rate', Decimal('18.00')),
            notes=data.get('notes', '')
        )

        for item_data in data['items']:
            InvoiceItem.objects.create(
                invoice=invoice,
                item_type=item_data.get('item_type', 'PART'),
                description=item_data.get('description', ''),
                quantity=int(item_data.get('quantity', 1)),
                unit_price=Decimal(str(item_data.get('unit_price', '0.00')))
            )

        invoice.calculate_totals()
        invoice.save()

        # Send notification to customer
        Notification.objects.create(
            user=booking.customer,
            title="Invoice Generated",
            message=f"Invoice #{invoice.id} for ₹{invoice.total_amount} has been generated for your booking #{booking.id}.",
            notification_type="BILLING"
        )

        return Response(InvoiceSerializer(invoice).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='pay')
    def pay_invoice(self, request, pk=None):
        import uuid
        invoice = self.get_object()
        if invoice.is_paid:
            return Response({"detail": "Invoice is already paid."}, status=status.HTTP_400_BAD_REQUEST)

        payment_method = request.data.get('payment_method', 'CARD')
        transaction_id = request.data.get('transaction_id') or f"PAY_DEMO_{uuid.uuid4().hex[:10].upper()}"

        invoice.is_paid = True
        invoice.payment_date = timezone.now()
        invoice.payment_method = payment_method
        invoice.transaction_id = transaction_id
        invoice.save(update_fields=['is_paid', 'payment_date', 'payment_method', 'transaction_id'])

        # Notify service center
        sc_owner = invoice.booking.service_center.user
        Notification.objects.create(
            user=sc_owner,
            title="Payment Received",
            message=f"Payment of ₹{invoice.total_amount} received via {payment_method} (Txn: {transaction_id}) for Invoice #{invoice.id}.",
            notification_type="BILLING"
        )

        # Notify customer
        Notification.objects.create(
            user=invoice.booking.customer,
            title="Payment Successful",
            message=f"Payment for Invoice #{invoice.id} of ₹{invoice.total_amount} was successful. Txn ID: {transaction_id}.",
            notification_type="BILLING"
        )

        return Response({
            "message": "Payment recorded successfully.",
            "invoice": InvoiceSerializer(invoice).data,
            "transaction_id": transaction_id,
            "payment_method": payment_method
        })
