"""The reference printed on a booking and encoded in its QR code."""
import secrets

# Crockford base32: no I, L, O or U, so a code read aloud or typed by hand is not mistaken.
ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def new_booking_code() -> str:
    """A random, hard-to-guess code such as TN-7K3F-9QXM."""
    chars = "".join(secrets.choice(ALPHABET) for _ in range(8))
    return f"TN-{chars[:4]}-{chars[4:]}"
