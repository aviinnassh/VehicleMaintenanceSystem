from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ServiceCenterViewSet

router = DefaultRouter()
router.register(r'service-centers', ServiceCenterViewSet, basename='service-center')

urlpatterns = [
    path('', include(router.urls)),
]
