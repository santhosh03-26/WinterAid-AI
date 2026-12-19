"""Amazon Bedrock AI service for donation parsing, shelter matching, and urgency summaries.

Uses the AWS Bedrock Runtime Converse API when credentials & Bedrock access are configured,
and falls back cleanly to a deterministic semantic scoring engine during local development.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any

from src.utils import CATEGORY_LABELS, VALID_CATEGORIES

BEDROCK_MODEL_ID = os.environ.get("BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0")
BEDROCK_REGION = os.environ.get("BEDROCK_REGION", os.environ.get("AWS_REGION", "us-east-1"))

_CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "jackets": ["jacket", "coat", "parka", "puffer", "windbreaker", "outerwear", "anorak"],
    "blankets": ["blanket", "quilt", "throw", "comforter", "fleece", "duvet", "afghan", "wool"],
    "gloves": ["glove", "mitten", "mitts", "hand warmer"],
    "boots": ["boot", "snow boot", "shoe", "footwear", "galoshes"],
    "thermal_wear": ["thermal", "base layer", "long john", "legging", "fleece top", "sweater", "hoodie"],
    "sleeping_bags": ["sleeping bag", "bivy", "mummy bag", "sub-zero", "camp bag"],
    "hats_scarves": ["hat", "beanie", "scarf", "gaiter", "balaclava", "earmuff", "toque"],
    "socks": ["sock", "merino", "wool sock", "hose"],
}

_URGENCY_SCORE = {"critical": 34, "high": 25, "moderate": 16, "low": 8}

_NEIGHBORHOOD_PROXIMITY: dict[str, set[str]] = {
    "downtown": {"downtown", "midtown", "west end"},
    "eastside": {"eastside", "downtown", "northside"},
    "midtown": {"midtown", "downtown", "west end"},
    "west end": {"west end", "midtown", "downtown"},
    "northside": {"northside", "eastside", "downtown"},
}


def _extract_json_block(text: str) -> Any:
    """Safely extract JSON object/array from an LLM response string."""
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return json.loads(cleaned)


def _invoke_bedrock_json(system_prompt: str, user_prompt: str, max_tokens: int = 700) -> Any | None:
    """Call Amazon Bedrock Runtime Converse API and return parsed JSON, or None if unavailable."""
    if os.environ.get("USE_LOCAL_STORE", "false").lower() in ("1", "true", "yes"):
        if os.environ.get("ENABLE_BEDROCK_IN_LOCAL", "false").lower() not in ("1", "true", "yes"):
            return None

    try:
        import boto3

        client = boto3.client("bedrock-runtime", region_name=BEDROCK_REGION)
        response = client.converse(
            modelId=BEDROCK_MODEL_ID,
            system=[{"text": system_prompt}],
            messages=[{"role": "user", "content": [{"text": user_prompt}]}],
            inferenceConfig={"temperature": 0.2, "maxTokens": max_tokens},
        )
        blocks = response.get("output", {}).get("message", {}).get("content", [])
        text = "".join(block.get("text", "") for block in blocks)
        return _extract_json_block(text)
    except Exception:
        # Fail gracefully to deterministic matching when Bedrock model access or creds are absent.
        return None


def parse_item_description(description: str) -> dict[str, Any]:
    """Extract structured donation metadata from a donor's free-text note."""
    system_prompt = (
        "You are an AI intake assistant for WarmthBridge, a winter clothing donation platform. "
        "Parse the donor description into strict JSON with keys: category (one of: "
        + ", ".join(VALID_CATEGORIES)
        + "), quantity (integer >= 1), size (string), condition (new|like_new|gently_used), "
        "warmthTags (array of 2-4 short strings), summary (1 concise sentence). Return JSON only."
    )
    bedrock_result = _invoke_bedrock_json(system_prompt, f"Donor note: {description}")
    if isinstance(bedrock_result, dict) and bedrock_result.get("category") in VALID_CATEGORIES:
        bedrock_result["engine"] = "amazon-bedrock"
        bedrock_result["modelId"] = BEDROCK_MODEL_ID
        return bedrock_result

    lowered = description.lower()
    detected_category = "jackets"
    best_hits = 0
    for cat, keywords in _CATEGORY_KEYWORDS.items():
        hits = sum(1 for kw in keywords if kw in lowered)
        if hits > best_hits:
            best_hits = hits
            detected_category = cat

    qty_match = re.search(r"\b(\d{1,3})\b", lowered)
    quantity = int(qty_match.group(1)) if qty_match else 1
    quantity = max(1, min(quantity, 200))

    if any(w in lowered for w in ("like new", "like-new", "barely", "once", "excellent", "clean")):
        condition = "like_new"
    elif any(w in lowered for w in ("brand-new", "brand new", "new", "unworn", "tags on", "sealed")):
        condition = "new"
    else:
        condition = "gently_used"

    size = "Any"
    if any(w in lowered for w in ("kid", "child", "toddler", "youth", "boy", "girl")):
        size = "Kids / Youth"
    elif re.search(r"\b(xxl|2xl)\b", lowered):
        size = "XXL"
    elif re.search(r"\b(xl)\b", lowered):
        size = "XL"
    elif re.search(r"\b(large|\bl\b)\b", lowered):
        size = "L"
    elif re.search(r"\b(medium|\bm\b)\b", lowered):
        size = "M"
    elif re.search(r"\b(small|\bs\b)\b", lowered):
        size = "S"
    elif "twin" in lowered:
        size = "Twin"

    tags = []
    for word, tag in (
        ("waterproof", "Waterproof"),
        ("wool", "Wool"),
        ("merino", "Merino"),
        ("fleece", "Fleece"),
        ("down", "Down Insulated"),
        ("heavy", "Heavy-Duty"),
        ("thermal", "Thermal"),
        ("hood", "Hooded"),
        ("sub-zero", "Sub-Zero Rated"),
    ):
        if word in lowered and tag not in tags:
            tags.append(tag)
    if not tags:
        tags = ["Winter Essential", CATEGORY_LABELS.get(detected_category, "Gear")]

    return {
        "category": detected_category,
        "quantity": quantity,
        "size": size,
        "condition": condition,
        "warmthTags": tags[:4],
        "summary": f"Detected {quantity}x {CATEGORY_LABELS.get(detected_category, detected_category).lower()} ({condition.replace('_', ' ')}).",
        "engine": "local-semantic-fallback",
        "modelId": BEDROCK_MODEL_ID,
    }


