"""AI matching and Amazon Bedrock-backed intake endpoints."""

from __future__ import annotations

from typing import Any

from src.services.bedrock_service import (
    match_donation_to_shelters,
    parse_item_description,
    summarize_shelter_needs,
)
from src.services.db import get_repository
from src.utils import json_response, parse_body


def match_donation(event: dict[str, Any]) -> dict[str, Any]:
    try:
        body = parse_body(event)
    except ValueError as exc:
        return json_response(400, {"error": str(exc)})

    if not body.get("category") and not body.get("description"):
        return json_response(400, {"error": "Provide at least a category or item description."})

    repo = get_repository()
    shelters = repo.list_shelters()
    needs = repo.list_needs()
    result = match_donation_to_shelters(body, shelters, needs)
    return json_response(200, result)


def parse_item(event: dict[str, Any]) -> dict[str, Any]:
    try:
        body = parse_body(event)
    except ValueError as exc:
        return json_response(400, {"error": str(exc)})

    description = str(body.get("description", "")).strip()
    if len(description) < 4:
        return json_response(400, {"error": "Please provide a short description of the winter item(s)."})

    parsed = parse_item_description(description)
    return json_response(200, parsed)


def shelter_summary(event: dict[str, Any]) -> dict[str, Any]:
    try:
        body = parse_body(event)
    except ValueError as exc:
        return json_response(400, {"error": str(exc)})

    shelter_id = str(body.get("shelterId", "")).strip()
    if not shelter_id:
        return json_response(400, {"error": "shelterId is required."})

    repo = get_repository()
    shelter = repo.get_shelter(shelter_id)
    if not shelter:
        return json_response(404, {"error": f"Shelter '{shelter_id}' not found."})

    needs = repo.list_needs(shelter_id=shelter_id)
    summary = summarize_shelter_needs(shelter, needs)
    return json_response(200, summary)
