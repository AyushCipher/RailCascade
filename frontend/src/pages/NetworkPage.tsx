import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { useApi } from "../hooks/useApi";
import CascadeNetwork from "../components/charts/CascadeNetwork";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Badge, { riskTone } from "../components/ui/Badge";
import type { GraphNode, GraphResponse } from "../types";

export default function NetworkPage() {
  const { data, loading, error } = useApi<GraphResponse>("/api/graph");
  const [selected, setSelected] = useState<GraphNode | null>(null);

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
            />
          )}
        </div>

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
      </div>
    </div>
  );
}