def match_donation_to_shelters(
    donation_input: dict[str, Any],
    shelters: list[dict[str, Any]],
    needs: list[dict[str, Any]],
) -> dict[str, Any]:
    """Rank open shelter needs against a proposed donation using Bedrock or semantic fallback."""
    category = donation_input.get("category", "jackets")
    description = str(donation_input.get("description", ""))
    size = str(donation_input.get("size", "Any"))
    condition = str(donation_input.get("condition", "gently_used"))
    quantity = max(1, int(donation_input.get("quantity", 1)))
    neighborhood = str(donation_input.get("donorNeighborhood", "")).strip().lower()

    shelter_map = {s["shelterId"]: s for s in shelters}
    open_needs = [n for n in needs if n.get("status", "open") != "fulfilled"]

    # Attempt live Amazon Bedrock ranking first
    compact_candidates = [
        {
            "needId": n["needId"],
            "shelterId": n["shelterId"],
            "shelterName": shelter_map.get(n["shelterId"], {}).get("name", ""),
            "neighborhood": shelter_map.get(n["shelterId"], {}).get("neighborhood", ""),
            "category": n["category"],
            "title": n["title"],
            "size": n.get("size", "Any"),
            "urgency": n.get("urgency", "moderate"),
            "remainingQty": max(0, int(n.get("quantityNeeded", 0)) - int(n.get("quantityFulfilled", 0))),
            "notes": n.get("notes", ""),
        }
        for n in open_needs
    ]

    system_prompt = (
        "You are the Amazon Bedrock matching engine for WarmthBridge. "
        "Given a winter item donation and a list of open shelter needs, return a JSON object: "
        '{"matches": [{"needId": "...", "matchScore": 0-100, "rationale": "concise 1-2 sentence explanation", '
        '"highlights": ["short tag", "short tag"]}]} containing the top 3 best matches ordered by score.'
    )
    user_prompt = json.dumps(
        {
            "donation": {
                "category": category,
                "description": description,
                "size": size,
                "condition": condition,
                "quantity": quantity,
                "donorNeighborhood": donation_input.get("donorNeighborhood", ""),
            },
            "candidateNeeds": compact_candidates,
        }
    )

    bedrock_data = _invoke_bedrock_json(system_prompt, user_prompt, max_tokens=850)
    if isinstance(bedrock_data, dict) and isinstance(bedrock_data.get("matches"), list) and bedrock_data["matches"]:
        need_map = {n["needId"]: n for n in open_needs}
        enriched = []
        for entry in bedrock_data["matches"][:4]:
            need = need_map.get(entry.get("needId"))
            if not need:
                continue
            shelter = shelter_map.get(need["shelterId"], {})
            remaining = max(0, int(need.get("quantityNeeded", 0)) - int(need.get("quantityFulfilled", 0)))
            enriched.append(
                {
                    "needId": need["needId"],
                    "shelterId": need["shelterId"],
                    "shelterName": shelter.get("name", "Unknown Shelter"),
                    "neighborhood": shelter.get("neighborhood", ""),
                    "address": shelter.get("address", ""),
                    "dropOffHours": shelter.get("dropOffHours", ""),
                    "dropOffInstructions": shelter.get("dropOffInstructions", ""),
                    "needTitle": need["title"],
                    "category": need["category"],
                    "urgency": need["urgency"],
                    "quantityNeeded": need["quantityNeeded"],
                    "quantityFulfilled": need["quantityFulfilled"],
                    "remainingQty": remaining,
                    "matchScore": max(1, min(100, int(entry.get("matchScore", 85)))),
                    "rationale": str(entry.get("rationale", "")),
                    "highlights": entry.get("highlights", []),
                }
            )
        if enriched:
            return {
                "engine": "amazon-bedrock",
                "modelId": BEDROCK_MODEL_ID,
                "matches": enriched,
            }

    # Deterministic semantic scoring fallback
    desc_tokens = set(re.findall(r"[a-z]{3,}", (description + " " + size).lower()))
    scored: list[dict[str, Any]] = []
    for need in open_needs:
        shelter = shelter_map.get(need["shelterId"])
        if not shelter:
            continue
        remaining = max(0, int(need.get("quantityNeeded", 0)) - int(need.get("quantityFulfilled", 0)))
        if remaining <= 0:
            continue

        score = 0
        highlights: list[str] = []
        reasons: list[str] = []

        # 1. Category alignment (0–40)
        if need["category"] == category:
            score += 40
            highlights.append("Exact category")
            reasons.append(f"Directly fulfills their open {CATEGORY_LABELS.get(category, category).lower()} request")
        elif (
            (category == "blankets" and need["category"] == "sleeping_bags")
            or (category == "sleeping_bags" and need["category"] == "blankets")
            or (category == "gloves" and need["category"] == "hats_scarves")
            or (category == "hats_scarves" and need["category"] == "gloves")
        ):
            score += 18
            highlights.append("Related warmth need")
            reasons.append("Closely complements an adjacent cold-weather essential")

        # 2. Urgency bonus (8–34)
        urgency = need.get("urgency", "moderate")
        score += _URGENCY_SCORE.get(urgency, 12)
        if urgency == "critical":
            highlights.append("Critical urgency")
        elif urgency == "high":
            highlights.append("High priority")

        # 3. Neighborhood proximity (0–14)
        shelter_nb = shelter.get("neighborhood", "").strip().lower()
        if neighborhood and shelter_nb == neighborhood:
            score += 14
            highlights.append("Same neighborhood")
            reasons.append(f"located right in {shelter.get('neighborhood')}")
        elif neighborhood and shelter_nb in _NEIGHBORHOOD_PROXIMITY.get(neighborhood, set()):
            score += 9
            highlights.append("Nearby drop-off")
            reasons.append(f"nearby in {shelter.get('neighborhood')}")
        else:
            score += 4

        # 4. Size / keyword fit (0–12)
        need_tokens = set(re.findall(r"[a-z]{3,}", (need.get("title", "") + " " + need.get("notes", "") + " " + need.get("size", "")).lower()))
        overlap = desc_tokens & need_tokens
        if overlap:
            score += min(10, len(overlap) * 3)
        kid_donor = any(t in desc_tokens for t in ("kid", "kids", "child", "children", "youth", "toddler"))
        kid_need = any(t in need_tokens for t in ("kid", "kids", "child", "children", "youth", "school"))
        if kid_donor and kid_need:
            score += 8
            highlights.append("Youth size fit")
        if condition == "new" and "new" in need.get("notes", "").lower():
            score += 6
            highlights.append("New condition preferred")

        # 5. Deficit coverage note
        coverage = min(quantity, remaining)
        if coverage >= remaining:
            reasons.append(f"closing out their remaining deficit of {remaining}")
        else:
            reasons.append(f"covering {coverage} of their {remaining} still needed")

        final_score = max(25, min(99, score))
        rationale = ", ".join(reasons)
        rationale = rationale[0].upper() + rationale[1:] + "."

        scored.append(
            {
                "needId": need["needId"],
                "shelterId": need["shelterId"],
                "shelterName": shelter["name"],
                "neighborhood": shelter["neighborhood"],
                "address": shelter["address"],
                "dropOffHours": shelter["dropOffHours"],
                "dropOffInstructions": shelter["dropOffInstructions"],
                "needTitle": need["title"],
                "category": need["category"],
                "urgency": urgency,
                "quantityNeeded": need["quantityNeeded"],
                "quantityFulfilled": need["quantityFulfilled"],
                "remainingQty": remaining,
                "matchScore": final_score,
                "rationale": rationale,
                "highlights": highlights[:3],
            }
        )

    scored.sort(key=lambda item: (item["matchScore"], item["remainingQty"]), reverse=True)
    return {
        "engine": "local-semantic-fallback",
        "modelId": BEDROCK_MODEL_ID,
        "matches": scored[:3],
    }


