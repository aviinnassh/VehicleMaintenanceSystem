from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):
    """Allows access only to authenticated users with role CUSTOMER."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'CUSTOMER')


class IsServiceCenter(BasePermission):
    """Allows access only to authenticated users with role SERVICE_CENTER."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'SERVICE_CENTER')


class IsAdminRole(BasePermission):
    """Allows access only to authenticated users with role ADMIN or is_staff."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and (request.user.role == 'ADMIN' or request.user.is_staff))


class IsCustomerOrAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and (request.user.role in ['CUSTOMER', 'ADMIN'] or request.user.is_staff))


class IsServiceCenterOrAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and (request.user.role in ['SERVICE_CENTER', 'ADMIN'] or request.user.is_staff))
