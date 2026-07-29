import axios from "axios";

import type {
  CascadeEvent,
  GraphResponse,
  HeatmapRow,
  ModelPerformance,
  OverviewStats,
  PaginatedResponse,
  StationRisk,
  TopCascadeOrigin,
  TrendsResponse,
} from "../types";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const apiClient = axios.create({ baseURL: API_BASE_URL });

export interface StationsQuery {
  zone?: string;
  risk_level?: "low" | "medium" | "high" | "critical";
  sort?: "risk_score" | "avg_delay" | "station_name";
  limit?: number;
  offset?: number;
}

export interface CascadesQuery {
  origin_station_id?: string;
  min_trigger_delay?: number;
  limit?: number;
  offset?: number;
}

export async function getOverview(): Promise<OverviewStats> {
  const res = await apiClient.get<OverviewStats>("/api/overview");
  return res.data;
}

export async function getHeatmap(): Promise<HeatmapRow[]> {
  const res = await apiClient.get<HeatmapRow[]>("/api/heatmap");
  return res.data;
}

export async function getTrends(): Promise<TrendsResponse> {
  const res = await apiClient.get<TrendsResponse>("/api/trends");
  return res.data;
}

export async function getGraph(): Promise<GraphResponse> {
  const res = await apiClient.get<GraphResponse>("/api/graph");
  return res.data;
}

export async function getStations(
  params: StationsQuery = {}
): Promise<PaginatedResponse<StationRisk>> {
  const res = await apiClient.get<PaginatedResponse<StationRisk>>("/api/stations", { params });
  return res.data;
}

export async function getStationDetail(stationId: string): Promise<StationRisk> {
  const res = await apiClient.get<StationRisk>(`/api/stations/${stationId}`);
  return res.data;
}

export async function getCascades(
  params: CascadesQuery = {}
): Promise<PaginatedResponse<CascadeEvent>> {
  const res = await apiClient.get<PaginatedResponse<CascadeEvent>>("/api/cascades", { params });
  return res.data;
}

export async function getTopCascadeOrigins(): Promise<TopCascadeOrigin[]> {
  const res = await apiClient.get<TopCascadeOrigin[]>("/api/cascades/top-origins");
  return res.data;
}

export async function getModelPerformance(): Promise<ModelPerformance> {
  const res = await apiClient.get<ModelPerformance>("/api/models/performance");
  return res.data;
}

export async function refreshCache(): Promise<{ status: string }> {
  const res = await apiClient.post<{ status: string }>("/api/admin/refresh-cache");
  return res.data;
}
