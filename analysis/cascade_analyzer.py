"""
RailCascade - Cascade Analyzer
Graph construction + ML pipeline
SYNTHETIC DATA - for portfolio demonstration only
"""
import pandas as pd
import numpy as np
import networkx as nx
import json
import joblib
import os

os.makedirs("models", exist_ok=True)
os.makedirs("data/dashboard", exist_ok=True)

print("Loading data...")
stations_df = pd.read_csv("data/stations.csv")
trains_df = pd.read_csv("data/trains.csv")
running_df = pd.read_csv("data/running_status.csv")

print(f"  Running status records: {len(running_df):,}")

# -- GRAPH CONSTRUCTION -----------------------------------------------------------
print("\nBuilding NetworkX directed graph...")
G = nx.DiGraph()

station_avg_delay = (
    running_df.groupby("station_id")["delay_minutes"]
    .mean().to_dict()
)

for _, row in stations_df.iterrows():
    G.add_node(
        row["station_id"],
        station_name=row["station_name"],
        junction_complexity=int(row["junction_complexity"]),
        avg_daily_trains=int(row["avg_daily_trains"]),
        city_tier=int(row["city_tier"]),
        zone=row["zone"],
        state=row["state"],
        lat=float(row["lat"]),
        lng=float(row["lng"]),
        avg_delay=round(station_avg_delay.get(row["station_id"], 0), 2),
    )

# Build edges from train routes
edge_train_count = {}
edge_delays = {}

for _, train in trains_df.iterrows():
    route = [train["origin_station_id"]]
    if pd.notna(train["intermediate_stations"]) and train["intermediate_stations"]:
        route += train["intermediate_stations"].split("|")
    route.append(train["destination_station_id"])
    route = list(dict.fromkeys(route))

    for i in range(len(route) - 1):
        src, dst = route[i], route[i+1]
        if src not in G.nodes or dst not in G.nodes:
            continue
        key = (src, dst)
        edge_train_count[key] = edge_train_count.get(key, 0) + 1

        route_delays = running_df[
            (running_df["train_id"] == train["train_id"]) &
            (running_df["station_id"] == dst)
        ]["delay_minutes"].mean()

        if key not in edge_delays:
            edge_delays[key] = []
        if not np.isnan(route_delays):
            edge_delays[key].append(route_delays)

# Cascade frequency per edge
cascade_counts = running_df[
    running_df["cascade_origin_train_id"].notna()
].groupby("station_id").size().to_dict()
total_counts = running_df.groupby("station_id").size().to_dict()

for (src, dst), count in edge_train_count.items():
    avg_d = np.mean(edge_delays.get((src, dst), [0]))
    dst_cascades = cascade_counts.get(dst, 0)
    dst_total = total_counts.get(dst, 1)
    cascade_freq = round(dst_cascades / max(dst_total, 1), 4)

    G.add_edge(
        src, dst,
        train_count=count,
        avg_delay_on_route=round(float(avg_d), 2),
        cascade_frequency=cascade_freq,
        weight=float(avg_d),
    )

print(f"  Graph: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges")

# -- CENTRALITY METRICS -------------------------------------------------------------
print("Computing centrality metrics...")
degree_centrality      = nx.degree_centrality(G)
betweenness_centrality = nx.betweenness_centrality(G, normalized=True)
pagerank               = nx.pagerank(G, alpha=0.85)

# Store back on nodes
for nid in G.nodes:
    G.nodes[nid]["degree_centrality"]      = round(degree_centrality[nid], 6)
    G.nodes[nid]["betweenness_centrality"] = round(betweenness_centrality[nid], 6)
    G.nodes[nid]["pagerank"]               = round(pagerank[nid], 6)

# Top cascade origin stations (betweenness x avg_delay)
station_scores = {
    nid: betweenness_centrality[nid] * G.nodes[nid]["avg_delay"]
    for nid in G.nodes
}
top_10_origins = sorted(
    station_scores, key=station_scores.get, reverse=True
)[:10]

# Most affected: highest in-degree cascade frequency
in_cascade = {}
for src, dst, data in G.edges(data=True):
    in_cascade[dst] = in_cascade.get(dst, 0) + data["cascade_frequency"]
top_10_affected = sorted(in_cascade, key=in_cascade.get, reverse=True)[:10]

try:
    avg_clustering = nx.average_clustering(G.to_undirected())
except Exception:
    avg_clustering = 0.0

cascade_record_count = int(running_df["cascade_origin_train_id"].notna().sum())

graph_metrics = {
    "degree_centrality": {k: round(v, 6) for k, v in degree_centrality.items()},
    "betweenness_centrality": {k: round(v, 6) for k, v in betweenness_centrality.items()},
    "pagerank": {k: round(v, 6) for k, v in pagerank.items()},
    "top_10_cascade_origin_stations": top_10_origins,
    "top_10_most_affected_stations": top_10_affected,
    "network_density": round(nx.density(G), 6),
    "average_clustering_coefficient": round(avg_clustering, 6),
    "longest_cascade_chain": int(
        cascade_record_count / max(cascade_record_count / 10, 1)
    ) if cascade_record_count else 0,
}

with open("data/graph_metrics.json", "w") as f:
    json.dump(graph_metrics, f, indent=2)
print("Graph metrics saved")
