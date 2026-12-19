"""Unified AWS Lambda entry point for API Gateway HTTP API (v2)."""

from __future__ import annotations

import os
import re
from typing import Any

from src.handlers import donations, matching, shelters
from src.services.bedrock_service import BEDROCK_MODEL_ID
from src.services.db import get_repository, is_local_store
from src.utils import json_response, utc_now_iso


def _extract_method_and_path(event: dict[str, Any]) -> tuple[str, str]:
    http_ctx = (event.get("requestContext") or {}).get("http") or {}
    method = (http_ctx.get("method") or event.get("httpMethod") or "GET").upper()
    path = http_ctx.get("path") or event.get("rawPath") or event.get("path") or "/"
    path = path.rstrip("/") or "/"
    return method, path


def handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    method, path = _extract_method_and_path(event)

    if method == "OPTIONS":
        return json_response(204, {})

    try:
        # Health & stack metadata
        if method == "GET" and path == "/health":
            repo = get_repository()
            all_needs = repo.list_needs()
            all_donations = repo.list_donations()
            return json_response(
                200,
                {
                    "status": "ok",
                    "service": "WarmthBridge API",
                    "timestamp": utc_now_iso(),
                    "runtime": "local-lambda-emulator" if is_local_store() else "aws-lambda",
                    "database": "local-json-store" if is_local_store() else "aws-dynamodb",
                    "aiEngine": "local-semantic-fallback" if is_local_store() else "amazon-bedrock",
                    "bedrockModelId": BEDROCK_MODEL_ID,
                    "stats": {
                        "shelters": len(repo.list_shelters()),
                        "openNeeds": sum(1 for n in all_needs if n.get("status") != "fulfilled"),
                        "criticalNeeds": sum(
                            1 for n in all_needs if n.get("status") != "fulfilled" and n.get("urgency") == "critical"
                        ),
                        "totalDonations": len(all_donations),
                        "itemsPledged": sum(
                            int(d.get("quantity", 0)) for d in all_donations if d.get("status") != "cancelled"
                        ),
                    },
                },
            )

        # Shelters
        if method == "GET" and path == "/shelters":
            return shelters.list_shelters(event)
        if method == "POST" and path == "/shelters":
            return shelters.create_shelter(event)

        m_shelter_needs = re.fullmatch(r"/shelters/([^/]+)/needs", path)
        if m_shelter_needs and method == "POST":
            return shelters.add_shelter_need(m_shelter_needs.group(1), event)

        m_shelter = re.fullmatch(r"/shelters/([^/]+)", path)
        if m_shelter and method == "GET":
            return shelters.get_shelter(m_shelter.group(1))

        # Donations
        if method == "GET" and path == "/donations":
            return donations.list_donations(event)
        if method == "POST" and path == "/donations":
            return donations.create_donation(event)

        m_donation_status = re.fullmatch(r"/donations/([^/]+)/status", path)
        if m_donation_status and method == "PATCH":
            return donations.update_donation_status(m_donation_status.group(1), event)

        # AI Matching & Bedrock helpers
        if method == "POST" and path == "/match":
            return matching.match_donation(event)
        if method == "POST" and path == "/ai/parse-item":
            return matching.parse_item(event)
        if method == "POST" and path == "/ai/shelter-summary":
            return matching.shelter_summary(event)

        return json_response(404, {"error": f"Route not found: {method} {path}"})
    except Exception as exc:
        return json_response(500, {"error": "Internal server error", "detail": str(exc)})
