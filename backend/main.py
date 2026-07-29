"""
RailCascade FastAPI Backend
Serves precomputed JSON files as REST API endpoints.
All heavy computation (data generation, graph analysis, ML training) is
done offline via scripts/ and analysis/ - the API stays fast and stateless.
"""
import asyncio
import json
import os
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from websocket_stream import event_broadcaster, handle_websocket_connection

app = FastAPI(
    title="RailCascade API",
    description="Indian Railways Delay Cascade Analyzer",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEFAULT_DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "dashboard"
DATA_DIR = os.getenv("DATA_DIR", str(DEFAULT_DATA_DIR))


def load_json(filename: str):
    path = os.path.join(DATA_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(
            status_code=503,
            detail=f"Data not ready: {filename}. Run precompute_dashboard_data.py first."
        )
    with open(path) as f:
        return json.load(f)


# LRU cache on data loaders. Production: replace with Redis, TTL=300s
@lru_cache(maxsize=32)
def cached_load(filename: str):
    return load_json(filename)


@app.get("/")
def root():
    return {"service": "RailCascade API", "status": "ok", "docs": "/docs"}


@app.on_event("startup")
async def start_event_broadcaster():
    asyncio.create_task(event_broadcaster())


@app.websocket("/ws/events")
async def websocket_events(websocket: WebSocket):
    """Live stream of synthetic delay/cascade events for the Network page."""
    await handle_websocket_connection(websocket)


@app.get("/api/overview")
def get_overview():
    """Headline KPIs for the Overview dashboard page."""
    return cached_load("overview_stats.json")


@app.get("/api/heatmap")
def get_heatmap():
    """Average delay by day-of-week x hour-of-day, for the delay heatmap chart."""
    return cached_load("hourly_delay_heatmap.json")


@app.get("/api/trends")
def get_trends():
    """90-day delay trend series with 7-day rolling average."""
    data = cached_load("delay_trends_90days.json")
    return {"data": data, "total": len(data)}


@app.get("/api/graph")
def get_graph():
    """Full station network graph (nodes + edges) for the D3 cascade network page."""
    nodes = cached_load("graph_nodes.json")
    edges = cached_load("graph_edges.json")
    return {"nodes": nodes, "edges": edges}


@app.get("/api/cascades/top-origins")
def get_top_cascade_origins():
    """Top 10 stations that most frequently trigger cascades."""
    return cached_load("top_cascade_origins.json")


@app.get("/api/models/performance")
def get_model_performance():
    """Metrics for all three ML models: classifier, regressor, risk scorer."""
    return cached_load("model_performance.json")
