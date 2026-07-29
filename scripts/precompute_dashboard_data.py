"""
Precomputes all JSON files consumed by the React dashboard.
Run AFTER analysis/cascade_analyzer.py
"""
import pandas as pd
import numpy as np
import json
import os

os.makedirs("data/dashboard", exist_ok=True)

print("Loading processed data...")
stations_df = pd.read_csv("data/stations.csv")
running_df  = pd.read_csv("data/running_status.csv")
cascade_df  = pd.read_csv("data/cascade_events.csv")
risk_df     = pd.read_csv("data/station_risk_scores.csv")

with open("data/model_metrics.json") as f:
    model_metrics = json.load(f)
with open("data/graph_metrics.json") as f:
    graph_metrics = json.load(f)

running_df["scheduled_arrival"] = pd.to_datetime(running_df["scheduled_arrival"])
running_df["date"] = pd.to_datetime(running_df["date"])

# -- OVERVIEW STATS -----------------------------------------------------------------
avg_delay = running_df["delay_minutes"].mean()
max_delay = running_df["delay_minutes"].max()
network_risk_val = risk_df["risk_score"].mean()

if network_risk_val > 70:
    network_risk = "Critical"
elif network_risk_val > 50:
    network_risk = "High"
elif network_risk_val > 30:
    network_risk = "Medium"
else:
    network_risk = "Low"

last_30 = running_df[
    running_df["date"] >= running_df["date"].max() - pd.Timedelta(days=30)
]

cause_breakdown = {
    "cascade":         int(running_df["cascade_origin_train_id"].notna().sum()),
    "weather_fog":     int((running_df["weather_condition"] == "fog").sum()),
    "weather_cyclone": int((running_df["weather_condition"] == "cyclone").sum()),
    "weather_rain":    int((running_df["weather_condition"] == "rain").sum()),
    "operational":     int(len(running_df) * 0.08),
    "unknown":         int(len(running_df) * 0.05),
}

overview = {
    "total_trains":          150,
    "total_records":         len(running_df),
    "avg_delay_minutes":     round(float(avg_delay), 2),
    "max_delay_minutes":     int(max_delay),
    "cascade_events_count":  len(cascade_df),
    "network_risk_level":    network_risk,
    "network_risk_value":    round(float(network_risk_val), 2),
    "total_delay_last_30d":  int(last_30["delay_minutes"].sum()),
    "delay_cause_breakdown": cause_breakdown,
}

# Avg delay by train type
train_type_delay = running_df.merge(
    pd.read_csv("data/trains.csv")[["train_id", "train_type"]],
    on="train_id", how="left"
).groupby("train_type")["delay_minutes"].mean().round(2).to_dict()
overview["avg_delay_by_train_type"] = train_type_delay

# Top 10 worst delay days
daily_delay = (
    running_df.groupby("date")["delay_minutes"]
    .sum().reset_index()
    .sort_values("delay_minutes", ascending=False)
    .head(10)
)
daily_delay["date"] = daily_delay["date"].astype(str)
overview["worst_10_days"] = daily_delay.to_dict("records")

# -- HOURLY DELAY HEATMAP ------------------------------------------------------------
running_df["hour"] = running_df["scheduled_arrival"].dt.hour
heatmap_data = (
    running_df.groupby(["day_of_week", "hour"])["delay_minutes"]
    .mean().reset_index()
)
heatmap_data["delay_minutes"] = heatmap_data["delay_minutes"].round(2)

DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
heatmap_matrix = []
for day in DAY_ORDER:
    row = {"day": day, "hours": {}}
    day_data = heatmap_data[heatmap_data["day_of_week"] == day]
    for _, r in day_data.iterrows():
        row["hours"][int(r["hour"])] = float(r["delay_minutes"])
    heatmap_matrix.append(row)

with open("data/dashboard/hourly_delay_heatmap.json", "w") as f:
    json.dump(heatmap_matrix, f, indent=2)
print("hourly_delay_heatmap.json")

# -- STATION RISK MAP -----------------------------------------------------------------
risk_map_data = risk_df[[
    "station_id", "station_name", "state", "zone", "city_tier",
    "lat", "lng", "risk_score", "avg_delay", "cascade_frequency",
    "betweenness", "junction_complexity", "avg_daily_trains"
]].to_dict("records")

