"""Shared HTTP, validation, and JSON helpers for AWS Lambda handlers."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any


class DecimalEncoder(json.JSONEncoder):
    """Encode DynamoDB Decimal values cleanly to int or float."""

    def default(self, obj: Any) -> Any:
        if isinstance(obj, Decimal):
            if obj % 1 == 0:
                return int(obj)
            return float(obj)
        return super().default(obj)


CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Amz-Date,X-Api-Key",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
}


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def json_response(status_code: int, body: Any) -> dict[str, Any]:
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(body, cls=DecimalEncoder),
    }


def parse_body(event: dict[str, Any]) -> dict[str, Any]:
    raw = event.get("body")
    if not raw:
        return {}
    if isinstance(raw, dict):
        return raw
    try:
        return json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON payload: {exc.msg}") from exc


VALID_CATEGORIES = (
    "jackets",
    "blankets",
    "gloves",
    "boots",
    "thermal_wear",
    "sleeping_bags",
    "hats_scarves",
    "socks",
)

VALID_URGENCY = ("critical", "high", "moderate", "low")

VALID_CONDITIONS = ("new", "like_new", "gently_used")

VALID_DONATION_STATUSES = ("matched", "scheduled", "dropped_off", "delivered", "cancelled")

CATEGORY_LABELS = {
    "jackets": "Winter Jackets",
    "blankets": "Blankets",
    "gloves": "Gloves & Mittens",
    "boots": "Insulated Boots",
    "thermal_wear": "Thermal Wear",
    "sleeping_bags": "Sleeping Bags",
    "hats_scarves": "Hats & Scarves",
    "socks": "Wool Socks",
}
