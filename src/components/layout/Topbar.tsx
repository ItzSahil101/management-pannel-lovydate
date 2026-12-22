import { useLocation } from "react-router-dom";
import { LogOut, ChevronRight } from "lucide-react";

const pageNames: Record<string, string> = {
  "/": "Dashboard",
  "/analytics": "Analytics",
  "/users": "User Management",
  "/moderation": "Moderation",
  "/lovy-world": "Lovy World",
  "/content": "Content Management",
  "/notifications": "Notifications",
  "/system-health": "System Health",
  "/settings": "Settings",
};

type Props = {
  displayName?: string;
  onLogout: () => void;
};

export default function Topbar({ displayName, onLogout }: Props) {
  const location = useLocation();
  const title = pageNames[location.pathname] || "Management";

  return (
    <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0c0c12]/95 px-5 pl-[76px] backdrop-blur-xl sm:px-7 sm:pl-[76px] md:px-9">
      <div className="min-w-0">
        <div className="mb-1 hidden items-center gap-2 text-[10px] font-medium tracking-wide text-zinc-600 sm:flex">
          <span>LOVYDATE</span>
          <ChevronRight size={11} />
          <span className="text-zinc-400">CONTROL CENTER</span>
        </div>
        <h1 className="truncate text-lg font-semibold tracking-tight text-white sm:text-xl">{title}</h1>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 sm:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pink-500/10 text-xs font-bold text-pink-300">
            {(displayName || "SA").slice(0, 2).toUpperCase()}
          </span>
          <div className="max-w-[150px]">
            <p className="truncate text-xs font-semibold text-zinc-200">{displayName || "Administrator"}</p>
            <p className="text-[10px] text-zinc-500">Admin account</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-red-400/20 hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}