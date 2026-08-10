"""Delivery of one-time passwords over email (SMTP) and SMS (Twilio).

When a channel is not configured (or fails), we fall back to printing the
code to the backend console so the demo keeps working without credentials.
"""

import base64
import logging
import smtplib
import urllib.parse
import urllib.request
from email.message import EmailMessage

from .config import settings

logger = logging.getLogger("iam.notifier")


def email_enabled() -> bool:
    return bool(settings.smtp_host)


def sms_enabled() -> bool:
    return bool(settings.twilio_account_sid and settings.twilio_from_number)


def _send_email(to: str, subject: str, body: str) -> bool:
    message = EmailMessage()
    message["From"] = f"{settings.smtp_from_name} <{settings.smtp_from}>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
        if settings.smtp_tls:
            server.starttls()
        if settings.smtp_user:
            server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(message)
    return True


def _send_sms(to: str, body: str) -> bool:
    url = (
        f"https://api.twilio.com/2010-04-01/Accounts/{settings.twilio_account_sid}"
        "/Messages.json"
    )
    payload = urllib.parse.urlencode(
        {"To": to, "From": settings.twilio_from_number, "Body": body}
    ).encode("utf-8")
    credentials = base64.b64encode(
        f"{settings.twilio_account_sid}:{settings.twilio_auth_token}".encode("utf-8")
    ).decode("ascii")

    request = urllib.request.Request(url, data=payload, method="POST")
    request.add_header("Authorization", f"Basic {credentials}")
    request.add_header("Content-Type", "application/x-www-form-urlencoded")
    with urllib.request.urlopen(request, timeout=15) as response:
        return response.status == 201


def _log_console_fallback(purpose: str, email: str, otp: str, phone: str | None = None) -> None:
    print("=" * 63)
    if phone:
        print(f"  [SPECTRA SENTINEL] {purpose} OTP for {email} ({phone})  ->  {otp}")
    else:
        print(f"  [SPECTRA SENTINEL] {purpose} OTP for {email}  ->  {otp}")
    print("  No real delivery channel configured - code printed to console only.")
    print("=" * 63)


def deliver_otp(
    email: str,
    otp: str,
    purpose: str = "LOGIN",
    phone: str | None = None,
) -> dict:
    """Send an OTP by email and/or SMS. Returns a delivery summary dict."""
    summary: dict = {"email": False, "sms": False, "console": False}
    subject = f"Your Spectra Sentinel {purpose} verification code"
    body = (
        f"Hello,\n\nYour {purpose} verification code is {otp}.\n"
        f"It expires in {settings.otp_expiry_minutes} minutes.\n\n"
        "If you did not request this code, please ignore this message."
    )
    sms_body = (
        f"Your Spectra Sentinel {purpose} code is {otp}. "
        f"Valid for {settings.otp_expiry_minutes} minutes."
    )

    if email_enabled():
        try:
            _send_email(email, subject, body)
            summary["email"] = True
            logger.info("OTP emailed to %s", email)
        except Exception as exc:  # noqa: BLE001 - delivery must never break login
            logger.warning("Email delivery failed for %s: %s", email, exc)
    else:
        logger.warning("SMTP not configured - email OTP not sent to %s", email)

    if phone:
        if sms_enabled():
            try:
                _send_sms(phone, sms_body)
                summary["sms"] = True
                logger.info("OTP texted to %s", phone)
            except Exception as exc:  # noqa: BLE001
                logger.warning("SMS delivery failed for %s: %s", phone, exc)
        else:
            logger.warning("Twilio not configured - SMS OTP not sent to %s", phone)
    else:
        logger.info("No phone number on file for %s - SMS skipped", email)

    if not summary["email"] and not summary["sms"]:
        _log_console_fallback(purpose, email, otp, phone)
        summary["console"] = True

    return summary


def delivery_hint(summary: dict) -> str:
    """Human-readable message telling the user where their code went."""
    if summary.get("email") and summary.get("sms"):
        return "A verification code has been sent to your email and phone."
    if summary.get("email"):
        return "A verification code has been sent to your email."
    if summary.get("sms"):
        return "A verification code has been sent to your phone."
    return "A 6-digit verification code has been generated. Check the backend console."
