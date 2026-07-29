"""
RailCascade FastAPI Backend
Serves precomputed JSON files as REST API endpoints.
All heavy computation (data generation, graph analysis, ML training) is
done offline via scripts/ and analysis/ - the API stays fast and stateless.
"""
import asyncio
import json
import logging
import os
from functools import lru_cache
from pathlib import Path
from typing import Optional

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI, HTTPException, Query, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from websocket_stream import event_broadcaster, handle_websocket_connection

logger = logging.getLogger("railcascade")
logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="RailCascade API",
    description="Indian Railways Delay Cascade Analyzer",
    version="1.0.0",
)

DEFAULT_ORIGINS = "http://localhost:5173,http://localhost:3000"
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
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


def refresh_pipeline_cache():
    """
    Invalidates the in-process LRU cache so the next request re-reads the
    dashboard JSON files from disk. MOCK - in production this job would
    also trigger scripts/generate_data.py + analysis/cascade_analyzer.py
    + scripts/precompute_dashboard_data.py against a live NTES feed.
    """
    cached_load.cache_clear()
    logger.info("Pipeline cache cleared - dashboard data will reload on next request")


scheduler = BackgroundScheduler()
scheduler.add_job(refresh_pipeline_cache, "interval", minutes=15, id="cache_refresh")


@app.get("/")
def root():
    return {"service": "RailCascade API", "status": "ok", "docs": "/docs"}


@app.on_event("startup")
async def start_background_jobs():
    asyncio.create_task(event_broadcaster())
    scheduler.start()
    logger.info("APScheduler started - cache refresh every 15 minutes")


@app.on_event("shutdown")
def stop_background_jobs():
    scheduler.shutdown(wait=False)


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


@app.post("/api/admin/refresh-cache")
def trigger_cache_refresh():
    """Manually invalidates the LRU cache without waiting for the scheduled job."""
    refresh_pipeline_cache()
    return {"status": "cache cleared"}


@app.get("/api/models/performance")
def get_model_performance():
    """Metrics for all three ML models: classifier, regressor, risk scorer."""
    return cached_load("model_performance.json")


RISK_THRESHOLDS = {"low": (0, 40), "medium": (40, 70), "high": (70, 85), "critical": (85, 101)}


@app.get("/api/stations")
def get_stations(
    zone: Optional[str] = None,
    risk_level: Optional[str] = Query(None, pattern="^(low|medium|high|critical)$"),
    sort: str = Query("risk_score", pattern="^(risk_score|avg_delay|station_name)$"),
    limit: int = Query(20, ge=1, le=40),
    offset: int = Query(0, ge=0),
):
    """Paginated, filterable list of stations with risk scores, for the Risk Map page."""
    data = cached_load("station_risk_map.json")

    if zone:
        data = [s for s in data if s.get("zone", "").upper() == zone.upper()]
    if risk_level:
        lo, hi = RISK_THRESHOLDS[risk_level]
        data = [s for s in data if lo <= s.get("risk_score", 0) < hi]

    reverse = sort in ["risk_score", "avg_delay"]
    data = sorted(data, key=lambda x: x.get(sort, 0), reverse=reverse)

    total = len(data)
    page = data[offset:offset + limit]
    return {"data": page, "total": total, "limit": limit, "offset": offset}


@app.get("/api/stations/{station_id}")
def get_station_detail(station_id: str):
    """Single station's risk profile."""
    data = cached_load("station_risk_map.json")
    match = next((s for s in data if s["station_id"] == station_id), None)
    if match is None:
        raise HTTPException(status_code=404, detail=f"Station {station_id} not found")
    return match


@app.get("/api/cascades")
def get_cascades(
    origin_station_id: Optional[str] = None,
    min_trigger_delay: int = Query(0, ge=0),
    limit: int = Query(25, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """Paginated, filterable list of detected cascade events."""
    data = cached_load("cascade_events_summary.json")

    if origin_station_id:
        data = [c for c in data if c.get("origin_station_id") == origin_station_id]
    if min_trigger_delay:
        data = [c for c in data if c.get("trigger_delay_minutes", 0) >= min_trigger_delay]

    total = len(data)
    page = data[offset:offset + limit]
    return {"data": page, "total": total, "limit": limit, "offset": offset}
