export interface DelayCauseBreakdown {
  cascade: number;
  weather_fog: number;
  weather_cyclone: number;
  weather_rain: number;
  operational: number;
  unknown: number;
}

export interface OverviewStats {
  total_trains: number;
  total_records: number;
  avg_delay_minutes: number;
  max_delay_minutes: number;
  cascade_events_count: number;
  network_risk_level: "Low" | "Medium" | "High" | "Critical";
  network_risk_value: number;
  total_delay_last_30d: number;
  delay_cause_breakdown: DelayCauseBreakdown;
  avg_delay_by_train_type: Record<string, number>;
  worst_10_days: { date: string; delay_minutes: number }[];
  weather_delay: Record<string, number>;
  monthly_delay: { month_num: number; avg_delay: number }[];
}

export interface HeatmapRow {
  day: string;
  hours: Record<string, number>;
}

export interface TrendPoint {
  date: string;
  avg_delay: number;
  total_delay: number;
  cascade_count: number;
  rolling_7d: number;
}

export interface TrendsResponse {
  data: TrendPoint[];
  total: number;
}

export interface StationRisk {
  station_id: string;
  station_name: string;
  state: string;
  zone: string;
  city_tier: number;
  lat: number;
  lng: number;
  risk_score: number;
  avg_delay: number;
  cascade_frequency: number;
  betweenness: number;
  junction_complexity: number;
  avg_daily_trains: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface GraphNode {
  id: string;
  station_name: string;
  junction_complexity: number;
  avg_daily_trains: number;
  city_tier: number;
  zone: string;
  state: string;
  lat: number;
  lng: number;
  avg_delay: number;
  degree_centrality: number;
  betweenness_centrality: number;
  pagerank: number;
  risk_score: number;
  color: string;
  // populated client-side by the D3 force simulation
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphEdge {
  source: string;
  target: string;
  train_count: number;
  avg_delay_on_route: number;
  cascade_frequency: number;
  weight: number;
  is_high_cascade: boolean;
}

export interface GraphResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface CascadeEvent {
  origin_train_id: number;
  origin_station_id: string;
  trigger_delay_minutes: number;
  affected_trains: string;
  total_delay_propagated: number;
  cascade_depth: number;
  date: string;
  hour: number;
  station_name?: string;
  zone?: string;
}

export interface TopCascadeOrigin {
  origin_station_id: string;
  cascades_triggered: number;
  avg_trigger_delay: number;
  total_delay_propagated: number;
  max_cascade_depth: number;
  station_name: string;
  zone: string;
  state: string;
  risk_score: number;
}

export interface ClassifierMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
  confusion_matrix: number[][];
  feature_importances: Record<string, number>;
  feature_names: string[];
}

export interface RegressorMetrics {
  rmse: number;
  mae: number;
  r2: number;
  actual_vs_predicted: { actual: number; predicted: number }[];
  feature_names: string[];
  feature_importances: Record<string, number>;
  note?: string;
}

export interface StationRiskModel {
  weights: Record<string, number>;
  score_distribution: { score_range: string; count: number }[];
  avg_risk_score: number;
  high_risk_stations: number;
}

export interface ModelPerformance {
  cascade_classifier: ClassifierMetrics;
  delay_regressor: RegressorMetrics;
  station_risk_model: StationRiskModel;
  graph_metrics?: Record<string, unknown>;
}

export type LiveEventType = "delay_update" | "cascade_alert" | "station_clear";

export interface LiveEvent {
  event_type: LiveEventType;
  station_id: string;
  train_id: number;
  timestamp: string;
  delay_minutes?: number;
  trigger_delay_minutes?: number;
  affected_train_count?: number;
  severity?: "medium" | "high";
}
