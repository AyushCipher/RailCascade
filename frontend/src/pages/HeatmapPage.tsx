import { AlertTriangle } from "lucide-react";

import { useApi } from "../hooks/useApi";
import DelayHeatmap from "../components/charts/DelayHeatmap";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import type { HeatmapRow } from "../types";

export default function HeatmapPage() {
  const { data, loading, error } = useApi<HeatmapRow[]>("/api/heatmap");

  if (error) {
    return (
      <div className="p-6">
        <EmptyState title="Could not load heatmap data" description={error} icon={AlertTriangle} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <h3 className="mb-1 text-sm font-medium text-slate-300">
          Average Delay by Day &amp; Hour
        </h3>
        <p className="mb-4 text-xs text-slate-500">
          Darker cells mean longer average delays for trains scheduled in that hour.
        </p>
        {loading || !data ? (
          <Skeleton className="h-80 w-full" />
        ) : data.length === 0 ? (
          <EmptyState title="No delay data available" />
        ) : (
          <DelayHeatmap data={data} />
        )}
      </div>
    </div>
  );
}
