"""Integration tests for the RailCascade FastAPI backend.

Runs against the real precomputed data/dashboard/*.json files - run
scripts/generate_data.py, analysis/cascade_analyzer.py and
scripts/precompute_dashboard_data.py first if these files are missing.
"""
import pytest
from fastapi.testclient import TestClient

from main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["service"] == "RailCascade API"


def test_overview_endpoint(client):
    response = client.get("/api/overview")
    assert response.status_code == 200
    body = response.json()
    for key in [
        "total_trains", "avg_delay_minutes", "cascade_events_count",
        "network_risk_level", "delay_cause_breakdown",
    ]:
        assert key in body


def test_heatmap_endpoint(client):
    response = client.get("/api/heatmap")
    assert response.status_code == 200
    body = response.json()
    assert isinstance(body, list)
    assert len(body) == 7  # one row per day of week
    assert all("day" in row and "hours" in row for row in body)


def test_trends_endpoint(client):
    response = client.get("/api/trends")
    assert response.status_code == 200
    body = response.json()
    assert "data" in body and "total" in body
    assert body["total"] == len(body["data"])


def test_graph_endpoint(client):
    response = client.get("/api/graph")
    assert response.status_code == 200
    body = response.json()
    assert "nodes" in body and "edges" in body
    assert len(body["nodes"]) > 0
    assert len(body["edges"]) > 0


def test_stations_endpoint_pagination(client):
    response = client.get("/api/stations", params={"limit": 5, "offset": 0})
    assert response.status_code == 200
    body = response.json()
    assert len(body["data"]) <= 5
    assert body["limit"] == 5


def test_stations_endpoint_risk_filter(client):
    response = client.get("/api/stations", params={"risk_level": "high", "limit": 40})
    assert response.status_code == 200
    body = response.json()
    assert all(70 <= s["risk_score"] < 85 for s in body["data"])


def test_stations_endpoint_rejects_invalid_risk_level(client):
    response = client.get("/api/stations", params={"risk_level": "not-a-level"})
    assert response.status_code == 422


def test_station_detail_found(client):
    stations = client.get("/api/stations", params={"limit": 1}).json()["data"]
    station_id = stations[0]["station_id"]

    response = client.get(f"/api/stations/{station_id}")
    assert response.status_code == 200
    assert response.json()["station_id"] == station_id


def test_station_detail_not_found(client):
    response = client.get("/api/stations/S999")
    assert response.status_code == 404


def test_cascades_endpoint_pagination_and_filter(client):
    response = client.get("/api/cascades", params={"limit": 3, "min_trigger_delay": 50})
    assert response.status_code == 200
    body = response.json()
    assert len(body["data"]) <= 3
    assert all(c["trigger_delay_minutes"] >= 50 for c in body["data"])


def test_top_cascade_origins_endpoint(client):
    response = client.get("/api/cascades/top-origins")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_model_performance_endpoint(client):
    response = client.get("/api/models/performance")
    assert response.status_code == 200
    body = response.json()
    assert "cascade_classifier" in body
    assert "delay_regressor" in body
    assert "station_risk_model" in body


def test_admin_refresh_cache_endpoint(client):
    response = client.post("/api/admin/refresh-cache")
    assert response.status_code == 200
    assert response.json()["status"] == "cache cleared"

    # Data should still be servable after the cache is cleared
    followup = client.get("/api/overview")
    assert followup.status_code == 200


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
