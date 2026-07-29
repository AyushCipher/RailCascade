"""
RailCascade Data Generator
SYNTHETIC DATA - not real IRCTC/NTES data
Generated for portfolio/demonstration purposes only
"""
import numpy as np
import pandas as pd
import json
import os
import random
from datetime import datetime, timedelta

np.random.seed(42)
random.seed(42)

os.makedirs("data", exist_ok=True)
os.makedirs("data/dashboard", exist_ok=True)

# -- STATIONS -----------------------------------------------------------------
STATIONS = [
    # (name, tier, state, zone, complexity, avg_trains, lat, lng)
    ("New Delhi",         1,"Delhi",         "NR",  5, 400, 28.6139, 77.2090),
    ("Mumbai CST",        1,"Maharashtra",   "CR",  5, 380, 18.9402, 72.8356),
    ("Howrah",            1,"West Bengal",   "ER",  5, 360, 22.5851, 88.3426),
    ("Chennai Central",   1,"Tamil Nadu",    "SR",  5, 320, 13.0827, 80.2707),
    ("Bengaluru City",    1,"Karnataka",     "SWR", 4, 280, 12.9716, 77.5946),
    ("Hyderabad Deccan",  1,"Telangana",     "SCR", 4, 260, 17.3850, 78.4867),
    ("Ahmedabad",         1,"Gujarat",       "WR",  4, 240, 23.0225, 72.5714),
    ("Pune",              1,"Maharashtra",   "CR",  3, 200, 18.5204, 73.8567),
    ("Jaipur",            1,"Rajasthan",     "NWR", 3, 180, 26.9124, 75.7873),
    ("Lucknow",           1,"Uttar Pradesh", "NR",  4, 220, 26.8467, 80.9462),
    ("Patna",             2,"Bihar",         "ECR", 3, 160, 25.5941, 85.1376),
    ("Bhopal",            2,"Madhya Pradesh","WCR", 3, 150, 23.2599, 77.4126),
    ("Nagpur",            2,"Maharashtra",   "CR",  4, 180, 21.1458, 79.0882),
    ("Visakhapatnam",     2,"Andhra Pradesh","ECoR",3, 140, 17.6868, 83.2185),
    ("Coimbatore",        2,"Tamil Nadu",    "SR",  3, 130, 11.0168, 76.9558),
    ("Kanpur Central",    2,"Uttar Pradesh", "NCR", 4, 200, 26.4499, 80.3319),
    ("Varanasi",          2,"Uttar Pradesh", "NER", 3, 150, 25.3176, 82.9739),
    ("Agra Cantt",        2,"Uttar Pradesh", "NCR", 3, 140, 27.1767, 78.0081),
    ("Amritsar",          2,"Punjab",        "NR",  3, 130, 31.6340, 74.8723),
    ("Surat",             2,"Gujarat",       "WR",  3, 120, 21.1702, 72.8311),
    ("Vijayawada",        2,"Andhra Pradesh","SCR", 4, 170, 16.5062, 80.6480),
    ("Guwahati",          2,"Assam",         "NFR", 3, 120, 26.1445, 91.7362),
    ("Bhubaneswar",       2,"Odisha",        "ECoR",3, 130, 20.2961, 85.8245),
    ("Indore",            2,"Madhya Pradesh","WR",  2, 100, 22.7196, 75.8577),
    ("Thiruvananthapuram",2,"Kerala",        "SR",  3, 120, 8.5241,  76.9366),
    ("Vadodara",          2,"Gujarat",       "WR",  3, 140, 22.3072, 73.1812),
    ("Nashik Road",       3,"Maharashtra",   "CR",  2,  90, 20.0059, 73.7897),
    ("Madurai",           2,"Tamil Nadu",    "SR",  3, 130, 9.9252,  78.1198),
    ("Jabalpur",          2,"Madhya Pradesh","WCR", 3, 110, 23.1815, 79.9864),
    ("Raipur",            2,"Chhattisgarh", "SECR",3, 120, 21.2514, 81.6296),
    ("Jodhpur",           3,"Rajasthan",     "NWR", 2,  90, 26.2389, 73.0243),
    ("Kota",              3,"Rajasthan",     "WCR", 3, 110, 25.2138, 75.8648),
    ("Allahabad",         2,"Uttar Pradesh", "NCR", 4, 180, 25.4358, 81.8463),
    ("Meerut",            3,"Uttar Pradesh", "NR",  2,  80, 28.9845, 77.7064),
    ("Aurangabad",        3,"Maharashtra",   "SCR", 2,  85, 19.8762, 75.3433),
    ("Ranchi",            2,"Jharkhand",     "SER", 3, 100, 23.3441, 85.3096),
    ("Mangaluru",         3,"Karnataka",     "SWR", 2,  90, 12.9141, 74.8560),
    ("Hubli",             3,"Karnataka",     "SWR", 2,  85, 15.3647, 75.1240),
    ("Tirupati",          3,"Andhra Pradesh","SCR", 2,  90, 13.6288, 79.4192),
    ("Secunderabad",      1,"Telangana",     "SCR", 4, 240, 17.4399, 78.4983),
]

