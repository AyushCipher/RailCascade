import { useMemo, useState } from "react";
import * as d3 from "d3";
import type { HeatmapRow } from "../../types";

interface DelayHeatmapProps {
  data: HeatmapRow[];
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

// Sequential single-hue ramp (sky blue), tuned to recede into the app's dark surface
// at the low end and read bright/saturated at the high end.
const LOW_COLOR = "#0f2942";
const HIGH_COLOR = "#38BDF8";

interface HoverState {
  day: string;
  hour: number;
  value: number;
  x: number;
  y: number;
}

export default function DelayHeatmap({ data }: DelayHeatmapProps) {
  const [hover, setHover] = useState<HoverState | null>(null);

  const { colorScale, minVal, maxVal } = useMemo(() => {
    const values = data.flatMap((row) => Object.values(row.hours));
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 1;
    const scale = d3.scaleSequential(d3.interpolateRgb(LOW_COLOR, HIGH_COLOR)).domain([min, max]);
    return { colorScale: scale, minVal: min, maxVal: max };
  }, [data]);

  const legendStops = useMemo(
    () => Array.from({ length: 6 }, (_, i) => colorScale(minVal + ((maxVal - minVal) * i) / 5)),
    [colorScale, minVal, maxVal]
  );

  return (
    <div className="relative">
      <div className="overflow-x-auto">
        <table className="w-full border-separate" style={{ borderSpacing: 3 }}>
          <thead>
            <tr>
              <th className="w-12" />
              {HOURS.map((h) => (
                <th
                  key={h}
                  className="text-center text-[9px] font-normal text-slate-500"
                  scope="col"
                >
                  {h % 3 === 0 ? h : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.day}>
                <th
                  scope="row"
                  className="pr-2 text-right text-[10px] font-normal text-slate-400"
                >
                  {row.day.slice(0, 3)}
                </th>
                {HOURS.map((h) => {
                  const value = row.hours[String(h)];
                  const hasValue = value !== undefined;
                  return (
                    <td key={h} className="p-0">
                      <button
                        type="button"
                        tabIndex={0}
                        aria-label={`${row.day} ${h}:00 - avg delay ${
                          hasValue ? `${value.toFixed(1)} minutes` : "no data"
                        }`}
                        className="h-5 w-5 rounded-sm transition-transform hover:scale-110 hover:ring-1 hover:ring-slate-300 focus:scale-110 focus:outline-none focus:ring-1 focus:ring-sky-300 sm:h-6 sm:w-6"
                        style={{
                          backgroundColor: hasValue ? colorScale(value) : "#1e293b",
                        }}
                        onPointerMove={(e) =>
                          hasValue &&
                          setHover({
                            day: row.day,
                            hour: h,
                            value,
                            x: e.clientX,
                            y: e.clientY,
                          })
                        }
                        onFocus={() =>
                          hasValue && setHover({ day: row.day, hour: h, value, x: 0, y: 0 })
                        }
                        onPointerLeave={() => setHover(null)}
                        onBlur={() => setHover(null)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
        <span>{minVal.toFixed(0)} min</span>
        <div className="flex h-3 flex-1 max-w-xs overflow-hidden rounded-full">
          {legendStops.map((color, i) => (
            <span key={i} className="flex-1" style={{ backgroundColor: color }} />
          ))}
        </div>
        <span>{maxVal.toFixed(0)} min</span>
      </div>

      {hover && hover.x > 0 && (
        <div
          className="pointer-events-none fixed z-40 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs shadow-lg"
          style={{ left: hover.x + 12, top: hover.y + 12 }}
        >
          <p className="font-medium text-slate-100">
            {hover.day} - {hover.hour}:00
          </p>
          <p className="text-slate-400">
            Avg delay: <span className="text-sky-400">{hover.value.toFixed(1)} min</span>
          </p>
        </div>
      )}
    </div>
  );
}
