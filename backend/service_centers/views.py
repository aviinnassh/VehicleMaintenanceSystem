from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db.models import Q
from .models import ServiceCenter
from .serializers import ServiceCenterSerializer


class ServiceCenterViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceCenterSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'cities']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'ADMIN' or user.is_staff:
            qs = ServiceCenter.objects.all()
        elif user.role == 'SERVICE_CENTER':
            qs = ServiceCenter.objects.filter(Q(is_verified=True) | Q(user=user)).distinct()
        else:
            qs = ServiceCenter.objects.filter(is_verified=True)

        # Search parameter filter
        search = self.request.query_params.get('search')
        if search:
            search = search.strip()
            qs = qs.filter(
                Q(name__icontains=search) |
                Q(city__icontains=search) |
                Q(address__icontains=search) |
                Q(services_offered__icontains=search) |
                Q(description__icontains=search)
            )

        # City filter
        city = self.request.query_params.get('city')
        if city and city.lower() != 'all':
            qs = qs.filter(city__iexact=city.strip())

        return qs.order_by('name')

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)
        if request.method in ['PUT', 'PATCH', 'DELETE']:
            if not (request.user.role == 'ADMIN' or request.user.is_staff or obj.user == request.user):
                self.permission_denied(
                    request,
                    message="You do not have permission to modify this service center profile."
                )

    @action(detail=False, methods=['get', 'patch', 'put'], url_path='my-profile')
    def my_profile(self, request):
        """Allows a logged-in service center user to view or update their workshop profile."""
        if request.user.role != 'SERVICE_CENTER':
            return Response(
                {"detail": "Only service center accounts have a workshop profile."},
                status=status.HTTP_403_FORBIDDEN
            )

        profile = getattr(request.user, 'service_center_profile', None)
        if not profile:
            return Response(
                {"detail": "Service center profile not found for this account."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.method == 'GET':
            serializer = self.get_serializer(profile)
            return Response(serializer.data)

        # PATCH / PUT
        serializer = self.get_serializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'], url_path='cities')
    def cities(self, request):
        """Returns unique cities with verified service centers for quick customer filtering."""
        city_list = (
            ServiceCenter.objects.filter(is_verified=True)
            .values_list('city', flat=True)
            .distinct()
            .order_by('city')
        )
        return Response(list(city_list))

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def toggle_verify(self, request, pk=None):
        """Admin action to verify or unverify a service center."""
        if not (request.user.role == 'ADMIN' or request.user.is_staff):
            return Response({"detail": "Only administrators can verify service centers."}, status=status.HTTP_403_FORBIDDEN)

        center = self.get_object()
        center.is_verified = not center.is_verified
        center.save(update_fields=['is_verified'])

        from accounts.models import Notification
        Notification.objects.create(
            user=center.user,
            title="Service Center Verification Update",
            message=f"Your center '{center.name}' verification status is now: {'Verified' if center.is_verified else 'Pending Verification'}.",
            notification_type="VERIFICATION"
        )

        return Response({
            "message": f"Service center verification updated to: {center.is_verified}",
            "is_verified": center.is_verified
        })