station_rows = []
for i, s in enumerate(STATIONS):
    station_rows.append({
        "station_id": f"S{i+1:03d}",
        "station_name": s[0],
        "city_tier": s[1],
        "state": s[2],
        "zone": s[3],
        "junction_complexity": s[4],
        "avg_daily_trains": s[5],
        "lat": s[6],
        "lng": s[7],
    })

stations_df = pd.DataFrame(station_rows)
stations_df.to_csv("data/stations.csv", index=False)
print(f"Stations: {len(stations_df)} records")

# -- TRAINS ---------------------------------------------------------------------
TRAIN_TYPES = {
    "rajdhani":  {"priority": 1, "speed": (120,130), "mean_delay": 6,  "std_delay": 10},
    "shatabdi":  {"priority": 1, "speed": (110,120), "mean_delay": 6,  "std_delay": 10},
    "duronto":   {"priority": 2, "speed": (100,120), "mean_delay": 8,  "std_delay": 14},
    "mail":      {"priority": 3, "speed": (70,90),   "mean_delay": 12, "std_delay": 18},
    "express":   {"priority": 3, "speed": (60,80),   "mean_delay": 12, "std_delay": 18},
    "passenger": {"priority": 5, "speed": (40,60),   "mean_delay": 25, "std_delay": 35},
}

TYPE_DIST = (
    ["rajdhani"]*15 + ["shatabdi"]*15 + ["duronto"]*10 +
    ["mail"]*30 + ["express"]*50 + ["passenger"]*30
)

station_ids = [s["station_id"] for s in station_rows]

train_rows = []
for i in range(150):
    tid = 10001 + i
    ttype = random.choice(TYPE_DIST)
    cfg = TRAIN_TYPES[ttype]
    n_intermediate = random.randint(3, 12)
    origin = random.choice(station_ids)
    dest = random.choice([s for s in station_ids if s != origin])
    intermediates = random.sample(
        [s for s in station_ids if s not in [origin, dest]],
        min(n_intermediate, len(station_ids) - 2)
    )
    hour = random.randint(0, 23)
    minute = random.choice([0, 15, 30, 45])
    dist = random.randint(200, 2500)
    speed = random.randint(*cfg["speed"])
    name_suffix = f"{random.randint(1,9)*1000 + random.randint(100,999)}"
    type_label = ttype.title()
    train_rows.append({
        "train_id": tid,
        "train_name": f"{type_label} Express {name_suffix}" if ttype not in
                      ["rajdhani","shatabdi","duronto"] else f"{type_label} {name_suffix}",
        "train_type": ttype,
        "priority_class": cfg["priority"],
        "origin_station_id": origin,
        "destination_station_id": dest,
        "intermediate_stations": "|".join(intermediates),
        "scheduled_departure": f"{hour:02d}:{minute:02d}",
        "total_distance_km": dist,
        "avg_speed_kmph": speed,
    })

trains_df = pd.DataFrame(train_rows)
trains_df.to_csv("data/trains.csv", index=False)
print(f"Trains: {len(trains_df)} records")

# -- RUNNING STATUS WITH CASCADE INJECTION ---------------------------------------

NORTH_INDIA_STATIONS = {
    "S001","S010","S016","S017","S018","S019","S032","S033","S034"
}
COASTAL_STATIONS = {
    "S003","S004","S013","S014","S020","S021","S022","S024","S025",
    "S027","S036","S037","S038","S039"
}

def get_weather(station_id, month):
    # Fog: Nov-Feb, North India
    if month in [11,12,1,2] and station_id in NORTH_INDIA_STATIONS:
        return "fog" if random.random() < 0.45 else "clear"
    # Cyclone: Oct-Nov, coastal
    if month in [10,11] and station_id in COASTAL_STATIONS:
        return "cyclone" if random.random() < 0.12 else "rain"
    # General rain: Jun-Sep
    if month in [6,7,8,9]:
        return "rain" if random.random() < 0.35 else "clear"
    return "clear"

