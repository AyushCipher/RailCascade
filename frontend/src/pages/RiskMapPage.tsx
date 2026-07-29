import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";

import { useApi } from "../hooks/useApi";
import { getStations, type StationsQuery } from "../api/client";
import IndiaMap from "../components/charts/IndiaMap";
import Badge, { riskTone } from "../components/ui/Badge";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";

const ZONES = [
  "NR", "CR", "ER", "SR", "SWR", "SCR", "WR", "NWR", "ECR", "WCR",
  "ECoR", "NCR", "NER", "NFR", "SER", "SECR",
];

const RISK_LEVELS = [
  { value: "", label: "All risk levels" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export default function RiskMapPage() {
  const [zone, setZone] = useState("");
  const [riskLevel, setRiskLevel] = useState("");
  const [sort, setSort] = useState("risk_score");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const params = useMemo<StationsQuery>(
    () => ({
      ...(zone && { zone }),
      ...(riskLevel && { risk_level: riskLevel as StationsQuery["risk_level"] }),
      sort: sort as StationsQuery["sort"],
      limit: 40,
    }),
    [zone, riskLevel, sort]
  );

  const { data, loading, error } = useApi(
    () => getStations(params),
    [zone, riskLevel, sort]
  );

  const selected = data?.data.find((s) => s.station_id === selectedId) ?? null;

  if (error) {
    return (
      <div className="p-6">
        <EmptyState title="Could not load station risk data" description={error} icon={AlertTriangle} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
        >
          <option value="">All zones</option>
          {ZONES.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>

        <select
          value={riskLevel}
          onChange={(e) => setRiskLevel(e.target.value)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
        >
          {RISK_LEVELS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
        >
          <option value="risk_score">Sort: Risk score</option>
          <option value="avg_delay">Sort: Avg delay</option>
          <option value="station_name">Sort: Name</option>
        </select>

        {data && (
          <span className="ml-auto text-xs text-slate-500">
            {data.total} station{data.total === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 lg:col-span-3">
          {loading || !data ? (
            <Skeleton className="h-[520px] w-full" />
          ) : data.data.length === 0 ? (
            <EmptyState title="No stations match these filters" />
          ) : (
            <IndiaMap stations={data.data} selectedId={selectedId} onSelect={(s) => setSelectedId(s.station_id)} />
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-2 lg:col-span-2">
          {loading || !data ? (
            <Skeleton className="h-[520px] w-full" />
          ) : (
            <div className="max-h-[520px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-900/95">
                  <tr className="text-slate-500">
                    <th className="p-2 font-medium">Station</th>
                    <th className="p-2 text-right font-medium">Risk</th>
                    <th className="p-2 text-right font-medium">Avg delay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {data.data.map((s) => (
                    <tr
                      key={s.station_id}
                      onClick={() => setSelectedId(s.station_id)}
                      className={`cursor-pointer hover:bg-slate-800/50 ${
                        s.station_id === selectedId ? "bg-slate-800/70" : ""
                      }`}
                    >
                      <td className="p-2">
                        <p className="font-medium text-slate-200">{s.station_name}</p>
                        <p className="text-slate-500">{s.zone}</p>
                      </td>
                      <td className="p-2 text-right">
                        <Badge tone={riskTone(s.risk_score)}>{s.risk_score.toFixed(0)}</Badge>
                      </td>
                      <td className="p-2 text-right text-slate-300">
                        {s.avg_delay.toFixed(1)} min
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm">
          <div className="flex items-center gap-2">
            <p className="text-base font-semibold text-slate-100">{selected.station_name}</p>
            <Badge tone={riskTone(selected.risk_score)}>Risk {selected.risk_score.toFixed(1)}</Badge>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div>
              <p className="text-slate-500">Zone / State</p>
              <p className="text-slate-200">{selected.zone} / {selected.state}</p>
            </div>
            <div>
              <p className="text-slate-500">Avg delay</p>
              <p className="text-slate-200">{selected.avg_delay.toFixed(1)} min</p>
            </div>
            <div>
              <p className="text-slate-500">Cascade frequency</p>
              <p className="text-slate-200">{(selected.cascade_frequency * 100).toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-slate-500">Daily trains</p>
              <p className="text-slate-200">{selected.avg_daily_trains}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
