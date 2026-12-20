import logging

from django.conf import settings


logger = logging.getLogger(__name__)


class SMSDeliveryError(Exception):
    """Raised when an SMS delivery backend is unavailable."""


def send_sms(phone: str, message: str) -> None:
    """
    Development-only console transport.

    A real SMS provider must be integrated here before production OTP can be enabled.
    """
    backend = getattr(settings, "SMS_BACKEND", "disabled")

    if backend == "console" and settings.DEBUG:
        logger.warning("Development SMS to %s: %s", phone, message)
        return

    raise SMSDeliveryError("No production SMS provider is configured.")
