import { AlertTriangle } from "lucide-react";

import { useApi } from "../hooks/useApi";
import { getGraph, getModelPerformance } from "../api/client";
import SimulatorPanel from "../components/simulator/SimulatorPanel";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";

export default function SimulatorPage() {
  const { data: graph, loading: graphLoading, error: graphError } =
    useApi(getGraph, []);
  const { data: models, loading: modelsLoading, error: modelsError } =
    useApi(getModelPerformance, []);

  const error = graphError || modelsError;
  const loading = graphLoading || modelsLoading;

  if (error) {
    return (
      <div className="p-6">
        <EmptyState title="Could not load simulator data" description={error} icon={AlertTriangle} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      {loading || !graph || !models ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <SimulatorPanel nodes={graph.nodes} edges={graph.edges} modelPerformance={models} />
      )}
    </div>
  );
}
