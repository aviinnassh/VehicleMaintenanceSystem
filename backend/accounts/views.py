from rest_framework import status, permissions, viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.authtoken.models import Token
from django.utils import timezone
from .models import User, Notification
from .serializers import (
    RegisterSerializer,
    VerifyOTPSerializer,
    LoginSerializer,
    UserSerializer,
    NotificationSerializer,
)
from datetime import timedelta
from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError
import random


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            token, _ = Token.objects.get_or_create(user=user)
            email_sent = getattr(user, '_email_sent', False)
            email_msg = getattr(user, '_email_msg', '')
            return Response({
                "message": "Registration successful. Please verify your OTP.",
                "user": UserSerializer(user).data,
                "token": token.key,
                "email_sent": email_sent,
                "email_msg": email_msg,
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            user.is_verified = True
            user.otp_code = None
            user.save(update_fields=['is_verified', 'otp_code'])

            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                "message": "Account successfully verified!",
                "user": UserSerializer(user).data,
                "token": token.key,
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ResendOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        if not email or not str(email).strip():
            return Response({"email": "Email address is required."}, status=status.HTTP_400_BAD_REQUEST)

        email = str(email).strip().lower()
        try:
            validate_email(email)
        except DjangoValidationError:
            return Response({"email": "Please enter a valid email address."}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            return Response({"detail": "No account found with this email address."}, status=status.HTTP_404_NOT_FOUND)

        if user.is_verified:
            return Response({"message": "Account is already verified. You can log in directly."}, status=status.HTTP_200_OK)

        # Rate-limit OTP resend (30-second cooldown)
        if user.otp_created_at:
            elapsed = timezone.now() - user.otp_created_at
            if elapsed < timedelta(seconds=30):
                remaining = int(30 - elapsed.total_seconds())
                return Response(
                    {"detail": f"Please wait {remaining} seconds before requesting another verification code."},
                    status=status.HTTP_429_TOO_MANY_REQUESTS
                )

        new_otp = str(random.randint(100000, 999999))
        user.otp_code = new_otp
        user.otp_created_at = timezone.now()
        user.save(update_fields=['otp_code', 'otp_created_at'])

        Notification.objects.create(
            user=user,
            title="OTP Resent",
            message=f"Your new OTP verification code is {new_otp}.",
            notification_type="OTP"
        )

        # Dispatch new OTP to user's registered email
        from .utils import send_otp_email
        email_sent, email_msg = send_otp_email(
            email=user.email,
            otp_code=new_otp,
            user_name=user.first_name or user.username
        )

        return Response({
            "message": "A new verification code has been sent to your email." if email_sent else "A new verification code has been generated.",
            "email_sent": email_sent,
            "email_msg": email_msg,
        }, status=status.HTTP_200_OK)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            token, _ = Token.objects.get_or_create(user=user)
            return Response({
                "message": "Login successful.",
                "token": token.key,
                "user": UserSerializer(user).data,
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    def partial_update(self, request, *args, **kwargs):
        # Allow marking as read
        instance = self.get_object()
        instance.is_read = request.data.get('is_read', True)
        instance.save(update_fields=['is_read'])
        return Response(self.get_serializer(instance).data)

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        count = self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({'message': f'Marked {count} notifications as read.', 'updated': count})

    @action(detail=False, methods=['delete'], url_path='clear-read')
    def clear_read(self, request):
        count, _ = self.get_queryset().filter(is_read=True).delete()
        return Response({'message': f'Cleared {count} read notifications.', 'deleted': count})
