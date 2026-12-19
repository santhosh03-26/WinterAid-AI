"""Donation pledge endpoints."""

from __future__ import annotations

import uuid
from typing import Any

from src.services.db import get_repository
from src.utils import (
    VALID_CATEGORIES,
    VALID_CONDITIONS,
    VALID_DONATION_STATUSES,
    json_response,
    parse_body,
    utc_now_iso,
)


def list_donations(event: dict[str, Any]) -> dict[str, Any]:
    repo = get_repository()
    donations = repo.list_donations()
    params = event.get("queryStringParameters") or {}
    status_filter = (params.get("status") or "").strip().lower()
    if status_filter and status_filter != "all":
        donations = [d for d in donations if d.get("status") == status_filter]
    return json_response(200, {"donations": donations, "count": len(donations)})


def create_donation(event: dict[str, Any]) -> dict[str, Any]:
    try:
        body = parse_body(event)
    except ValueError as exc:
        return json_response(400, {"error": str(exc)})

    donor_name = str(body.get("donorName", "")).strip()
    donor_email = str(body.get("donorEmail", "")).strip()
    description = str(body.get("description", "")).strip()
    category = str(body.get("category", "")).strip().lower()
    condition = str(body.get("condition", "gently_used")).strip().lower()
    shelter_id = str(body.get("matchedShelterId", "")).strip()
    need_id = str(body.get("matchedNeedId", "")).strip()

    try:
        quantity = int(body.get("quantity", 1))
    except (TypeError, ValueError):
        return json_response(400, {"error": "quantity must be a positive integer."})

    if not donor_name or not description:
        return json_response(400, {"error": "donorName and description are required."})
    if category not in VALID_CATEGORIES:
        return json_response(400, {"error": f"category must be one of: {', '.join(VALID_CATEGORIES)}"})
    if condition not in VALID_CONDITIONS:
        return json_response(400, {"error": f"condition must be one of: {', '.join(VALID_CONDITIONS)}"})
    if quantity < 1:
        return json_response(400, {"error": "quantity must be at least 1."})

    repo = get_repository()
    shelter = repo.get_shelter(shelter_id) if shelter_id else None
    if shelter_id and not shelter:
        return json_response(404, {"error": f"Shelter '{shelter_id}' not found."})

    now = utc_now_iso()
    donation = {
        "donationId": f"don-{uuid.uuid4().hex[:8]}",
        "donorName": donor_name,
        "donorEmail": donor_email,
        "donorNeighborhood": str(body.get("donorNeighborhood", "")).strip() or "Downtown",
        "category": category,
        "description": description,
        "size": str(body.get("size", "Any")).strip() or "Any",
        "condition": condition,
        "quantity": quantity,
        "matchedShelterId": shelter["shelterId"] if shelter else None,
        "matchedShelterName": shelter["name"] if shelter else None,
        "matchedNeedId": need_id or None,
        "matchScore": int(body.get("matchScore", 0)) if body.get("matchScore") is not None else None,
        "aiRationale": str(body.get("aiRationale", "")).strip(),
        "status": "scheduled" if body.get("dropOffWindow") else "matched",
        "dropOffWindow": str(body.get("dropOffWindow", "")).strip(),
        "createdAt": now,
        "updatedAt": now,
    }
    repo.put_donation(donation)

    updated_need = None
    if need_id:
        updated_need = repo.increment_need_fulfilled(need_id, quantity)

    return json_response(201, {"donation": donation, "updatedNeed": updated_need})


def update_donation_status(donation_id: str, event: dict[str, Any]) -> dict[str, Any]:
    try:
        body = parse_body(event)
    except ValueError as exc:
        return json_response(400, {"error": str(exc)})

    new_status = str(body.get("status", "")).strip().lower()
    if new_status not in VALID_DONATION_STATUSES:
        return json_response(400, {"error": f"status must be one of: {', '.join(VALID_DONATION_STATUSES)}"})

    repo = get_repository()
    existing = repo.get_donation(donation_id)
    if not existing:
        return json_response(404, {"error": f"Donation '{donation_id}' not found."})

    old_status = existing.get("status")
    updated = repo.update_donation_status(
        donation_id,
        new_status,
        drop_off_window=body.get("dropOffWindow"),
    )

    # Reverse the fulfilled counter if a previously active pledge is cancelled
    if new_status == "cancelled" and old_status != "cancelled" and existing.get("matchedNeedId"):
        repo.increment_need_fulfilled(existing["matchedNeedId"], -int(existing.get("quantity", 0)))

    return json_response(200, {"donation": updated})
