"""Data access layer supporting AWS DynamoDB (production) and local JSON store (dev)."""

from __future__ import annotations

import copy
import json
import os
import threading
from pathlib import Path
from typing import Any

from src.services.seed_data import SEED_DONATIONS, SEED_NEEDS, SEED_SHELTERS
from src.utils import utc_now_iso

_USE_LOCAL = os.environ.get("USE_LOCAL_STORE", "false").lower() in ("1", "true", "yes")
_LOCAL_DATA_PATH = Path(
    os.environ.get(
        "LOCAL_STORE_PATH",
        str(Path(__file__).resolve().parents[2] / "local_data.json"),
    )
)

_LOCK = threading.Lock()


class LocalStore:
    """Thread-safe JSON persistence mimicking DynamoDB tables for local development."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self._ensure_initialized()

    def _ensure_initialized(self) -> None:
        if not self.path.exists():
            data = {
                "shelters": copy.deepcopy(SEED_SHELTERS),
                "needs": copy.deepcopy(SEED_NEEDS),
                "donations": copy.deepcopy(SEED_DONATIONS),
            }
            self._write(data)

    def _read(self) -> dict[str, list[dict[str, Any]]]:
        self._ensure_initialized()
        with self.path.open("r", encoding="utf-8") as handle:
            return json.load(handle)

    def _write(self, data: dict[str, list[dict[str, Any]]]) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.path.open("w", encoding="utf-8") as handle:
            json.dump(data, handle, indent=2)

    def reset(self) -> None:
        with _LOCK:
            data = {
                "shelters": copy.deepcopy(SEED_SHELTERS),
                "needs": copy.deepcopy(SEED_NEEDS),
                "donations": copy.deepcopy(SEED_DONATIONS),
            }
            self._write(data)

    def list_shelters(self) -> list[dict[str, Any]]:
        with _LOCK:
            return self._read()["shelters"]

    def get_shelter(self, shelter_id: str) -> dict[str, Any] | None:
        with _LOCK:
            for item in self._read()["shelters"]:
                if item["shelterId"] == shelter_id:
                    return item
            return None

    def put_shelter(self, shelter: dict[str, Any]) -> dict[str, Any]:
        with _LOCK:
            data = self._read()
            data["shelters"] = [s for s in data["shelters"] if s["shelterId"] != shelter["shelterId"]]
            data["shelters"].append(shelter)
            self._write(data)
            return shelter

    def list_needs(self, shelter_id: str | None = None) -> list[dict[str, Any]]:
        with _LOCK:
            needs = self._read()["needs"]
            if shelter_id:
                return [n for n in needs if n["shelterId"] == shelter_id]
            return needs

    def get_need(self, need_id: str) -> dict[str, Any] | None:
        with _LOCK:
            for item in self._read()["needs"]:
                if item["needId"] == need_id:
                    return item
            return None

    def put_need(self, need: dict[str, Any]) -> dict[str, Any]:
        with _LOCK:
            data = self._read()
            data["needs"] = [n for n in data["needs"] if n["needId"] != need["needId"]]
            data["needs"].insert(0, need)
            self._write(data)
            return need

    def increment_need_fulfilled(self, need_id: str, delta: int) -> dict[str, Any] | None:
        with _LOCK:
            data = self._read()
            for need in data["needs"]:
                if need["needId"] == need_id:
                    new_qty = max(0, int(need.get("quantityFulfilled", 0)) + delta)
                    need["quantityFulfilled"] = new_qty
                    need["status"] = "fulfilled" if new_qty >= int(need.get("quantityNeeded", 0)) else "open"
                    need["updatedAt"] = utc_now_iso()
                    self._write(data)
                    return need
            return None

    def list_donations(self) -> list[dict[str, Any]]:
        with _LOCK:
            return sorted(self._read()["donations"], key=lambda d: d.get("createdAt", ""), reverse=True)

    def get_donation(self, donation_id: str) -> dict[str, Any] | None:
        with _LOCK:
            for item in self._read()["donations"]:
                if item["donationId"] == donation_id:
                    return item
            return None

    def put_donation(self, donation: dict[str, Any]) -> dict[str, Any]:
        with _LOCK:
            data = self._read()
            data["donations"] = [d for d in data["donations"] if d["donationId"] != donation["donationId"]]
            data["donations"].insert(0, donation)
            self._write(data)
            return donation

    def update_donation_status(
        self, donation_id: str, status: str, drop_off_window: str | None = None
    ) -> dict[str, Any] | None:
        with _LOCK:
            data = self._read()
            for donation in data["donations"]:
                if donation["donationId"] == donation_id:
                    donation["status"] = status
                    if drop_off_window is not None:
                        donation["dropOffWindow"] = drop_off_window
                    donation["updatedAt"] = utc_now_iso()
                    self._write(data)
                    return donation
            return None


class DynamoDBRepository:
    """AWS DynamoDB repository using boto3 resource APIs."""

    def __init__(self) -> None:
        import boto3  # Imported lazily so local dev works without boto3 installed

        region = os.environ.get("AWS_REGION", os.environ.get("AWS_DEFAULT_REGION", "us-east-1"))
        self._dynamodb = boto3.resource("dynamodb", region_name=region)
        self._shelters = self._dynamodb.Table(os.environ.get("SHELTERS_TABLE", "WarmthBridgeShelters"))
        self._needs = self._dynamodb.Table(os.environ.get("NEEDS_TABLE", "WarmthBridgeNeeds"))
        self._donations = self._dynamodb.Table(os.environ.get("DONATIONS_TABLE", "WarmthBridgeDonations"))

    def list_shelters(self) -> list[dict[str, Any]]:
        resp = self._shelters.scan()
        return resp.get("Items", [])

    def get_shelter(self, shelter_id: str) -> dict[str, Any] | None:
        resp = self._shelters.get_item(Key={"shelterId": shelter_id})
        return resp.get("Item")

    def put_shelter(self, shelter: dict[str, Any]) -> dict[str, Any]:
        self._shelters.put_item(Item=shelter)
        return shelter

    def list_needs(self, shelter_id: str | None = None) -> list[dict[str, Any]]:
        if shelter_id:
            from boto3.dynamodb.conditions import Key

            resp = self._needs.query(
                IndexName="shelterId-index",
                KeyConditionExpression=Key("shelterId").eq(shelter_id),
            )
            return resp.get("Items", [])
        resp = self._needs.scan()
        return resp.get("Items", [])

    def get_need(self, need_id: str) -> dict[str, Any] | None:
        resp = self._needs.get_item(Key={"needId": need_id})
        return resp.get("Item")

    def put_need(self, need: dict[str, Any]) -> dict[str, Any]:
        self._needs.put_item(Item=need)
        return need

    def increment_need_fulfilled(self, need_id: str, delta: int) -> dict[str, Any] | None:
        resp = self._needs.update_item(
            Key={"needId": need_id},
            UpdateExpression="ADD quantityFulfilled :delta SET updatedAt = :now",
            ExpressionAttributeValues={":delta": delta, ":now": utc_now_iso()},
            ReturnValues="ALL_NEW",
        )
        attrs = resp.get("Attributes")
        if attrs and int(attrs.get("quantityFulfilled", 0)) >= int(attrs.get("quantityNeeded", 0)):
            attrs["status"] = "fulfilled"
            self._needs.update_item(
                Key={"needId": need_id},
                UpdateExpression="SET #s = :status",
                ExpressionAttributeNames={"#s": "status"},
                ExpressionAttributeValues={":status": "fulfilled"},
            )
        return attrs

    def list_donations(self) -> list[dict[str, Any]]:
        resp = self._donations.scan()
        items = resp.get("Items", [])
        return sorted(items, key=lambda d: d.get("createdAt", ""), reverse=True)

    def get_donation(self, donation_id: str) -> dict[str, Any] | None:
        resp = self._donations.get_item(Key={"donationId": donation_id})
        return resp.get("Item")

    def put_donation(self, donation: dict[str, Any]) -> dict[str, Any]:
        self._donations.put_item(Item=donation)
        return donation

    def update_donation_status(
        self, donation_id: str, status: str, drop_off_window: str | None = None
    ) -> dict[str, Any] | None:
        expr = "SET #s = :status, updatedAt = :now"
        names = {"#s": "status"}
        values: dict[str, Any] = {":status": status, ":now": utc_now_iso()}
        if drop_off_window is not None:
            expr += ", dropOffWindow = :window"
            values[":window"] = drop_off_window
        resp = self._donations.update_item(
            Key={"donationId": donation_id},
            UpdateExpression=expr,
            ExpressionAttributeNames=names,
            ExpressionAttributeValues=values,
            ReturnValues="ALL_NEW",
        )
        return resp.get("Attributes")


_repo_instance: LocalStore | DynamoDBRepository | None = None


def get_repository() -> LocalStore | DynamoDBRepository:
    global _repo_instance
    if _repo_instance is None:
        use_local = os.environ.get("USE_LOCAL_STORE", "false").lower() in ("1", "true", "yes")
        _repo_instance = LocalStore(_LOCAL_DATA_PATH) if use_local else DynamoDBRepository()
    return _repo_instance


def is_local_store() -> bool:
    return os.environ.get("USE_LOCAL_STORE", "false").lower() in ("1", "true", "yes")
