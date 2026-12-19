"""Shelter and shelter-need endpoints."""

from __future__ import annotations

import uuid
from typing import Any

from src.services.db import get_repository
from src.utils import VALID_CATEGORIES, VALID_URGENCY, json_response, parse_body, utc_now_iso


def _enrich_shelter(shelter: dict[str, Any], needs: list[dict[str, Any]]) -> dict[str, Any]:
    shelter_needs = [n for n in needs if n["shelterId"] == shelter["shelterId"]]
    open_needs = [n for n in shelter_needs if n.get("status", "open") != "fulfilled"]
    urgency_rank = {"critical": 0, "high": 1, "moderate": 2, "low": 3}
    shelter_needs.sort(key=lambda n: (urgency_rank.get(n.get("urgency", "moderate"), 4), n.get("title", "")))
    highest_urgency = shelter_needs[0]["urgency"] if open_needs else "low"
    if open_needs:
        highest_urgency = min((n.get("urgency", "low") for n in open_needs), key=lambda u: urgency_rank.get(u, 4))
    total_remaining = sum(
        max(0, int(n.get("quantityNeeded", 0)) - int(n.get("quantityFulfilled", 0))) for n in open_needs
    )
    return {
        **shelter,
        "needs": shelter_needs,
        "openNeedsCount": len(open_needs),
        "totalRemainingItems": total_remaining,
        "highestUrgency": highest_urgency,
    }


def list_shelters(event: dict[str, Any]) -> dict[str, Any]:
    repo = get_repository()
    params = event.get("queryStringParameters") or {}
    category_filter = (params.get("category") or "").strip().lower()
    urgency_filter = (params.get("urgency") or "").strip().lower()
    query = (params.get("q") or "").strip().lower()

    shelters = repo.list_shelters()
    needs = repo.list_needs()
    enriched = [_enrich_shelter(s, needs) for s in shelters]

    if category_filter and category_filter != "all":
        enriched = [
            s for s in enriched if any(n["category"] == category_filter and n.get("status") != "fulfilled" for n in s["needs"])
        ]
    if urgency_filter and urgency_filter != "all":
        enriched = [s for s in enriched if s["highestUrgency"] == urgency_filter]
    if query:
        enriched = [
            s
            for s in enriched
            if query in s["name"].lower()
            or query in s.get("neighborhood", "").lower()
            or any(query in n.get("title", "").lower() for n in s["needs"])
        ]

    urgency_order = {"critical": 0, "high": 1, "moderate": 2, "low": 3}
    enriched.sort(key=lambda s: (urgency_order.get(s["highestUrgency"], 4), -s["totalRemainingItems"]))

    return json_response(200, {"shelters": enriched, "count": len(enriched)})


def get_shelter(shelter_id: str) -> dict[str, Any]:
    repo = get_repository()
    shelter = repo.get_shelter(shelter_id)
    if not shelter:
        return json_response(404, {"error": f"Shelter '{shelter_id}' not found."})
    needs = repo.list_needs(shelter_id=shelter_id)
    return json_response(200, _enrich_shelter(shelter, needs))


def create_shelter(event: dict[str, Any]) -> dict[str, Any]:
    try:
        body = parse_body(event)
    except ValueError as exc:
        return json_response(400, {"error": str(exc)})

    name = str(body.get("name", "")).strip()
    neighborhood = str(body.get("neighborhood", "")).strip()
    address = str(body.get("address", "")).strip()
    if not name or not neighborhood or not address:
        return json_response(400, {"error": "name, neighborhood, and address are required."})

    shelter = {
        "shelterId": f"shl-{uuid.uuid4().hex[:8]}",
        "name": name,
        "neighborhood": neighborhood,
        "address": address,
        "city": str(body.get("city", "Metro North")).strip(),
        "capacity": max(1, int(body.get("capacity", 50))),
        "currentOccupancy": max(0, int(body.get("currentOccupancy", 0))),
        "phone": str(body.get("phone", "")).strip(),
        "dropOffHours": str(body.get("dropOffHours", "Daily 9:00 AM – 6:00 PM")).strip(),
        "dropOffInstructions": str(body.get("dropOffInstructions", "Check in at the front desk.")).strip(),
        "populationServed": body.get("populationServed") or ["adults"],
        "verified": True,
        "contactName": str(body.get("contactName", "Coordinator")).strip(),
        "createdAt": utc_now_iso(),
    }
    get_repository().put_shelter(shelter)
    return json_response(201, _enrich_shelter(shelter, []))


def add_shelter_need(shelter_id: str, event: dict[str, Any]) -> dict[str, Any]:
    repo = get_repository()
    if not repo.get_shelter(shelter_id):
        return json_response(404, {"error": f"Shelter '{shelter_id}' not found."})

    try:
        body = parse_body(event)
    except ValueError as exc:
        return json_response(400, {"error": str(exc)})

    title = str(body.get("title", "")).strip()
    category = str(body.get("category", "")).strip().lower()
    urgency = str(body.get("urgency", "high")).strip().lower()
    try:
        quantity_needed = int(body.get("quantityNeeded", 0))
    except (TypeError, ValueError):
        return json_response(400, {"error": "quantityNeeded must be a positive integer."})

    if not title:
        return json_response(400, {"error": "title is required."})
    if category not in VALID_CATEGORIES:
        return json_response(400, {"error": f"category must be one of: {', '.join(VALID_CATEGORIES)}"})
    if urgency not in VALID_URGENCY:
        return json_response(400, {"error": f"urgency must be one of: {', '.join(VALID_URGENCY)}"})
    if quantity_needed < 1:
        return json_response(400, {"error": "quantityNeeded must be at least 1."})

    need = {
        "needId": f"need-{uuid.uuid4().hex[:8]}",
        "shelterId": shelter_id,
        "category": category,
        "title": title,
        "size": str(body.get("size", "Any")).strip() or "Any",
        "urgency": urgency,
        "quantityNeeded": quantity_needed,
        "quantityFulfilled": 0,
        "notes": str(body.get("notes", "")).strip(),
        "status": "open",
        "updatedAt": utc_now_iso(),
    }
    repo.put_need(need)
    return json_response(201, need)
