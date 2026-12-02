import re
from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

COMMON_WEAK_PASSWORDS = {
    'password', 'password123', '123456', '12345678', '123456789',
    'qwerty', 'admin123', 'welcome', 'letmein', 'abc123456'
}


def validate_phone_number(value):
    """
    Validates phone numbers allowing optional leading '+' and 10 to 15 digits.
    Ignores common formatting characters (spaces, dashes, parentheses).
    """
    if not value or not str(value).strip():
        raise ValidationError(_("Phone number is required."))

    cleaned = re.sub(r'[\s\-\(\)\.]', '', str(value).strip())

    # E.164-compatible: optional leading '+', followed by 10 to 15 digits
    phone_pattern = r'^\+?[0-9]{10,15}$'
    if not re.match(phone_pattern, cleaned):
        raise ValidationError(_("Enter a valid phone number (10 to 15 digits, e.g., +91 9876543210)."))

    # Reject bogus numbers like all identical digits (0000000000, 1111111111)
    digits_only = re.sub(r'\D', '', cleaned)
    if len(set(digits_only)) <= 1:
        raise ValidationError(_("Enter a valid phone number. Repeated single digits are not allowed."))

    return cleaned


def validate_person_name(value, field_label="Name"):
    """
    Validates first/last name to ensure it contains at least 2 characters,
    allows letters, spaces, hyphens, and apostrophes, and rejects pure numbers/symbols.
    """
    if not value or not str(value).strip():
        raise ValidationError(_(f"{field_label} is required."))

    trimmed = str(value).strip()
    if len(trimmed) < 2:
        raise ValidationError(_(f"{field_label} must be at least 2 characters long."))

    if len(trimmed) > 50:
        raise ValidationError(_(f"{field_label} cannot exceed 50 characters."))

    # Must contain at least one letter and only valid name characters
    if not re.search(r'[a-zA-Z\u00C0-\u024F]', trimmed):
        raise ValidationError(_(f"{field_label} must contain letters."))

    if not re.match(r"^[a-zA-Z\u00C0-\u024F\s\.\'\-]+$", trimmed):
        raise ValidationError(_(f"{field_label} can only contain letters, spaces, hyphens, and apostrophes."))

    return trimmed


def validate_password_strength(password, user_context=None):
    """
    Validates password strength:
    - Minimum 6 characters
    - Maximum 128 characters
    - Cannot be all whitespace
    - Cannot be entirely numeric
    - Cannot be a commonly used weak password
    - Cannot match the user's username or email local part
    """
    if not password:
        raise ValidationError(_("Password is required."))

    if len(password) < 6:
        raise ValidationError(_("Password must be at least 6 characters long."))

    if len(password) > 128:
        raise ValidationError(_("Password cannot exceed 128 characters."))

    if password.strip() == '':
        raise ValidationError(_("Password cannot consist solely of whitespace."))

    if password.isdigit():
        raise ValidationError(_("Password cannot be entirely numeric."))

    if password.lower() in COMMON_WEAK_PASSWORDS:
        raise ValidationError(_("This password is too common and easily guessed. Please choose a stronger password."))

    if user_context:
        email = user_context.get('email', '')
        if email and '@' in email:
            local_part = email.split('@')[0].lower()
            if len(local_part) >= 3 and password.lower() == local_part:
                raise ValidationError(_("Password cannot be identical to your email username."))