def summarize_shelter_needs(shelter: dict[str, Any], needs: list[dict[str, Any]]) -> dict[str, Any]:
    """Generate a concise donor-ready urgency briefing for a shelter."""
    open_needs = [n for n in needs if n.get("status", "open") != "fulfilled"]
    total_remaining = sum(
        max(0, int(n.get("quantityNeeded", 0)) - int(n.get("quantityFulfilled", 0))) for n in open_needs
    )
    critical_count = sum(1 for n in open_needs if n.get("urgency") == "critical")
    occupancy_pct = (
        round((int(shelter.get("currentOccupancy", 0)) / max(1, int(shelter.get("capacity", 1)))) * 100)
    )

    system_prompt = (
        "Write a warm, factual 2-sentence donor appeal summary for a winter shelter based on its occupancy "
        "and open needs. Return strict JSON: {\"summary\": \"...\", \"priorityAction\": \"...\"}."
    )
    bedrock_res = _invoke_bedrock_json(
        system_prompt,
        json.dumps({"shelter": shelter, "openNeeds": open_needs}),
        max_tokens=260,
    )
    if isinstance(bedrock_res, dict) and bedrock_res.get("summary"):
        return {
            "shelterId": shelter["shelterId"],
            "summary": bedrock_res["summary"],
            "priorityAction": bedrock_res.get("priorityAction", ""),
            "occupancyPercent": occupancy_pct,
            "totalRemainingItems": total_remaining,
            "engine": "amazon-bedrock",
        }

    top_need = max(
        open_needs,
        key=lambda n: (
            _URGENCY_SCORE.get(n.get("urgency", "moderate"), 10),
            int(n.get("quantityNeeded", 0)) - int(n.get("quantityFulfilled", 0)),
        ),
        default=None,
    )
    if top_need:
        rem = max(0, int(top_need["quantityNeeded"]) - int(top_need["quantityFulfilled"]))
        summary = (
            f"{shelter['name']} is currently at {occupancy_pct}% capacity with {total_remaining} winter items "
            f"still needed across {len(open_needs)} open requests ({critical_count} critical)."
        )
        priority = f"Most urgent: {rem}x {top_need['title'].lower()}."
    else:
        summary = f"{shelter['name']} is currently at {occupancy_pct}% capacity and all posted winter requests are fulfilled."
        priority = "Check back soon as overnight temperatures shift."

    return {
        "shelterId": shelter["shelterId"],
        "summary": summary,
        "priorityAction": priority,
        "occupancyPercent": occupancy_pct,
        "totalRemainingItems": total_remaining,
        "engine": "local-semantic-fallback",
    }
