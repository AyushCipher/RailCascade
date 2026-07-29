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
