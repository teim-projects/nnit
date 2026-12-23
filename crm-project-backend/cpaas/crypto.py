import base64
import hashlib
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings


def _get_fernet() -> Fernet:
    """Derive a stable Fernet key from CPAAS_ENCRYPTION_KEY or Django SECRET_KEY."""
    raw_secret = getattr(settings, "CPAAS_ENCRYPTION_KEY", "") or settings.SECRET_KEY
    digest = hashlib.sha256(raw_secret.encode("utf-8")).digest()
    key = base64.urlsafe_b64encode(digest)
    return Fernet(key)


def encrypt_secret(plaintext: str) -> str:
    """Encrypt a credential string for database storage."""
    if not plaintext:
        return ""
    if plaintext.startswith("enc::"):
        return plaintext
    token = _get_fernet().encrypt(plaintext.encode("utf-8")).decode("utf-8")
    return f"enc::{token}"


def decrypt_secret(stored_value: str) -> str:
    """Decrypt a stored credential string; falls back to raw value if unencrypted."""
    if not stored_value:
        return ""
    if not stored_value.startswith("enc::"):
        return stored_value
    token = stored_value[5:]
    try:
        return _get_fernet().decrypt(token.encode("utf-8")).decode("utf-8")
    except InvalidToken:
        return ""
