import logging
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)


def send_otp_email(email, otp_code, user_name=''):
    """
    Sends a branded, responsive HTML OTP verification email to the user.
    """
    subject = f"{otp_code} is your AutoCare verification code"
    greeting = f"Hello {user_name}," if user_name else "Hello,"

    html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verification Code</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #063B3B 0%, #0D9488 100%); padding: 28px 24px; text-align: center; color: #FFFFFF;">
        <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 0.5px;">AutoCare</h1>
        <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Vehicle Maintenance & Service Management</p>
      </td>
    </tr>
    <!-- Content -->
    <tr>
      <td style="padding: 32px 28px;">
        <div style="font-size: 16px; font-weight: 600; color: #0F172A; margin-bottom: 8px;">{greeting}</div>
        <p style="font-size: 14px; color: #64748B; line-height: 1.6; margin: 0 0 20px;">
          Thank you for using AutoCare. Please use the 6-digit verification code below to verify your email address and activate your account.
        </p>

        <!-- OTP Display Box -->
        <div style="text-align: center; margin: 24px 0;">
          <div style="display: inline-block; background: #F0FDFA; border: 2px dashed #0D9488; border-radius: 12px; padding: 18px 32px;">
            <div style="font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #0D9488; font-family: 'Courier New', Courier, monospace;">{otp_code}</div>
            <div style="display: inline-block; background: #FEF3C7; color: #92400E; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 12px; margin-top: 8px;">Valid for 10 minutes</div>
          </div>
        </div>

        <p style="font-size: 13px; color: #64748B; line-height: 1.5; margin: 0 0 20px;">
          Enter this code on the verification screen to proceed. If you did not request this verification, you can safely ignore this email.
        </p>

        <div style="border-top: 1px solid #F1F5F9; padding-top: 16px; font-size: 12px; color: #94A3B8; line-height: 1.4;">
          <strong>Security Notice:</strong> Never share your verification code with anyone. AutoCare staff will never contact you asking for your OTP code.
        </div>
      </td>
    </tr>
    <!-- Footer -->
    <tr>
      <td style="background: #F8FAFC; padding: 16px; text-align: center; font-size: 11px; color: #94A3B8; border-top: 1px solid #E2E8F0;">
        &copy; 2026 AutoCare Platform • Secure Vehicle Health & Maintenance
      </td>
    </tr>
  </table>
