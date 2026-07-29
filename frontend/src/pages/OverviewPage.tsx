import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Clock, GitBranch, AlertTriangle, TrendingUp } from "lucide-react";

import { useApi } from "../hooks/useApi";
import { getOverview, getTrends } from "../api/client";
import StatCard from "../components/ui/StatCard";
import Badge from "../components/ui/Badge";
import { SkeletonGrid } from "../components/ui/Skeleton";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import type { OverviewStats } from "../types";

const PIE_COLORS = ["#38BDF8", "#F59E0B", "#EF4444", "#A855F7", "#22C55E", "#64748B"];

const RISK_BADGE_TONE: Record<OverviewStats["network_risk_level"], "low" | "medium" | "high" | "critical"> = {
  Low: "low",
  Medium: "medium",
  High: "high",
  Critical: "critical",
};

export default function OverviewPage() {
  const { data: overview, loading: overviewLoading, error: overviewError } =
    useApi<OverviewStats>(getOverview, []);
  const { data: trends, loading: trendsLoading } = useApi(getTrends, []);

  if (overviewError) {
    return (
      <div className="p-6">
        <EmptyState
          title="Could not load overview data"
          description={overviewError}
          icon={AlertTriangle}
        />
      </div>
    );
  }

  const trainTypeData = overview
    ? Object.entries(overview.avg_delay_by_train_type).map(([type, delay]) => ({
        type,
        delay,
      }))
    : [];

  const causeData = overview
    ? Object.entries(overview.delay_cause_breakdown).map(([cause, count]) => ({
        name: cause.replace("_", " "),
        value: count,
      }))
    : [];

  return (
    <div className="space-y-6 p-6">
      {overviewLoading || !overview ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Avg Delay"
            value={`${overview.avg_delay_minutes.toFixed(1)} min`}
            icon={Clock}
            accent="sky"
          />
          <StatCard
            label="Cascade Events"
            value={overview.cascade_events_count.toLocaleString()}
            icon={GitBranch}
            accent="amber"
          />
          <StatCard
            label="Max Delay Recorded"
            value={`${overview.max_delay_minutes} min`}
            icon={TrendingUp}
            accent="red"
          />
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <p className="text-sm text-slate-400">Network Risk</p>
            <div className="mt-2 flex items-center gap-2">
              <Badge tone={RISK_BADGE_TONE[overview.network_risk_level]}>
                {overview.network_risk_level}
              </Badge>
              <span className="text-2xl font-semibold">
                {overview.network_risk_value.toFixed(1)}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 lg:col-span-2">
          <h3 className="mb-3 text-sm font-medium text-slate-300">
            90-Day Delay Trend
          </h3>
          {trendsLoading || !trends ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trends.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} minTickGap={30} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <RechartsTooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="avg_delay"
                  name="Avg delay"
                  stroke="#38BDF8"
                  dot={false}
                  strokeWidth={1.5}
                />
                <Line
                  type="monotone"
                  dataKey="rolling_7d"
                  name="7d rolling avg"
                  stroke="#F59E0B"
                  dot={false}
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <h3 className="mb-3 text-sm font-medium text-slate-300">Delay Causes</h3>
          {overviewLoading || !overview ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={causeData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {causeData.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <RechartsTooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <h3 className="mb-3 text-sm font-medium text-slate-300">
            Avg Delay by Train Type
          </h3>
          {overviewLoading || !overview ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={trainTypeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="type" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <RechartsTooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
                />
                <Bar dataKey="delay" name="Avg delay (min)" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <h3 className="mb-3 text-sm font-medium text-slate-300">Worst 10 Days</h3>
          {overviewLoading || !overview ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium text-right">Total delay (min)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {overview.worst_10_days.map((row) => (
                  <tr key={row.date}>
                    <td className="py-1.5 text-slate-300">{row.date}</td>
                    <td className="py-1.5 text-right text-slate-100">
                      {row.delay_minutes.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
