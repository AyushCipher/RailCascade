import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Share2,
  Grid3x3,
  MapPin,
  PlayCircle,
  BarChart3,
  TrainFront,
} from "lucide-react";
import clsx from "clsx";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/network", label: "Cascade Network", icon: Share2 },
  { to: "/heatmap", label: "Delay Heatmap", icon: Grid3x3 },
  { to: "/risk-map", label: "Station Risk Map", icon: MapPin },
  { to: "/simulator", label: "Simulator", icon: PlayCircle },
  { to: "/models", label: "ML Models", icon: BarChart3 },
];

export default function Sidebar() {
  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800 bg-slate-950">
      <div className="flex items-center gap-2 px-6 h-16 border-b border-slate-800">
        <TrainFront className="h-6 w-6 text-sky-400" />
        <span className="font-semibold text-lg tracking-tight">RailCascade</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sky-500/10 text-sky-400"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-6 py-4 text-xs text-slate-500 border-t border-slate-800">
        Synthetic data - portfolio demo
      </div>
    </aside>
  );
}

export { NAV_ITEMS };
