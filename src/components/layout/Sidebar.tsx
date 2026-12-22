import { useState } from "react";
import {
  LayoutDashboard, Users, BarChart3, Bell, Settings,
  LockKeyhole, Shield, Activity, FileText, Heart, Menu, X,
  ChevronRight
} from "lucide-react";
import { NavLink } from "react-router-dom";

const groups = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard, end: true },
      { label: "Analytics", path: "/analytics", icon: BarChart3 },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "Users", path: "/users", icon: Users },
      { label: "Moderation", path: "/moderation", icon: LockKeyhole },
      { label: "Lovy World", path: "/lovy-world", icon: Shield },
      { label: "Content", path: "/content", icon: FileText },
      { label: "Notifications", path: "/notifications", icon: Bell },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { label: "System Health", path: "/system-health", icon: Activity },
      { label: "Settings", path: "/settings", icon: Settings },
    ],
  },
];

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open navigation"
        className="fixed left-4 top-4 z-[60] flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#15151d] text-white shadow-xl md:hidden"
      >
        <Menu size={19} />
      </button>

      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[264px] shrink-0 flex-col border-r border-white/[0.07] bg-[#101016] transition-transform duration-300 md:sticky md:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.07] px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-950/30">
              <Heart size={20} fill="currentColor" />
            </div>
            <div>
              <p className="text-[17px] font-bold tracking-tight text-white">LovyDate</p>
              <p className="mt-0.5 text-[9px] font-semibold tracking-[2.2px] text-zinc-500">ADMINISTRATION</p>
            </div>
          </div>
          <button type="button" onClick={() => setIsOpen(false)} aria-label="Close navigation" className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-white md:hidden">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-7">
          {groups.map((group) => (
            <section key={group.title}>
              <p className="mb-2 px-3 text-[10px] font-bold tracking-[1.7px] text-zinc-600">{group.title}</p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.end}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-xl px-3 py-[11px] text-[13px] font-medium transition-all ${
                          isActive
                            ? "border border-pink-400/15 bg-gradient-to-r from-pink-500/15 to-rose-500/[0.06] text-pink-300 shadow-sm"
                            : "border border-transparent text-zinc-400 hover:bg-white/[0.045] hover:text-white"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon size={17} className={isActive ? "text-pink-400" : "text-zinc-500 group-hover:text-zinc-300"} />
                          <span className="flex-1">{item.label}</span>
                          {isActive && <ChevronRight size={14} className="text-pink-400/80" />}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="border-t border-white/[0.07] p-4">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
              <span className="text-xs font-medium text-zinc-300">Management system</span>
            </div>
            <p className="mt-1.5 pl-4 text-[10px] text-zinc-600">Control Center · V2</p>
          </div>
        </div>
      </aside>
    </>
  );
}