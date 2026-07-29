import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ScatterChart,
  Scatter,
  ReferenceLine,
} from "recharts";
import { AlertTriangle, Target, TrendingUp, Gauge } from "lucide-react";

import { useApi } from "../hooks/useApi";
import StatCard from "../components/ui/StatCard";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import type { ModelPerformance } from "../types";

function FeatureImportanceChart({ importances }: { importances: Record<string, number> }) {
  const data = Object.entries(importances)
    .map(([feature, value]) => ({ feature, value }))
    .sort((a, b) => b.value - a.value);

  return (
    <ResponsiveContainer width="100%" height={Math.max(data.length * 32, 120)}>
      <BarChart data={data} layout="vertical" margin={{ left: 24 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} />
        <YAxis
          type="category"
          dataKey="feature"
          tick={{ fontSize: 10, fill: "#94a3b8" }}
          width={160}
        />
        <RechartsTooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }} />
        <Bar dataKey="value" fill="#38BDF8" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function ModelsPage() {
  const { data, loading, error } = useApi<ModelPerformance>("/api/models/performance");

  if (error) {
    return (
      <div className="p-6">
        <EmptyState title="Could not load model performance data" description={error} icon={AlertTriangle} />
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const { cascade_classifier: clf, delay_regressor: reg, station_risk_model: risk } = data;
  const [[tn, fp], [fn, tp]] = clf.confusion_matrix;

  return (
    <div className="space-y-6 p-6">
      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-200">
          Model 1 - Cascade Origin Classifier (XGBoost)
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <StatCard label="Accuracy" value={clf.accuracy.toFixed(3)} icon={Target} accent="sky" />
          <StatCard label="Precision" value={clf.precision.toFixed(3)} accent="emerald" />
          <StatCard label="Recall" value={clf.recall.toFixed(3)} accent="amber" />
          <StatCard label="F1 Score" value={clf.f1.toFixed(3)} accent="sky" />
          <StatCard label="ROC AUC" value={clf.roc_auc.toFixed(3)} icon={Gauge} accent="emerald" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <h3 className="mb-3 text-sm font-medium text-slate-300">Feature Importances</h3>
            <FeatureImportanceChart importances={clf.feature_importances} />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <h3 className="mb-3 text-sm font-medium text-slate-300">Confusion Matrix</h3>
            <div className="grid grid-cols-2 gap-2 text-center text-sm">
              <div className="rounded-lg bg-emerald-500/10 p-4">
                <p className="text-2xl font-semibold text-emerald-400">{tn}</p>
                <p className="text-xs text-slate-500">True Negative</p>
              </div>
              <div className="rounded-lg bg-red-500/10 p-4">
                <p className="text-2xl font-semibold text-red-400">{fp}</p>
                <p className="text-xs text-slate-500">False Positive</p>
              </div>
              <div className="rounded-lg bg-red-500/10 p-4">
                <p className="text-2xl font-semibold text-red-400">{fn}</p>
                <p className="text-xs text-slate-500">False Negative</p>
              </div>
              <div className="rounded-lg bg-emerald-500/10 p-4">
                <p className="text-2xl font-semibold text-emerald-400">{tp}</p>
                <p className="text-xs text-slate-500">True Positive</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-200">
          Model 2 - Delay Propagation Regressor (XGBoost)
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="RMSE" value={reg.rmse.toFixed(2)} icon={TrendingUp} accent="amber" />
          <StatCard label="MAE" value={reg.mae.toFixed(2)} accent="sky" />
          <StatCard label="R² Score" value={reg.r2.toFixed(3)} accent="emerald" />
        </div>

        {reg.note && (
          <p className="mt-2 text-xs text-slate-500">{reg.note}</p>
        )}

        {reg.actual_vs_predicted.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <h3 className="mb-3 text-sm font-medium text-slate-300">
                Actual vs Predicted Delay Propagated
              </h3>
              <ResponsiveContainer width="100%" height={260}>
                <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    type="number"
                    dataKey="actual"
                    name="Actual"
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                  />
                  <YAxis
                    type="number"
                    dataKey="predicted"
                    name="Predicted"
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                  />
                  <RechartsTooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
                  />
                  <ReferenceLine
                    segment={[
                      { x: 0, y: 0 },
                      { x: 500, y: 500 },
                    ]}
                    stroke="#475569"
                    strokeDasharray="4 4"
                  />
                  <Scatter data={reg.actual_vs_predicted} fill="#38BDF8" fillOpacity={0.6} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <h3 className="mb-3 text-sm font-medium text-slate-300">Feature Importances</h3>
              <FeatureImportanceChart importances={reg.feature_importances} />
            </div>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-200">
          Model 3 - Station Risk Scorer
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Avg Risk Score" value={risk.avg_risk_score.toFixed(1)} accent="sky" />
          <StatCard label="High-Risk Stations" value={risk.high_risk_stations} accent="red" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <h3 className="mb-3 text-sm font-medium text-slate-300">Risk Score Distribution</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={risk.score_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="score_range" tick={{ fontSize: 9, fill: "#94a3b8" }} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} allowDecimals={false} />
                <RechartsTooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
                />
                <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <h3 className="mb-3 text-sm font-medium text-slate-300">Scoring Weights</h3>
            <ul className="space-y-2 text-sm">
              {Object.entries(risk.weights).map(([factor, weight]) => (
                <li key={factor} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 text-xs text-slate-400">
                    {factor.replace(/_/g, " ")}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-sky-500"
                      style={{ width: `${weight * 100}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs text-slate-300">
                    {(weight * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
