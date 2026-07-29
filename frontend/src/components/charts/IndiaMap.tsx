import { useMemo, useState } from "react";
import * as d3 from "d3";
import { riskTone, type RiskTone } from "../ui/Badge";
import type { StationRisk } from "../../types";

interface IndiaMapProps {
  stations: StationRisk[];
  onSelect?: (station: StationRisk) => void;
  selectedId?: string | null;
}

const RISK_FILL: Record<RiskTone, string> = {
  low: "#22C55E",
  medium: "#F59E0B",
  high: "#EF4444",
  critical: "#B91C1C",
};

// Hand-approximated simplified India boundary (lat, lng) - a stylized
// silhouette for visual context only, not a survey-accurate polygon.
const INDIA_OUTLINE: [number, number][] = [
  [35.0, 76.0],
  [34.5, 78.0],
  [32.0, 79.0],
  [30.0, 81.0],
  [28.5, 88.0],
  [27.5, 91.5],
  [27.0, 95.5],
  [24.0, 93.0],
  [22.0, 92.5],
  [21.5, 89.0],
  [20.0, 86.5],
  [17.0, 82.5],
  [13.0, 80.3],
  [10.0, 79.5],
  [8.1, 77.5],
  [9.5, 76.3],
  [12.9, 74.8],
  [15.5, 73.8],
  [19.0, 72.8],
  [21.0, 70.0],
  [22.5, 69.0],
  [24.5, 71.0],
  [28.0, 70.0],
  [32.0, 74.5],
  [35.0, 76.0],
];

const WIDTH = 500;
const HEIGHT = 520;

export default function IndiaMap({ stations, onSelect, selectedId }: IndiaMapProps) {
  const [hovered, setHovered] = useState<StationRisk | null>(null);

  const { lngScale, latScale, outlinePath, radiusScale } = useMemo(() => {
    const lng = d3.scaleLinear().domain([68, 97]).range([50, WIDTH - 50]);
    const lat = d3.scaleLinear().domain([8, 36]).range([HEIGHT - 40, 40]);

    const line = d3
      .line<[number, number]>()
      .x(([, lo]) => lng(lo))
      .y(([la]) => lat(la))
      .curve(d3.curveCatmullRomClosed.alpha(0.5));

    const maxTrains = d3.max(stations, (s) => s.avg_daily_trains) ?? 1;
    const rScale = d3.scaleSqrt().domain([0, maxTrains]).range([4, 16]);

    return {
      lngScale: lng,
      latScale: lat,
      outlinePath: line(INDIA_OUTLINE) ?? "",
      radiusScale: rScale,
    };
  }, [stations]);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" style={{ maxHeight: 560 }}>
        <path
          d={outlinePath}
          fill="#0f172a"
          stroke="#1e293b"
          strokeWidth={1.5}
        />
        {stations.map((s) => {
          const tone = riskTone(s.risk_score);
          const isSelected = s.station_id === selectedId;
          return (
            <circle
              key={s.station_id}
              cx={lngScale(s.lng)}
              cy={latScale(s.lat)}
              r={radiusScale(s.avg_daily_trains)}
              fill={RISK_FILL[tone]}
              fillOpacity={0.85}
              stroke={isSelected ? "#FBBF24" : "#020617"}
              strokeWidth={isSelected ? 2.5 : 1}
              className="cursor-pointer transition-[r] hover:opacity-100"
              onMouseEnter={() => setHovered(s)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelect?.(s)}
            />
          );
        })}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute left-2 top-2 rounded-md border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs shadow-lg">
          <p className="font-medium text-slate-100">{hovered.station_name}</p>
          <p className="text-slate-500">
            {hovered.zone} - {hovered.state}
          </p>
          <p className="mt-1 text-slate-400">
            Risk <span className="text-slate-100">{hovered.risk_score.toFixed(1)}</span> - Avg
            delay <span className="text-slate-100">{hovered.avg_delay.toFixed(1)} min</span>
          </p>
        </div>
      )}

      <p className="mt-2 text-center text-[10px] text-slate-600">
        Simplified schematic outline for visual context only - not to scale
      </p>
    </div>
  );
}
