import { useMemo, useState } from "react";
import { AlertTriangle, Radio } from "lucide-react";

import { useApi } from "../hooks/useApi";
import { useWebSocket } from "../hooks/useWebSocket";
import { getGraph } from "../api/client";
import CascadeNetwork from "../components/charts/CascadeNetwork";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Badge, { riskTone } from "../components/ui/Badge";
import type { GraphNode, LiveEvent } from "../types";

const PULSE_WINDOW_MS = 6000;

const EVENT_LABEL: Record<LiveEvent["event_type"], string> = {
  delay_update: "Delay update",
  cascade_alert: "Cascade alert",
  station_clear: "Station cleared",
};

export default function NetworkPage() {
  const { data, loading, error } = useApi(getGraph, []);
  const [selected, setSelected] = useState<GraphNode | null>(null);
  const { events, connected } = useWebSocket<LiveEvent>("/ws/events");

  const pulsingStationIds = useMemo(() => {
    const cutoff = Date.now() - PULSE_WINDOW_MS;
    const ids = new Set<string>();
    for (const event of events) {
      if (new Date(event.timestamp).getTime() >= cutoff) {
        ids.add(event.station_id);
      }
    }
    return ids;
  }, [events]);

  if (error) {
    return (
      <div className="p-6">
        <EmptyState title="Could not load network graph" description={error} icon={AlertTriangle} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Low risk
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> Medium risk
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-red-500" /> High risk
        </span>
        <span className="flex items-center gap-1">
          <span className="h-0.5 w-4 bg-red-400" /> High-cascade route
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full border-2 border-amber-400" /> Live event
        </span>
        <span className="ml-auto">Drag nodes - scroll to zoom - hover for details</span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="lg:col-span-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
          {loading || !data ? (
            <Skeleton className="h-[560px] w-full" />
          ) : (
            <CascadeNetwork
              nodes={data.nodes}
              edges={data.edges}
              onNodeSelect={setSelected}
              pulsingStationIds={pulsingStationIds}
            />
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <h3 className="mb-3 text-sm font-medium text-slate-300">Station Detail</h3>
            {selected ? (
              <div className="space-y-2 text-sm">
                <p className="text-base font-semibold text-slate-100">
                  {selected.station_name}
                </p>
                <p className="text-xs text-slate-500">
                  {selected.zone} zone - {selected.state}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Badge tone={riskTone(selected.risk_score)}>
                    Risk {selected.risk_score.toFixed(1)}
                  </Badge>
                </div>
                <dl className="grid grid-cols-2 gap-y-1 pt-2 text-xs">
                  <dt className="text-slate-500">Avg delay</dt>
                  <dd className="text-right text-slate-200">
                    {selected.avg_delay.toFixed(1)} min
                  </dd>
                  <dt className="text-slate-500">Daily trains</dt>
                  <dd className="text-right text-slate-200">{selected.avg_daily_trains}</dd>
                  <dt className="text-slate-500">Betweenness</dt>
                  <dd className="text-right text-slate-200">
                    {selected.betweenness_centrality.toFixed(4)}
                  </dd>
                  <dt className="text-slate-500">PageRank</dt>
                  <dd className="text-right text-slate-200">{selected.pagerank.toFixed(4)}</dd>
                  <dt className="text-slate-500">Junction complexity</dt>
                  <dd className="text-right text-slate-200">{selected.junction_complexity}/5</dd>
                </dl>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Hover a station to see details.</p>
            )}
          </div>

          <div className="flex-1 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-medium text-slate-300">Live Feed</h3>
              <span
                className={`flex items-center gap-1 text-xs ${
                  connected ? "text-emerald-400" : "text-slate-500"
                }`}
              >
                <Radio className="h-3 w-3" />
                {connected ? "Connected" : "Reconnecting..."}
              </span>
            </div>
            <ul className="max-h-64 space-y-2 overflow-y-auto text-xs">
              {events.length === 0 && (
                <li className="text-slate-500">Waiting for events...</li>
              )}
              {events.slice(0, 15).map((event, i) => (
                <li
                  key={`${event.timestamp}-${i}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-200">
                      {EVENT_LABEL[event.event_type]}
                    </span>
                    <span className="text-slate-500">{event.station_id}</span>
                  </div>
                  <div className="mt-0.5 text-slate-500">
                    Train {event.train_id}
                    {event.delay_minutes !== undefined && ` - ${event.delay_minutes} min`}
                    {event.trigger_delay_minutes !== undefined &&
                      ` - trigger ${event.trigger_delay_minutes} min`}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
