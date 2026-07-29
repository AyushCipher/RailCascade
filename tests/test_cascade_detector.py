"""Unit tests for analysis.cascade_analyzer.detect_cascades."""
import pandas as pd
import pytest

from analysis.cascade_analyzer import detect_cascades


def make_record(train_id, station_id, arrival, delay_minutes, date="2024-01-01"):
    return {
        "train_id": train_id,
        "station_id": station_id,
        "scheduled_arrival": arrival,
        "delay_minutes": delay_minutes,
        "date": date,
    }


def test_detects_cascade_with_two_affected_trains():
    df = pd.DataFrame([
        make_record(1, "S001", "2024-01-01 08:00:00", 45),
        make_record(2, "S001", "2024-01-01 08:30:00", 20),
        make_record(3, "S001", "2024-01-01 09:00:00", 25),
    ])

    result = detect_cascades(df)

    assert len(result) == 1
    row = result.iloc[0]
    assert row["origin_train_id"] == 1
    assert row["origin_station_id"] == "S001"
    assert row["trigger_delay_minutes"] == 45
    assert row["cascade_depth"] == 2
    assert row["total_delay_propagated"] == 45  # 20 + 25
    assert set(row["affected_trains"].split("|")) == {"2", "3"}


def test_no_cascade_when_trigger_delay_at_or_below_threshold():
    df = pd.DataFrame([
        make_record(1, "S001", "2024-01-01 08:00:00", 30),
        make_record(2, "S001", "2024-01-01 08:30:00", 40),
        make_record(3, "S001", "2024-01-01 09:00:00", 40),
    ])

    result = detect_cascades(df)

    assert result.empty


def test_no_cascade_with_only_one_affected_train():
    df = pd.DataFrame([
        make_record(1, "S001", "2024-01-01 08:00:00", 45),
        make_record(2, "S001", "2024-01-01 08:30:00", 20),
        make_record(3, "S001", "2024-01-01 09:00:00", 5),  # below 15 min affected threshold
    ])

    result = detect_cascades(df)

    assert result.empty


def test_no_cascade_outside_90_minute_window():
    df = pd.DataFrame([
        make_record(1, "S001", "2024-01-01 08:00:00", 45),
        make_record(2, "S001", "2024-01-01 10:00:00", 20),  # 120 min later
        make_record(3, "S001", "2024-01-01 10:30:00", 25),  # 150 min later
    ])

    result = detect_cascades(df)

    assert result.empty


def test_no_cascade_across_different_stations():
    df = pd.DataFrame([
        make_record(1, "S001", "2024-01-01 08:00:00", 45),
        make_record(2, "S002", "2024-01-01 08:30:00", 20),
        make_record(3, "S002", "2024-01-01 09:00:00", 25),
    ])

    result = detect_cascades(df)

    assert result.empty


def test_ignores_same_train_id_as_trigger():
    df = pd.DataFrame([
        make_record(1, "S001", "2024-01-01 08:00:00", 45),
        make_record(1, "S001", "2024-01-01 08:30:00", 40),  # same train, later stop
        make_record(2, "S001", "2024-01-01 08:45:00", 20),
    ])

    result = detect_cascades(df)

    # Only one other train affected (train 2) - below the 2-train threshold
    assert result.empty


def test_empty_input_returns_empty_dataframe():
    df = pd.DataFrame(columns=["train_id", "station_id", "scheduled_arrival", "delay_minutes", "date"])

    result = detect_cascades(df)

    assert result.empty


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
