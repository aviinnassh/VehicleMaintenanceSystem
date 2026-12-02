from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Booking
from .serializers import BookingSerializer, BookingStatusUpdateSerializer
from accounts.models import Notification


class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'ADMIN' or user.is_staff:
            return Booking.objects.all().select_related('customer', 'vehicle', 'service_center')
        if user.role == 'SERVICE_CENTER':
            return Booking.objects.filter(service_center__user=user).select_related('customer', 'vehicle', 'service_center')
        return Booking.objects.filter(customer=user).select_related('customer', 'vehicle', 'service_center')

    def perform_create(self, serializer):
        booking = serializer.save()
        # Notify the service center owner
        sc_owner = booking.service_center.user
        Notification.objects.create(
            user=sc_owner,
            title="New Booking Request",
            message=f"New booking #{booking.id} from {self.request.user.get_full_name() or self.request.user.username} for {booking.vehicle.registration_number} on {booking.booking_date}.",
            notification_type="BOOKING"
        )
        # Notify customer
        Notification.objects.create(
            user=self.request.user,
            title="Booking Submitted",
            message=f"Your booking #{booking.id} with {booking.service_center.name} has been placed.",
            notification_type="BOOKING"
        )

    @action(detail=True, methods=['post'], url_path='status')
    def update_status(self, request, pk=None):
        booking = self.get_object()
        serializer = BookingStatusUpdateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        new_status = serializer.validated_data['status']
        rejection_reason = serializer.validated_data.get('rejection_reason', '')

        # Permission check: Only service center owner or admin can update to ACCEPTED, IN_PROGRESS, COMPLETED, REJECTED
        user = request.user
        is_sc_owner = (user.role == 'SERVICE_CENTER' and booking.service_center.user == user)
        is_admin = (user.role == 'ADMIN' or user.is_staff)
        is_customer = (booking.customer == user)

        if new_status == 'CANCELLED':
            if not (is_customer or is_sc_owner or is_admin):
                return Response({"detail": "Not authorized to cancel this booking."}, status=status.HTTP_403_FORBIDDEN)
        else:
            if not (is_sc_owner or is_admin):
                return Response({"detail": "Only the assigned service center can change this booking status."}, status=status.HTTP_403_FORBIDDEN)

        booking.status = new_status
        if rejection_reason:
            booking.rejection_reason = rejection_reason
        booking.save()

        # Send notification to customer
        Notification.objects.create(
            user=booking.customer,
            title=f"Booking Status: {new_status}",
            message=f"Your booking #{booking.id} at {booking.service_center.name} is now '{new_status}'." + (f" Reason: {rejection_reason}" if rejection_reason else ""),
            notification_type="BOOKING"
        )

        # Send service completion email to customer if status is COMPLETED
        if new_status == 'COMPLETED' and not hasattr(booking, 'service_record'):
            from accounts.utils import send_service_completion_email
            send_service_completion_email(
                customer_email=booking.customer.email,
                customer_name=booking.customer.get_full_name() or booking.customer.username,
                vehicle_info=f"{booking.vehicle.make} {booking.vehicle.model} ({booking.vehicle.registration_number})",
                service_center_name=booking.service_center.name,
                service_type=booking.service_type,
                completion_date=booking.booking_date,
                booking_id=booking.id
            )

        return Response(BookingSerializer(booking, context={'request': request}).data)