with open("data/dashboard/station_risk_map.json", "w") as f:
    json.dump(risk_map_data, f, indent=2)
print("station_risk_map.json")

# -- CASCADE EVENTS SUMMARY -----------------------------------------------------------
cascade_summary = cascade_df.head(500).copy()
cascade_summary = cascade_summary.merge(
    stations_df[["station_id", "station_name", "zone"]],
    left_on="origin_station_id", right_on="station_id", how="left"
)
cascade_summary_dict = cascade_summary.drop(columns=["station_id"], errors="ignore") \
    .to_dict("records")

with open("data/dashboard/cascade_events_summary.json", "w") as f:
    json.dump(cascade_summary_dict, f, indent=2, default=str)
print("cascade_events_summary.json")

# -- TOP CASCADE ORIGINS ---------------------------------------------------------------
top_origins = (
    cascade_df.groupby("origin_station_id").agg(
        cascades_triggered=("origin_train_id", "count"),
        avg_trigger_delay=("trigger_delay_minutes", "mean"),
        total_delay_propagated=("total_delay_propagated", "sum"),
        max_cascade_depth=("cascade_depth", "max"),
    ).reset_index()
    .merge(
        stations_df[["station_id", "station_name", "zone", "state"]],
        left_on="origin_station_id", right_on="station_id"
    )
    .merge(
        risk_df[["station_id", "risk_score"]],
        on="station_id"
    )
    .sort_values("cascades_triggered", ascending=False)
    .head(10)
)
top_origins["avg_trigger_delay"] = top_origins["avg_trigger_delay"].round(2)

with open("data/dashboard/top_cascade_origins.json", "w") as f:
    json.dump(top_origins.to_dict("records"), f, indent=2, default=str)
print("top_cascade_origins.json")

# -- DELAY TRENDS 90 DAYS ---------------------------------------------------------------
trends = (
    running_df.groupby("date").agg(
        avg_delay=("delay_minutes", "mean"),
        total_delay=("delay_minutes", "sum"),
        cascade_count=("cascade_origin_train_id", lambda x: x.notna().sum()),
    ).reset_index()
)
trends["rolling_7d"] = trends["avg_delay"].rolling(7, min_periods=1).mean()
trends["date"] = trends["date"].astype(str)
trends = trends.round(2)

with open("data/dashboard/delay_trends_90days.json", "w") as f:
    json.dump(trends.to_dict("records"), f, indent=2)
print("delay_trends_90days.json")

# -- MODEL PERFORMANCE ------------------------------------------------------------------
risk_score_dist = [
    {"score_range": f"{i}-{i+10}", "count": int(
        ((risk_df["risk_score"] >= i) & (risk_df["risk_score"] < i + 10)).sum()
    )}
    for i in range(0, 100, 10)
]
model_metrics["graph_metrics"] = graph_metrics
model_metrics["station_risk_model"] = {
    "weights": {
        "avg_delay": 0.30,
        "betweenness_centrality": 0.25,
        "cascade_frequency": 0.20,
        "junction_complexity": 0.15,
        "peak_season_factor": 0.10,
    },
    "score_distribution": risk_score_dist,
    "avg_risk_score": round(float(risk_df["risk_score"].mean()), 2),
    "high_risk_stations": int((risk_df["risk_score"] > 70).sum()),
}

with open("data/dashboard/model_performance.json", "w") as f:
    json.dump(model_metrics, f, indent=2)
print("model_performance.json")

# -- DELAY BY WEATHER / MONTH -------------------------------------------------------------
weather_delay = (
    running_df.groupby("weather_condition")["delay_minutes"]
    .mean().round(2).to_dict()
)
monthly_delay = (
    running_df.groupby("month")["delay_minutes"]
    .mean().round(2).reset_index()
    .rename(columns={"month": "month_num", "delay_minutes": "avg_delay"})
    .to_dict("records")
)
overview["weather_delay"] = weather_delay
overview["monthly_delay"] = monthly_delay

with open("data/dashboard/overview_stats.json", "w") as f:
    json.dump(overview, f, indent=2)
print("overview_stats.json")

print("\nAll dashboard JSON files precomputed successfully")
print("  Next: cd backend && uvicorn main:app --reload")