</body>
</html>"""

    plain_content = (
        f"{greeting}\n\n"
        f"Your AutoCare verification code is: {otp_code}\n\n"
        f"This code will expire in 10 minutes.\n\n"
        f"If you did not request this code, please ignore this email.\n\n"
        f"— The AutoCare Team\n"
    )

    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', None) or getattr(settings, 'EMAIL_HOST_USER', None)

    try:
        sent_count = send_mail(
            subject=subject,
            message=plain_content,
            from_email=from_email,
            recipient_list=[email],
            html_message=html_content,
            fail_silently=False
        )
        logger.info(f"Successfully sent OTP email to {email} (count: {sent_count})")
        return True, "Email sent successfully."
    except Exception as exc:
        err_str = str(exc)
        logger.error(f"Failed to send OTP email to {email}: {err_str}", exc_info=True)
        if "534" in err_str or "WebLoginRequired" in err_str or "Connection unexpectedly closed" in err_str:
            reason = "Google Gmail SMTP blocked sign-in (534 WebLoginRequired). Google requires browser authorization or fresh App Password."
        elif "535" in err_str or "BadCredentials" in err_str:
            reason = "Google Gmail SMTP rejected username or app password."
        else:
            reason = err_str
        return False, reason


def send_service_completion_email(
    customer_email,
    customer_name,
    vehicle_info,
    service_center_name,
    service_type,
    completion_date=None,
    mileage=None,
    work_performed=None,
    next_due_date=None,
    next_due_mileage=None,
    booking_id=None
):
    """
    Sends a branded, responsive HTML service completion notification email to the customer.
    """
    if not customer_email:
        logger.warning("send_service_completion_email skipped: No customer email provided.")
        return False, "No customer email provided."

    subject = f"🚗 Service Completed: {vehicle_info} is Ready for Pickup!"
    greeting = f"Hello {customer_name}," if customer_name else "Hello Valued Customer,"
    date_str = str(completion_date) if completion_date else "Today"

    # Detail rows
    details_html = f"""
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #64748B; font-size: 13px; width: 40%;">Vehicle</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #0F172A; font-weight: 600; font-size: 13px;">{vehicle_info}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #64748B; font-size: 13px;">Service Center</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #0F172A; font-weight: 600; font-size: 13px;">{service_center_name}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #64748B; font-size: 13px;">Service Type</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #0D9488; font-weight: 700; font-size: 13px;">{service_type}</td>
      </tr>
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #64748B; font-size: 13px;">Date Completed</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #0F172A; font-weight: 600; font-size: 13px;">{date_str}</td>
      </tr>
    """

    if mileage:
        details_html += f"""
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #64748B; font-size: 13px;">Odometer Reading</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #0F172A; font-weight: 600; font-size: 13px;">{mileage:,} km</td>
      </tr>
        """

    if work_performed:
        details_html += f"""
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #64748B; font-size: 13px;">Work Done</td>
        <td style="padding: 10px 0; border-bottom: 1px solid #F1F5F9; color: #334155; font-size: 13px; line-height: 1.5;">{work_performed}</td>
      </tr>
        """

    next_due_parts = []
    if next_due_mileage:
        next_due_parts.append(f"At {next_due_mileage:,} km")
    if next_due_date:
        next_due_parts.append(f"by {next_due_date}")
    if next_due_parts:
        next_due_text = " or ".join(next_due_parts)
        details_html += f"""
      <tr>
        <td style="padding: 10px 0; color: #64748B; font-size: 13px;">Next Recommended Service</td>
        <td style="padding: 10px 0; color: #0284C7; font-weight: 700; font-size: 13px;">{next_due_text}</td>
      </tr>
        """

    html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Service Completed</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px; color: #1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 540px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
    <!-- Header -->
    <tr>
      <td style="background: linear-gradient(135deg, #063B3B 0%, #0D9488 100%); padding: 30px 24px; text-align: center; color: #FFFFFF;">
        <div style="display: inline-block; background: rgba(255,255,255,0.18); border-radius: 50%; padding: 10px 14px; font-size: 24px; margin-bottom: 8px;">🔧</div>
        <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 0.5px;">AutoCare</h1>
        <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Vehicle Maintenance & Service Management</p>
      </td>
    </tr>
    <!-- Status Banner -->
    <tr>
      <td style="background: #ECFDF5; border-bottom: 1px solid #A7F3D0; padding: 12px 24px; text-align: center;">
        <span style="color: #065F46; font-weight: 700; font-size: 12px; letter-spacing: 0.6px; text-transform: uppercase;">
          ✓ Service Completed & Ready For Pickup
        </span>
      </td>
    </tr>
    <!-- Body -->
    <tr>
      <td style="padding: 28px 26px;">
        <div style="font-size: 16px; font-weight: 600; color: #0F172A; margin-bottom: 8px;">{greeting}</div>
        <p style="font-size: 14px; color: #64748B; line-height: 1.6; margin: 0 0 20px;">
          Great news! The service for your vehicle <strong>{vehicle_info}</strong> has been completed at <strong>{service_center_name}</strong>. Your vehicle is inspected and ready for pickup.
        </p>

        <!-- Service Summary Box -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px 20px; margin-bottom: 22px;">
          {details_html}
        </table>

        <!-- Call to Action -->
        <div style="text-align: center; margin: 26px 0 16px;">
          <a href="http://localhost:5173/dashboard" style="display: inline-block; background: #0D9488; color: #FFFFFF; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 8px; text-decoration: none; box-shadow: 0 2px 8px rgba(13,148,136,0.3);">
            View Service History & Invoices
          </a>
        </div>

        <p style="font-size: 12px; color: #94A3B8; text-align: center; margin: 0;">
          If you have any questions regarding this service, please reach out directly to {service_center_name}.
        </p>
      </td>
    </tr>
    <!-- Footer -->
    <tr>
      <td style="background: #F8FAFC; padding: 16px; text-align: center; font-size: 11px; color: #94A3B8; border-top: 1px solid #E2E8F0;">
        &copy; 2026 AutoCare Platform • Secure Vehicle Health & Maintenance
      </td>
    </tr>
  </table>
</body>
</html>"""

    plain_lines = [
        f"{greeting}\n",
        f"Great news! Your vehicle service has been completed at {service_center_name}.\n",
        f"Vehicle: {vehicle_info}",
        f"Service Center: {service_center_name}",
        f"Service Type: {service_type}",
        f"Date Completed: {date_str}",
    ]
    if mileage:
        plain_lines.append(f"Odometer Reading: {mileage:,} km")
    if work_performed:
        plain_lines.append(f"Work Done: {work_performed}")
    if next_due_parts:
        plain_lines.append(f"Next Recommended Service: {' or '.join(next_due_parts)}")

    plain_lines.append("\nYour vehicle is ready for pickup!")
    plain_lines.append("View your dashboard and invoices at: http://localhost:5173/dashboard\n")
    plain_lines.append("— The AutoCare Team")

    plain_content = "\n".join(plain_lines)
    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', None) or getattr(settings, 'EMAIL_HOST_USER', None)

    try:
        sent_count = send_mail(
            subject=subject,
            message=plain_content,
            from_email=from_email,
            recipient_list=[customer_email],
            html_message=html_content,
            fail_silently=False
        )
        logger.info(f"Successfully sent service completion email to {customer_email} for vehicle {vehicle_info}")
        return True, "Service completion email sent successfully."
    except Exception as exc:
        err_str = str(exc)
        logger.error(f"Failed to send service completion email to {customer_email}: {err_str}", exc_info=True)
        return False, err_str
