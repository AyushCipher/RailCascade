import { useLocation } from "react-router-dom";
import { NAV_ITEMS } from "./Sidebar";
import { useWebSocket } from "../../hooks/useWebSocket";
import type { LiveEvent } from "../../types";

export default function TopBar() {
  const location = useLocation();
  const active = NAV_ITEMS.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );
  const { connected } = useWebSocket<LiveEvent>("/ws/events");

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950/80 px-6 backdrop-blur">
      <h2 className="text-lg font-semibold">{active?.label ?? "RailCascade"}</h2>
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <span className="relative flex h-2 w-2">
          {connected && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          )}
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${
              connected ? "bg-emerald-500" : "bg-slate-600"
            }`}
          />
        </span>
        {connected ? "Live" : "Offline"}
      </div>
    </header>
  );
}
