"""Unit tests for analysis.cascade_analyzer.compute_station_risk_scores."""
import pandas as pd
import pytest

from analysis.cascade_analyzer import RISK_WEIGHTS, compute_station_risk_scores


def make_stations_df():
    return pd.DataFrame([
        {
            "station_id": "S001", "station_name": "Alpha", "state": "Delhi", "zone": "NR",
            "city_tier": 1, "junction_complexity": 5, "avg_daily_trains": 400,
            "lat": 28.6, "lng": 77.2,
        },
        {
            "station_id": "S002", "station_name": "Beta", "state": "Maharashtra", "zone": "CR",
            "city_tier": 2, "junction_complexity": 2, "avg_daily_trains": 100,
            "lat": 19.0, "lng": 72.8,
        },
    ])


def make_running_df(delays_by_station):
    rows = []
    for station_id, delays in delays_by_station.items():
        for d in delays:
            rows.append({"station_id": station_id, "delay_minutes": d})
    return pd.DataFrame(rows)


def make_cascade_df(origin_station_ids):
    return pd.DataFrame({"origin_station_id": origin_station_ids})


def test_risk_score_within_bounds():
    stations_df = make_stations_df()
    running_df = make_running_df({"S001": [10, 20, 30], "S002": [5, 5, 5]})
    cascade_df = make_cascade_df(["S001"])
    betweenness = {"S001": 0.5, "S002": 0.1}

    result = compute_station_risk_scores(stations_df, running_df, cascade_df, betweenness)

    assert result["risk_score"].between(0, 100).all()
    assert set(result["station_id"]) == {"S001", "S002"}


def test_higher_delay_and_betweenness_yields_higher_risk():
    stations_df = make_stations_df()
    running_df = make_running_df({"S001": [100, 120, 140], "S002": [5, 5, 5]})
    cascade_df = make_cascade_df(["S001", "S001"])
    betweenness = {"S001": 0.8, "S002": 0.05}

    result = compute_station_risk_scores(stations_df, running_df, cascade_df, betweenness)

    risk_by_id = result.set_index("station_id")["risk_score"]
    assert risk_by_id["S001"] > risk_by_id["S002"]


def test_handles_empty_cascade_df_without_error():
    stations_df = make_stations_df()
    running_df = make_running_df({"S001": [10, 20], "S002": [15, 25]})
    cascade_df = pd.DataFrame(columns=["origin_station_id"])
    betweenness = {"S001": 0.3, "S002": 0.3}

    result = compute_station_risk_scores(stations_df, running_df, cascade_df, betweenness)

    assert (result["cascade_frequency"] == 0).all()
    assert result["risk_score"].between(0, 100).all()


def test_missing_betweenness_defaults_to_zero():
    stations_df = make_stations_df()
    running_df = make_running_df({"S001": [10], "S002": [10]})
    cascade_df = make_cascade_df([])
    betweenness = {}  # neither station present

    result = compute_station_risk_scores(stations_df, running_df, cascade_df, betweenness)

    assert (result["betweenness"] == 0).all()


def test_risk_weights_sum_to_one():
    assert sum(RISK_WEIGHTS.values()) == pytest.approx(1.0)


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
