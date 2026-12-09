"""Tamper-evident evidence packs.

The export ends with a signature row: an HMAC-SHA256 of everything above it, made with a secret
only the server knows. Change one digit in the file and the signature no longer matches, and
nobody without the secret can make a new valid one. Verifying recomputes it and compares.
"""
import hashlib
import hmac
import os

SIGNATURE_PREFIX = "signature,hmac-sha256,"
# Set EVIDENCE_SECRET in production. The default only exists so the app runs out of the box.
_SECRET = os.environ.get("EVIDENCE_SECRET", "dev-only-change-me").encode()


def _normalise(body: str) -> bytes:
    # Windows tools may save \r\n line endings; that alone should not count as tampering.
    return body.replace("\r\n", "\n").encode("utf-8")


def sign(body: str) -> str:
    return hmac.new(_SECRET, _normalise(body), hashlib.sha256).hexdigest()


def append_signature(body: str) -> str:
    return f"{body}{SIGNATURE_PREFIX}{sign(body)}\n"


def verify(content: bytes) -> dict:
    try:
        text = content.decode("utf-8-sig").replace("\r\n", "\n")
    except UnicodeDecodeError:
        return {"valid": False, "reason": "This is not a text CSV file."}

    lines = text.rstrip("\n").split("\n")
    last = lines[-1] if lines else ""
    if not last.startswith(SIGNATURE_PREFIX):
        return {"valid": False, "reason": "No signature found. Is this an evidence pack exported from Farm Water Log?"}

    claimed = last[len(SIGNATURE_PREFIX):].strip()
    body = "\n".join(lines[:-1]) + "\n"
    if not hmac.compare_digest(claimed, sign(body)):  # constant-time compare
        return {"valid": False, "reason": "The file was changed after it was exported. The signature does not match."}

    farm_name = next((line.split(",", 2)[2] for line in lines if line.startswith("farm,name,")), None)
    return {"valid": True, "reason": "Untouched since export. The signature matches.", "farm_name": farm_name}
