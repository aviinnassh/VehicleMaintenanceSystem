from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MaintenanceRuleViewSet, ServiceRecordViewSet

router = DefaultRouter()
router.register(r'rules', MaintenanceRuleViewSet, basename='maintenance-rule')
router.register(r'records', ServiceRecordViewSet, basename='service-record')

urlpatterns = [
    path('', include(router.urls)),
]
