"""Unit tests for WarmthBridge Lambda handlers and local DynamoDB store."""

from __future__ import annotations

import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def _make_event(method: str, path: str, body: dict | None = None, query: dict | None = None) -> dict:
    return {
        "requestContext": {"http": {"method": method, "path": path}},
        "rawPath": path,
        "queryStringParameters": query or {},
        "body": json.dumps(body) if body is not None else "",
    }


class WarmthBridgeHandlerTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmpdir = tempfile.TemporaryDirectory()
        os.environ["USE_LOCAL_STORE"] = "true"
        os.environ["LOCAL_STORE_PATH"] = str(Path(self._tmpdir.name) / "test_data.json")
        # Reset cached repository singleton for isolation
        from src.services import db

        db._LOCAL_DATA_PATH = Path(os.environ["LOCAL_STORE_PATH"])
        db._repo_instance = None

        from lambda_handler import handler

        self.handler = handler

    def tearDown(self) -> None:
        self._tmpdir.cleanup()

    def test_health_endpoint(self) -> None:
        res = self.handler(_make_event("GET", "/health"))
        self.assertEqual(res["statusCode"], 200)
        data = json.loads(res["body"])
        self.assertEqual(data["status"], "ok")
        self.assertGreaterEqual(data["stats"]["shelters"], 5)

    def test_list_shelters_with_filter(self) -> None:
        res = self.handler(_make_event("GET", "/shelters", query={"category": "blankets"}))
        self.assertEqual(res["statusCode"], 200)
        data = json.loads(res["body"])
        self.assertTrue(len(data["shelters"]) >= 1)
        for shelter in data["shelters"]:
            self.assertTrue(any(n["category"] == "blankets" for n in shelter["needs"]))

    def test_ai_parse_item(self) -> None:
        res = self.handler(
            _make_event(
                "POST",
                "/ai/parse-item",
                {"description": "3 like new heavy waterproof wool blankets for winter"},
            )
        )
        self.assertEqual(res["statusCode"], 200)
        data = json.loads(res["body"])
        self.assertEqual(data["category"], "blankets")
        self.assertEqual(data["quantity"], 3)
        self.assertEqual(data["condition"], "like_new")

    def test_match_donation_and_create_pledge(self) -> None:
        match_res = self.handler(
            _make_event(
                "POST",
                "/match",
                {
                    "category": "blankets",
                    "description": "Heavy wool blankets freshly washed",
                    "size": "Twin",
                    "condition": "like_new",
                    "quantity": 5,
                    "donorNeighborhood": "Downtown",
                },
            )
        )
        self.assertEqual(match_res["statusCode"], 200)
        matches = json.loads(match_res["body"])["matches"]
        self.assertTrue(len(matches) >= 1)
        top = matches[0]
        self.assertEqual(top["shelterId"], "shl-harbor-house")
        self.assertGreaterEqual(top["matchScore"], 80)

        before_qty = top["quantityFulfilled"]
        pledge_res = self.handler(
            _make_event(
                "POST",
                "/donations",
                {
                    "donorName": "Jordan Lee",
                    "donorEmail": "jordan@example.com",
                    "donorNeighborhood": "Downtown",
                    "category": "blankets",
                    "description": "5 heavy wool blankets",
                    "size": "Twin",
                    "condition": "like_new",
                    "quantity": 5,
                    "matchedShelterId": top["shelterId"],
                    "matchedNeedId": top["needId"],
                    "matchScore": top["matchScore"],
                    "aiRationale": top["rationale"],
                    "dropOffWindow": "Tomorrow 10:00 AM",
                },
            )
        )
        self.assertEqual(pledge_res["statusCode"], 201)
        payload = json.loads(pledge_res["body"])
        self.assertEqual(payload["donation"]["status"], "scheduled")
        self.assertEqual(payload["updatedNeed"]["quantityFulfilled"], before_qty + 5)

        donation_id = payload["donation"]["donationId"]
        status_res = self.handler(
            _make_event(
                "PATCH",
                f"/donations/{donation_id}/status",
                {"status": "delivered"},
            )
        )
        self.assertEqual(status_res["statusCode"], 200)
        self.assertEqual(json.loads(status_res["body"])["donation"]["status"], "delivered")

    def test_add_shelter_need_and_summary(self) -> None:
        add_res = self.handler(
            _make_event(
                "POST",
                "/shelters/shl-harbor-house/needs",
                {
                    "category": "boots",
                    "title": "Adult winter snow boots",
                    "size": "Men 9-12",
                    "urgency": "high",
                    "quantityNeeded": 12,
                    "notes": "Waterproof preferred",
                },
            )
        )
        self.assertEqual(add_res["statusCode"], 201)
        need = json.loads(add_res["body"])
        self.assertEqual(need["quantityFulfilled"], 0)

        sum_res = self.handler(
            _make_event("POST", "/ai/shelter-summary", {"shelterId": "shl-harbor-house"})
        )
        self.assertEqual(sum_res["statusCode"], 200)
        summary = json.loads(sum_res["body"])
        self.assertIn("Harbor House", summary["summary"])


if __name__ == "__main__":
    unittest.main()
