from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from datetime import timedelta, date
from django.utils import timezone
from django.db import models, transaction
from .models import MaintenanceRule, ServiceRecord
from .serializers import MaintenanceRuleSerializer, ServiceRecordSerializer
from vehicles.models import Vehicle
from accounts.models import Notification


class MaintenanceRuleViewSet(viewsets.ModelViewSet):
    queryset = MaintenanceRule.objects.all()
    serializer_class = MaintenanceRuleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        # Only admin can create or edit rules
        if self.request.user.role == 'ADMIN' or self.request.user.is_staff:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]


class ServiceRecordViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        vehicle_id = self.request.query_params.get('vehicle')
        qs = ServiceRecord.objects.all().select_related('vehicle', 'service_center', 'booking')

        if user.role == 'ADMIN' or user.is_staff:
            pass
        elif user.role == 'SERVICE_CENTER':
            qs = qs.filter(service_center__user=user)
        else:
            qs = qs.filter(vehicle__owner=user)

        if vehicle_id:
            qs = qs.filter(vehicle_id=vehicle_id)
        return qs

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        booking_id = request.data.get('booking')
        if booking_id:
            existing = ServiceRecord.objects.filter(booking_id=booking_id).first()
            if existing:
                serializer = self.get_serializer(existing, data=request.data, partial=True)
                serializer.is_valid(raise_exception=True)
                self.perform_update(serializer)
                if existing.booking and existing.booking.status != 'COMPLETED':
                    existing.booking.status = 'COMPLETED'
                    existing.booking.save(update_fields=['status'])
                return Response(serializer.data, status=status.HTTP_200_OK)
        return super().create(request, *args, **kwargs)

    @transaction.atomic
    def perform_create(self, serializer):
        record = serializer.save()

        # Update vehicle mileage if service mileage is higher
        vehicle = record.vehicle
        if record.mileage_at_service > vehicle.current_mileage:
            vehicle.current_mileage = record.mileage_at_service
            vehicle.save(update_fields=['current_mileage'])

        # Auto-calculate next due mileage and next due date if matching rule exists
        v_type = getattr(vehicle, 'vehicle_type', 'FOUR_WHEELER') or 'FOUR_WHEELER'
        rule = MaintenanceRule.objects.filter(
            service_type__iexact=record.service_type
        ).filter(
            models.Q(vehicle_type='ALL') | models.Q(vehicle_type=v_type)
        ).first()
        updated = False
        if rule:
            if not record.next_due_mileage:
                record.next_due_mileage = record.mileage_at_service + rule.mileage_interval
                updated = True
            if not record.next_due_date and record.completion_date:
                # Add time interval in days (approx 30 days per month)
                record.next_due_date = record.completion_date + timedelta(days=rule.time_interval_months * 30)
                updated = True
            if updated:
                record.save(update_fields=['next_due_mileage', 'next_due_date'])

        # Automatically mark the booking completed
        if record.booking and record.booking.status != 'COMPLETED':
            record.booking.status = 'COMPLETED'
            record.booking.save(update_fields=['status'])

        # Send notification to vehicle owner
        Notification.objects.create(
            user=vehicle.owner,
            title="Service Record Logged",
            message=f"Service '{record.service_type}' logged for {vehicle.registration_number} at {record.mileage_at_service} km.",
            notification_type="SERVICE"
        )

        # Send service completion email to vehicle owner
        from accounts.utils import send_service_completion_email
        send_service_completion_email(
            customer_email=vehicle.owner.email,
            customer_name=vehicle.owner.get_full_name() or vehicle.owner.username,
            vehicle_info=f"{vehicle.make} {vehicle.model} ({vehicle.registration_number})",
            service_center_name=record.service_center.name,
            service_type=record.service_type,
            completion_date=record.completion_date,
            mileage=record.mileage_at_service,
            work_performed=record.work_performed,
            next_due_date=record.next_due_date,
            next_due_mileage=record.next_due_mileage,
            booking_id=record.booking.id if record.booking else None
        )

    @transaction.atomic
    def perform_update(self, serializer):
        record = serializer.save()

        vehicle = record.vehicle
        if record.mileage_at_service > vehicle.current_mileage:
            vehicle.current_mileage = record.mileage_at_service
            vehicle.save(update_fields=['current_mileage'])

        v_type = getattr(vehicle, 'vehicle_type', 'FOUR_WHEELER') or 'FOUR_WHEELER'
        rule = MaintenanceRule.objects.filter(
            service_type__iexact=record.service_type
        ).filter(
            models.Q(vehicle_type='ALL') | models.Q(vehicle_type=v_type)
        ).first()
        updated = False
        if rule:
            if not record.next_due_mileage:
                record.next_due_mileage = record.mileage_at_service + rule.mileage_interval
                updated = True
            if not record.next_due_date and record.completion_date:
                record.next_due_date = record.completion_date + timedelta(days=rule.time_interval_months * 30)
                updated = True
            if updated:
                record.save(update_fields=['next_due_mileage', 'next_due_date'])

        if record.booking and record.booking.status != 'COMPLETED':
            record.booking.status = 'COMPLETED'
            record.booking.save(update_fields=['status'])

        # Send service completion email to vehicle owner on record update
        from accounts.utils import send_service_completion_email
        send_service_completion_email(
            customer_email=vehicle.owner.email,
            customer_name=vehicle.owner.get_full_name() or vehicle.owner.username,
            vehicle_info=f"{vehicle.make} {vehicle.model} ({vehicle.registration_number})",
            service_center_name=record.service_center.name,
            service_type=record.service_type,
            completion_date=record.completion_date,
            mileage=record.mileage_at_service,
            work_performed=record.work_performed,
            next_due_date=record.next_due_date,
            next_due_mileage=record.next_due_mileage,
            booking_id=record.booking.id if record.booking else None
        )

    @action(detail=False, methods=['get'], url_path='recommendations')
    def recommendations(self, request):
        """Intelligent service recommendations tailored for 2-Wheelers and 4-Wheelers."""
        user = request.user
        vehicle_id = request.query_params.get('vehicle_id')

        vehicles = Vehicle.objects.filter(owner=user) if user.role == 'CUSTOMER' else Vehicle.objects.all()
        if vehicle_id:
            vehicles = vehicles.filter(id=vehicle_id)

        all_rules = list(MaintenanceRule.objects.all())
        today = date.today()
        recommendations = []

        for v in vehicles:
            v_type = getattr(v, 'vehicle_type', 'FOUR_WHEELER') or 'FOUR_WHEELER'
            # Filter rules applicable specifically to this vehicle's classification
            applicable_rules = [r for r in all_rules if r.vehicle_type in ['ALL', v_type]]
            records = ServiceRecord.objects.filter(vehicle=v)

            for rule in applicable_rules:
                # Find the most recent record for this service type
                last_record = records.filter(service_type__iexact=rule.service_type).order_by('-completion_date').first()

                last_mileage = last_record.mileage_at_service if last_record else 0
                last_date = last_record.completion_date if last_record else (v.created_at.date() if hasattr(v, 'created_at') else today)

                due_mileage = last_mileage + rule.mileage_interval
                due_date = last_date + timedelta(days=rule.time_interval_months * 30)

                km_remaining = due_mileage - v.current_mileage
                days_remaining = (due_date - today).days

                is_overdue = km_remaining <= 0 or days_remaining <= 0
                threshold_km = 300 if v_type == 'TWO_WHEELER' else 500
                is_due_soon = (0 < km_remaining <= threshold_km) or (0 < days_remaining <= 15)

                # Accurate wear condition calculation
                urgency = 'CRITICAL' if is_overdue else ('HIGH' if is_due_soon else 'NORMAL')
                status_label = 'Overdue' if is_overdue else ('Due Soon' if is_due_soon else 'Recommended')

                # Calculate health / lifecycle progress percentage
                usage_km = v.current_mileage - last_mileage
                wear_percent = min(100, max(0, int((usage_km / rule.mileage_interval) * 100))) if rule.mileage_interval else 0

                recommendations.append({
                    'vehicle_id': v.id,
                    'vehicle_model': f"{v.make} {v.model} ({v.registration_number})",
                    'vehicle_type': v_type,
                    'vehicle_type_display': '2-Wheeler' if v_type == 'TWO_WHEELER' else '4-Wheeler',
                    'current_mileage': v.current_mileage,
                    'service_type': rule.service_type,
                    'description': rule.description,
                    'interval_km': rule.mileage_interval,
                    'interval_months': rule.time_interval_months,
                    'last_serviced_date': str(last_date) if last_record else 'Never',
                    'last_serviced_mileage': last_mileage if last_record else 0,
                    'due_mileage': due_mileage,
                    'due_date': str(due_date),
                    'km_remaining': km_remaining,
                    'days_remaining': days_remaining,
                    'wear_percent': wear_percent,
                    'urgency': urgency,
                    'status': status_label
                })

        # Sort recommendations by urgency: CRITICAL first, then HIGH, then lowest km_remaining
        urgency_order = {'CRITICAL': 0, 'HIGH': 1, 'NORMAL': 2}
        recommendations.sort(key=lambda r: (urgency_order.get(r['urgency'], 3), r['km_remaining']))

        return Response(recommendations)
