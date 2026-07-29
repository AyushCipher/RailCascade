import { NavLink } from "react-router-dom";
import clsx from "clsx";
import { NAV_ITEMS } from "./Sidebar";

export default function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 flex border-t border-slate-800 bg-slate-950">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            clsx(
              "flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-medium",
              isActive ? "text-sky-400" : "text-slate-500"
            )
          }
        >
          <Icon className="h-5 w-5" />
          <span className="truncate px-1">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
