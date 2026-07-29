import { useMemo, useState } from "react";
import { Play, AlertCircle } from "lucide-react";

import Badge from "../ui/Badge";
import type { GraphEdge, GraphNode, ModelPerformance } from "../../types";

interface SimulatorPanelProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  modelPerformance: ModelPerformance;
}

interface SimulationResult {
  cascadeProbability: number;
  estimatedPropagatedDelay: number;
  affectedStations: { station: GraphNode; likelihood: number }[];
}

const WEATHER_OPTIONS = ["clear", "rain", "fog", "cyclone"] as const;
const WEATHER_MULTIPLIER: Record<(typeof WEATHER_OPTIONS)[number], number> = {
  clear: 1,
  rain: 1.3,
  fog: 2.1,
  cyclone: 3.2,
};

function sigmoid(x: number) {
  return 1 / (1 + Math.exp(-x));
}

/**
 * Client-side heuristic - MOCK. Estimates cascade risk from the trained
 * classifier's feature importances and the station's graph position,
 * without calling the model directly (no simulate endpoint is exposed by
 * the API; see backend/main.py's GET-only surface).
 */
function runSimulation(
  station: GraphNode,
  delayMinutes: number,
  weather: (typeof WEATHER_OPTIONS)[number],
  isPeakSeason: boolean,
  edges: GraphEdge[],
  nodesById: Map<string, GraphNode>,
  modelPerformance: ModelPerformance
): SimulationResult {
  const importances = modelPerformance.cascade_classifier.feature_importances;
  const weatherAdjustedDelay = delayMinutes * WEATHER_MULTIPLIER[weather] * (isPeakSeason ? 1.3 : 1);

  const normDelay = Math.min(weatherAdjustedDelay / 180, 1.5);
  const normBetweenness = Math.min(station.betweenness_centrality * 40, 1);
  const normCascadeFreq = Math.min(station.risk_score / 100, 1);

  const score =
    normDelay * (importances["delay_minutes"] ?? 0.3) * 6 +
    normBetweenness * (importances["station_betweenness"] ?? 0.15) * 6 +
    normCascadeFreq * (importances["historical_cascade_rate"] ?? 0.2) * 6 -
    2.5;

  const cascadeProbability = sigmoid(score);

  const regressorWeight = modelPerformance.delay_regressor.feature_importances["station_betweenness"] ?? 0.2;
  const estimatedPropagatedDelay = Math.round(
    weatherAdjustedDelay * (0.6 + regressorWeight * 2) * (0.5 + normBetweenness)
  );

  // Per-neighbor edge strength (how often delays actually propagate along
  // that specific route) differentiates neighbors far more than their
  // aggregate risk score alone would.
  const neighborEdges = new Map<string, GraphEdge>();
  for (const e of edges) {
    if (e.source === station.id) neighborEdges.set(e.target, e);
    else if (e.target === station.id) neighborEdges.set(e.source, e);
  }

  const affectedStations = Array.from(neighborEdges.entries())
    .map(([id, edge]) => {
      const neighbor = nodesById.get(id);
      if (!neighbor) return null;
      const edgeStrength = Math.min(edge.cascade_frequency * 2, 1);
      const likelihood = Math.min(
        cascadeProbability * (0.35 + edgeStrength * 0.9 + neighbor.risk_score / 250),
        0.98
      );
      return { station: neighbor, likelihood };
    })
    .filter((entry): entry is { station: GraphNode; likelihood: number } => entry !== null)
    .sort((a, b) => b.likelihood - a.likelihood)
    .slice(0, 5);

  return { cascadeProbability, estimatedPropagatedDelay, affectedStations };
}

export default function SimulatorPanel({ nodes, edges, modelPerformance }: SimulatorPanelProps) {
  const [stationId, setStationId] = useState(nodes[0]?.id ?? "");
  const [delayMinutes, setDelayMinutes] = useState(45);
  const [weather, setWeather] = useState<(typeof WEATHER_OPTIONS)[number]>("clear");
  const [isPeakSeason, setIsPeakSeason] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);

  const nodesById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const sortedNodes = useMemo(
    () => [...nodes].sort((a, b) => a.station_name.localeCompare(b.station_name)),
    [nodes]
  );

  const handleSimulate = () => {
    const station = nodesById.get(stationId);
    if (!station) return;
    setResult(
      runSimulation(station, delayMinutes, weather, isPeakSeason, edges, nodesById, modelPerformance)
    );
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <h3 className="mb-4 text-sm font-medium text-slate-300">Simulate a Delay Event</h3>

        <div className="space-y-4">
          <label className="block text-xs text-slate-400">
            Origin station
            <select
              value={stationId}
              onChange={(e) => setStationId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            >
              {sortedNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.station_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs text-slate-400">
            Trigger delay: <span className="text-slate-200">{delayMinutes} min</span>
            <input
              type="range"
              min={5}
              max={180}
              step={5}
              value={delayMinutes}
              onChange={(e) => setDelayMinutes(Number(e.target.value))}
              className="mt-2 w-full accent-sky-500"
            />
          </label>

          <label className="block text-xs text-slate-400">
            Weather condition
            <select
              value={weather}
              onChange={(e) => setWeather(e.target.value as typeof weather)}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            >
              {WEATHER_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={isPeakSeason}
              onChange={(e) => setIsPeakSeason(e.target.checked)}
              className="accent-sky-500"
            />
            Peak season (May-Jun, Oct-Dec)
          </label>

          <button
            type="button"
            onClick={handleSimulate}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition-colors hover:bg-sky-400"
          >
            <Play className="h-4 w-4" />
            Run Simulation
          </button>

          <p className="flex items-start gap-1.5 text-[10px] text-slate-600">
            <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
            Client-side heuristic estimate derived from trained model feature
            importances and graph position - not a live model inference call.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <h3 className="mb-4 text-sm font-medium text-slate-300">Predicted Impact</h3>
        {!result ? (
          <p className="text-xs text-slate-500">Run a simulation to see predicted impact.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-500">Cascade probability</p>
              <div className="mt-1 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500"
                    style={{ width: `${(result.cascadeProbability * 100).toFixed(0)}%` }}
                  />
                </div>
                <span className="text-lg font-semibold text-slate-100">
                  {(result.cascadeProbability * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-500">Estimated total delay propagated</p>
              <p className="text-2xl font-semibold text-slate-100">
                {result.estimatedPropagatedDelay} min
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs text-slate-500">Likely affected downstream stations</p>
              <ul className="space-y-1.5">
                {result.affectedStations.map(({ station, likelihood }) => (
                  <li
                    key={station.id}
                    className="flex items-center justify-between rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs"
                  >
                    <span className="text-slate-200">{station.station_name}</span>
                    <Badge tone={likelihood > 0.6 ? "high" : likelihood > 0.35 ? "medium" : "low"}>
                      {(likelihood * 100).toFixed(1)}%
                    </Badge>
                  </li>
                ))}
                {result.affectedStations.length === 0 && (
                  <li className="text-slate-500">No directly connected stations found.</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
