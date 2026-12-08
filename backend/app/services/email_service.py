import os
import smtplib
import socket
import subprocess
from email.message import EmailMessage


def is_valid_email_domain(email: str) -> bool:
    """Check if the email's domain has a valid MX mail server."""
    try:
        domain = email.split("@", 1)[1].strip().lower()
        if not domain or "." not in domain:
            return False
        res = subprocess.run(
            ["nslookup", "-type=mx", domain],
            capture_output=True,
            text=True,
            timeout=5,
        )
        if "mail exchanger" in res.stdout.lower():
            return True
        return False
    except (IndexError, subprocess.SubprocessError):
        return False


def send_email_if_configured(to_email: str, subject: str, body: str) -> bool:
    """Send an email via SMTP if SMTP_USER and SMTP_PASSWORD are set in environment."""
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = (os.getenv("SMTP_USER") or "").strip()
    smtp_pass = (os.getenv("SMTP_PASSWORD") or "").strip()
    smtp_from = os.getenv("SMTP_FROM", smtp_user)

    if not smtp_user or not smtp_pass:
        return False

    try:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = smtp_from
        msg["To"] = to_email
        msg.set_content(body)

        with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
        return True
    except Exception:
        return False
