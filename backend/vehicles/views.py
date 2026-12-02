from rest_framework import viewsets, permissions
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from .models import Vehicle
from .serializers import VehicleSerializer


class VehicleViewSet(viewsets.ModelViewSet):
    serializer_class = VehicleSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'ADMIN' or user.is_staff:
            return Vehicle.objects.all()
        # Customers only see their own vehicles
        # Service centers can view vehicles that have booked services with them
        if user.role == 'SERVICE_CENTER':
            return Vehicle.objects.filter(bookings__service_center__user=user).distinct()
        return Vehicle.objects.filter(owner=user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