def compute_delay(train_type, station_id, month, junction_complexity,
                  weather, is_peak):
    cfg = TRAIN_TYPES[train_type]
    base = np.random.normal(cfg["mean_delay"], cfg["std_delay"])
    base = max(base, -10)  # allow up to 10 min early
    if is_peak:
        base *= 1.4
    if weather == "fog":
        base *= 2.1
    elif weather == "cyclone":
        base *= 3.2
    elif weather == "rain":
        base *= 1.3
    base *= (1 + 0.15 * junction_complexity)
    return int(base)

station_complexity = {
    r["station_id"]: r["junction_complexity"] for _, r in stations_df.iterrows()
}

START_DATE = datetime(2023, 9, 15)  # Sep-Dec window covers monsoon, cyclone, fog and peak season
records = []
record_id = 1
PEAK_MONTHS = {5, 6, 10, 11, 12}

print("Generating running status records (this takes ~60 seconds)...")

for day_offset in range(90):
    current_date = START_DATE + timedelta(days=day_offset)
    month = current_date.month
    dow = current_date.strftime("%A")
    is_peak = month in PEAK_MONTHS

    # Track delays per station per time window for cascade injection
    # key: (station_id, hour_bucket) -> list of (scheduled_time, delay, train_id)
    station_window_delays = {}

    for _, train in trains_df.iterrows():
        tid = train["train_id"]
        ttype = train["train_type"]
        route = [train["origin_station_id"]]
        if pd.notna(train["intermediate_stations"]) and train["intermediate_stations"]:
            route += train["intermediate_stations"].split("|")
        route.append(train["destination_station_id"])
        route = list(dict.fromkeys(route))  # deduplicate preserving order

        dep_h, dep_m = map(int, train["scheduled_departure"].split(":"))
        segment_duration = int(
            train["total_distance_km"] / max(train["avg_speed_kmph"], 1)
            * 60 / max(len(route)-1, 1)
        )

        cumulative_delay = 0
        for seg_idx, sid in enumerate(route):
            sched_dt = current_date + timedelta(
                hours=dep_h, minutes=dep_m + seg_idx * segment_duration
            )
            hour_bucket = sched_dt.hour

            weather = get_weather(sid, month)
            complexity = station_complexity.get(sid, 2)

            # Check if this record should receive a cascaded delay
            cascade_origin_id = None
            window_key = (sid, hour_bucket // 2)  # 2-hour buckets
            if window_key in station_window_delays:
                for (prev_time, prev_delay, prev_train_id) in station_window_delays[window_key]:
                    time_diff = abs((sched_dt - prev_time).total_seconds() / 60)
                    if prev_delay > 30 and time_diff <= 90 and prev_train_id != tid:
                        cascade_amount = int(prev_delay * random.uniform(0.3, 0.7))
                        cumulative_delay += cascade_amount
                        cascade_origin_id = prev_train_id
                        break

            base_delay = compute_delay(
                ttype, sid, month, complexity, weather, is_peak
            )
            total_delay = cumulative_delay + base_delay
            total_delay = max(total_delay, -10)

            actual_dt = sched_dt + timedelta(minutes=total_delay)

            records.append({
                "record_id": record_id,
                "train_id": tid,
                "station_id": sid,
                "scheduled_arrival": sched_dt.strftime("%Y-%m-%d %H:%M:%S"),
                "actual_arrival": actual_dt.strftime("%Y-%m-%d %H:%M:%S"),
                "delay_minutes": int(total_delay),
                "date": current_date.strftime("%Y-%m-%d"),
                "day_of_week": dow,
                "month": month,
                "is_peak_season": is_peak,
                "weather_condition": weather,
                "platform_number": random.randint(1, 8),
                "halt_duration_minutes": random.randint(2, 20),
                "cascade_origin_train_id": cascade_origin_id,
            })
            record_id += 1

            # Register this train's delay in the window
            if window_key not in station_window_delays:
                station_window_delays[window_key] = []
            station_window_delays[window_key].append(
                (sched_dt, int(total_delay), tid)
            )

            # Propagate cumulative delay forward
            if total_delay > 30:
                cumulative_delay = int(total_delay * 0.4)
            elif total_delay > 0:
                cumulative_delay = int(total_delay * 0.1)
            else:
                cumulative_delay = 0

running_df = pd.DataFrame(records)
running_df.to_csv("data/running_status.csv", index=False)
print(f"Running status: {len(running_df):,} records")
print(f"Cascade-labeled records: "
      f"{running_df['cascade_origin_train_id'].notna().sum():,}")
