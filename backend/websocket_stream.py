"""
RailCascade WebSocket event stream.

MOCK - replace with a real-time feed from NTES (National Train Enquiry System)
or a Kafka/Redis pub-sub layer in production. Here we synthesize plausible
live delay/cascade events from the precomputed station risk data so the
frontend Network page has something to animate against.
"""
import asyncio
import json
import os
import random
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from fastapi import WebSocket, WebSocketDisconnect

DEFAULT_DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "dashboard"
DATA_DIR = os.getenv("DATA_DIR", str(DEFAULT_DATA_DIR))

EVENT_TYPES = ["delay_update", "cascade_alert", "station_clear"]


def _load_station_ids() -> List[str]:
    path = os.path.join(DATA_DIR, "station_risk_map.json")
    if not os.path.exists(path):
        return []
    with open(path) as f:
        stations = json.load(f)
    return [s["station_id"] for s in stations] or []


class ConnectionManager:
    """Tracks active WebSocket clients and broadcasts events to all of them."""

    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        stale = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                stale.append(connection)
        for connection in stale:
            self.disconnect(connection)


manager = ConnectionManager()


def generate_mock_event(station_ids: List[str]) -> dict:
    """Builds a single synthetic live event payload. MOCK data."""
    event_type = random.choice(EVENT_TYPES)
    station_id = random.choice(station_ids) if station_ids else "S001"
    train_id = random.randint(10001, 10150)

    payload = {
        "event_type": event_type,
        "station_id": station_id,
        "train_id": train_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    if event_type == "delay_update":
        payload["delay_minutes"] = random.randint(5, 90)
    elif event_type == "cascade_alert":
        payload["trigger_delay_minutes"] = random.randint(31, 180)
        payload["affected_train_count"] = random.randint(2, 6)
        payload["severity"] = "high" if payload["trigger_delay_minutes"] > 90 else "medium"
    else:  # station_clear
        payload["delay_minutes"] = 0

    return payload


async def event_broadcaster(interval_seconds: float = 3.0):
    """Background task: periodically pushes a synthetic event to all clients."""
    station_ids = _load_station_ids()
    while True:
        await asyncio.sleep(interval_seconds)
        if manager.active_connections:
            event = generate_mock_event(station_ids)
            await manager.broadcast(event)


async def handle_websocket_connection(websocket: WebSocket):
    """Accepts a client connection and keeps it alive until it disconnects."""
    await manager.connect(websocket)
    try:
        while True:
            # Clients don't need to send anything; this just detects disconnects.
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
