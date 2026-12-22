
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  UserX,
  Users,
  MessageSquare,
  Settings2,
  Lock,
  Unlock,
  Loader2,
  X,
  Zap,
  ExternalLink,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../lib/api";

type Tab = "overview" | "users" | "controls" | "messages";

type WorldMessage = {
  id: string;
  userId?: string | null;
  userName?: string | null;
  userPhoto?: string | null;
  content: string;
  createdAt?: string;
  messageType?: string;
  isUnsent?: boolean;
};

type Restriction = {
  id: string;
  userId?: string;
  userName?: string;
  email?: string;
  restrictionType?: string;
  reason?: string;
  isActive?: boolean;
  expiresAt?: string | null;
  createdAt?: string;
};

const tabs: { id: Tab; label: string; icon: typeof Shield }[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "users", label: "Restrictions", icon: Users },
  { id: "controls", label: "Chat controls", icon: Settings2 },
  { id: "messages", label: "Messages", icon: MessageSquare },
];

const panel =
  "rounded-xl border border-white/10 bg-[#15151b]";

const field =
  "w-full rounded-lg border border-white/10 bg-[#0d0d12] px-3 py-2.5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-pink-500/60";

const button =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50";

function getError(error: any) {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function getData(response: any): any {
  return response?.data?.data ?? response?.data ?? {};
}

function getItems(value: any): any[] {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.restrictions)) return value.restrictions;
  if (Array.isArray(value?.results)) return value.results;
  return [];
}

function pretty(value?: string) {
  if (!value) return "Unknown";
  return value.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function date(value?: string | null) {
  if (!value) return "Unknown date";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

function Stat({
  title,
  value,
  detail,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  detail: string;
  icon: typeof Shield;
}) {
  return (
    <div className={`${panel} p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-zinc-400">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
          <p className="mt-1 text-xs text-zinc-500">{detail}</p>
        </div>
        <div className="rounded-lg bg-pink-500/10 p-3">
          <Icon size={20} className="text-pink-400" />
        </div>
      </div>
    </div>
  );
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>
    </div>
  );
}

export default function WorldModeration() {
  const [tab, setTab] = useState<Tab>("overview");

  const [restrictions, setRestrictions] = useState<Restriction[]>([]);
  const [worldFeed, setWorldFeed] = useState<WorldMessage[]>([]);

  const [settings, setSettings] = useState({
    lockdownEnabled: false,
    lockdownReason: "",
    slowModeSeconds: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [selectedUser, setSelectedUser] = useState<WorldMessage | null>(null);
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState("60");
  const [warningMessage, setWarningMessage] = useState("");

  const [messageId, setMessageId] = useState("");
  const [messageReason, setMessageReason] = useState("");

  const [visibleMessageCount, setVisibleMessageCount] = useState(50);
  const [announcement, setAnnouncement] = useState("");
  const [announcementLoading, setAnnouncementLoading] = useState(false);

  const visibleWorldFeed = worldFeed
    .slice(-visibleMessageCount)
    .reverse();

  const hasMoreWorldMessages =
    worldFeed.length > visibleMessageCount;

  const notify = (message: string) => {
    setSuccess(message);
    setError("");
    window.setTimeout(() => setSuccess(""), 4500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        restrictionResponse,
        settingsResponse,
        feedResponse,
      ] = await Promise.all([
        api.get("/restrictions"),
        api.get("/restrictions/world/settings"),
        api.get("/restrictions/world/feed?limit=150"),
      ]);

      const restrictionData = getData(restrictionResponse);
      const settingsData = getData(settingsResponse);

      setRestrictions(getItems(restrictionData));
      setWorldFeed(getItems(getData(feedResponse)));
      setVisibleMessageCount(50);

      const config = settingsData?.settings ?? settingsData;

      setSettings({
        lockdownEnabled: Boolean(config?.lockdownEnabled),
        lockdownReason: config?.lockdownReason || "",
        slowModeSeconds: Number(config?.slowModeSeconds || 0),
      });
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function userAction(
    type: "suspend" | "ban" | "unban" | "warn",
    targetUserId: string
  ) {
    if (!targetUserId.trim()) {
      setError("Select a sender from the World message feed first.");
      return;
    }

    if (!reason.trim()) {
      setError("A reason is required.");
      return;
    }

    if (type === "warn" && !warningMessage.trim()) {
      setError("Enter the warning message.");
      return;
    }

    setActionLoading(true);
    setError("");

    try {
      const id = encodeURIComponent(targetUserId.trim());

      if (type === "suspend") {
        const minutes = Number(duration);

        if (
          !Number.isInteger(minutes) ||
          minutes < 1 ||
          minutes > 525600
        ) {
          throw new Error(
            "Duration must be between 1 and 525600 minutes."
          );
        }

        await api.post(`/restrictions/world/${id}/suspend`, {
          reason: reason.trim(),
          durationMinutes: minutes,
        });
      } else if (type === "ban") {
        await api.post(`/restrictions/world/${id}/ban`, {
          reason: reason.trim(),
        });
      } else if (type === "unban") {
        await api.delete(`/restrictions/world/${id}`);
      } else {
        await api.post(`/restrictions/world/${id}/warn`, {
          reason: reason.trim(),
          message: warningMessage.trim(),
        });
      }

      notify(
        type === "suspend"
          ? "User suspended successfully."
          : type === "ban"
          ? "User permanently banned from Lovy World."
          : type === "unban"
          ? "User restriction removed."
          : "Warning issued successfully."
      );

      setReason("");
      setWarningMessage("");

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function saveSettings() {
    if (
      settings.slowModeSeconds < 0 ||
      settings.slowModeSeconds > 3600
    ) {
      setError("Slow mode must be between 0 and 3600 seconds.");
      return;
    }

    if (
      settings.lockdownEnabled &&
      !settings.lockdownReason.trim()
    ) {
      setError("Enter a lockdown reason.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await api.put("/restrictions/world/settings", {
        lockdownEnabled: settings.lockdownEnabled,
        lockdownReason: settings.lockdownEnabled
          ? settings.lockdownReason.trim()
          : null,
        slowModeSeconds: settings.slowModeSeconds,
      });

      notify("Lovy World settings updated.");
      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function removeMessage(targetMessageId = messageId) {
    if (!targetMessageId.trim()) {
      setError("Message ID is missing.");
      return;
    }

    const removalReason = messageReason.trim() || "Removed by admin";

    if (!window.confirm("Remove this message from Lovy World?")) {
      return;
    }

    setActionLoading(true);
    setError("");

    try {
      await api.delete(
        `/restrictions/world/message/${encodeURIComponent(
          targetMessageId.trim()
        )}`,
        {
          data: { reason: removalReason },
        }
      );

      notify("Message removed successfully.");

      setMessageId("");
      setMessageReason("");

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function sendAnnouncement() {
    if (!announcement.trim()) {
      setError("Enter an announcement first.");
      return;
    }

    setAnnouncementLoading(true);
    setError("");

    try {
      await api.post("/restrictions/world/announcements", {
        content: announcement.trim(),
      });

      setAnnouncement("");
      notify("Official LovyDate announcement sent.");

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setAnnouncementLoading(false);
    }
  }

  const visibleRestrictions = restrictions.filter(item => {
    const term = search.toLowerCase();

    return (
      !term ||
      item.userName?.toLowerCase().includes(term) ||
      item.email?.toLowerCase().includes(term) ||
      item.reason?.toLowerCase().includes(term)
    );
  });

  const activeRestrictions = restrictions.filter(
    item => item.isActive !== false
  );

  const bans = activeRestrictions.filter(item =>
    item.restrictionType?.toLowerCase().includes("ban")
  );

  const suspensions = activeRestrictions.filter(item =>
    item.restrictionType?.toLowerCase().includes("suspend")
  );

  return (
    <div className="min-w-0 space-y-6 p-4 text-white sm:p-6 lg:p-8">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-pink-500/10 p-2.5">
              <ShieldAlert size={22} className="text-pink-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Lovy World</h1>
              <p className="text-sm text-zinc-500">
                Manage your global chat and community.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/moderation"
            className={`${button} border border-white/10 text-zinc-300 hover:bg-white/5`}
          >
            <ExternalLink size={15} />
            General reports
          </Link>

          <button
            onClick={() => void loadData()}
            disabled={loading}
            className={`${button} border border-white/10 text-zinc-300 hover:bg-white/5`}
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            {success}
          </span>
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          title="Active restrictions"
          value={activeRestrictions.length}
          detail="Currently restricted accounts"
          icon={ShieldAlert}
        />
        <Stat
          title="Permanent bans"
          value={bans.length}
          detail="Active bans"
          icon={Ban}
        />
        <Stat
          title="Suspensions"
          value={suspensions.length}
          detail="Temporary suspensions"
          icon={Clock3}
        />
        <Stat
          title="Slow mode"
          value={`${settings.slowModeSeconds}s`}
          detail="Message interval"
          icon={Zap}
        />
      </div>

      {/* Navigation */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#15151b] p-1">
        {tabs.map(item => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm transition ${
                tab === item.id
                  ? "bg-pink-500 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center gap-3 py-12 text-sm text-zinc-400">
          <Loader2 size={19} className="animate-spin" />
          Loading World moderation...
        </div>
      )}

      {/* Overview */}
      {!loading && tab === "overview" && (
        <div className="space-y-5">

          <section className={`${panel} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle
                title="Room status"
                description="Current Lovy World settings."
              />

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  settings.lockdownEnabled
                    ? "bg-red-500/10 text-red-300"
                    : "bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {settings.lockdownEnabled
                  ? "Lockdown enabled"
                  : "Room operational"}
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#0d0d12] p-4">
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  {settings.lockdownEnabled ? (
                    <Lock size={16} />
                  ) : (
                    <Unlock size={16} />
                  )}
                  Lockdown
                </div>

                <p className="mt-3 text-lg font-semibold">
                  {settings.lockdownEnabled ? "Enabled" : "Disabled"}
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  {settings.lockdownReason || "No lockdown reason set."}
                </p>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#0d0d12] p-4">
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  <Zap size={16} />
                  Slow mode
                </div>

                <p className="mt-3 text-lg font-semibold">
                  {settings.slowModeSeconds === 0
                    ? "Disabled"
                    : `${settings.slowModeSeconds} seconds`}
                </p>

                <p className="mt-1 text-xs text-zinc-500">
                  Minimum interval between messages.
                </p>
              </div>
            </div>

            <button
              onClick={() => setTab("controls")}
              className={`${button} mt-4 bg-pink-500 text-white hover:bg-pink-600`}
            >
              <Settings2 size={15} />
              Manage controls
            </button>
          </section>

          <section className={`${panel} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <SectionTitle
                title="Quick actions"
                description="Go directly to a moderation section."
              />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <button
                onClick={() => setTab("users")}
                className="rounded-lg border border-white/10 p-4 text-left transition hover:border-pink-500/30 hover:bg-white/[0.03]"
              >
                <UserX size={20} className="text-amber-400" />
                <p className="mt-3 text-sm font-medium">Manage users</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Warnings, suspensions and bans.
                </p>
              </button>

              <button
                onClick={() => setTab("messages")}
                className="rounded-lg border border-white/10 p-4 text-left transition hover:border-pink-500/30 hover:bg-white/[0.03]"
              >
                <MessageSquare size={20} className="text-blue-400" />
                <p className="mt-3 text-sm font-medium">View messages</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Review and remove messages.
                </p>
              </button>

              <button
                onClick={() => setTab("controls")}
                className="rounded-lg border border-white/10 p-4 text-left transition hover:border-pink-500/30 hover:bg-white/[0.03]"
              >
                <Settings2 size={20} className="text-pink-400" />
                <p className="mt-3 text-sm font-medium">Chat settings</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Lockdown and slow mode.
                </p>
              </button>
            </div>
          </section>

          <section className={`${panel} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <SectionTitle
                title="Recent restrictions"
                description="Latest moderation records."
              />

              <button
                onClick={() => setTab("users")}
                className="text-sm text-pink-400 hover:text-pink-300"
              >
                View all
              </button>
            </div>

            {restrictions.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500">
                No restriction records found.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-white/5">
                {restrictions.slice(0, 5).map((item, index) => (
                  <div
                    key={item.id || index}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {item.userName ||
                          item.email ||
                          item.userId ||
                          "User"}
                      </p>
                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {item.reason || "No reason provided"}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-zinc-300">
                        {pretty(item.restrictionType)}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {date(item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Restrictions */}
      {!loading && tab === "users" && (
        <section className={`${panel} p-5`}>
          <SectionTitle
            title="User restrictions"
            description="Search and review warnings, suspensions and bans."
          />

          <div className="relative mt-5">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search username, email or reason..."
              className={`${field} pl-9`}
            />
          </div>

          <div className="mt-4 space-y-3">
            {visibleRestrictions.length === 0 ? (
              <p className="py-10 text-center text-sm text-zinc-500">
                No matching restriction records.
              </p>
            ) : (
              visibleRestrictions.map((item, index) => (
                <div
                  key={item.id || index}
                  className="rounded-lg border border-white/10 bg-[#0d0d12] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {item.userName || item.email || "User"}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {item.email || "No email available"}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        item.isActive === false
                          ? "bg-zinc-500/10 text-zinc-400"
                          : "bg-emerald-500/10 text-emerald-300"
                      }`}
                    >
                      {item.isActive === false ? "Inactive" : "Active"}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400">
                    <span>{pretty(item.restrictionType)}</span>
                    <span>Created: {date(item.createdAt)}</span>
                    <span>Expires: {date(item.expiresAt)}</span>
                  </div>

                  <p className="mt-3 border-t border-white/5 pt-3 text-sm text-zinc-400">
                    {item.reason || "No reason recorded."}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* Controls */}
      {!loading && tab === "controls" && (
        <div className="space-y-4">

          <section className={`${panel} p-5`}>
            <div className="flex items-center gap-2">
              <Lock size={19} className="text-red-400" />
              <h2 className="font-semibold">Global lockdown</h2>
            </div>

            <p className="mt-2 text-sm text-zinc-500">
              Temporarily control participation in Lovy World.
            </p>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#0d0d12] p-4">
              <div>
                <p className="text-sm font-medium">Lockdown mode</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {settings.lockdownEnabled ? "Currently enabled" : "Currently disabled"}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.lockdownEnabled}
                onClick={() =>
                  setSettings(s => ({
                    ...s,
                    lockdownEnabled: !s.lockdownEnabled,
                  }))
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  settings.lockdownEnabled
                    ? "bg-red-500"
                    : "bg-zinc-700"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    settings.lockdownEnabled ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            {settings.lockdownEnabled && (
              <div className="mt-4">
                <label className="mb-2 block text-sm text-zinc-400">
                  Lockdown reason
                </label>
                <textarea
                  value={settings.lockdownReason}
                  onChange={e =>
                    setSettings(s => ({
                      ...s,
                      lockdownReason: e.target.value,
                    }))
                  }
                  rows={3}
                  placeholder="Explain why the room is locked..."
                  className={`${field} resize-y`}
                />
              </div>
            )}
          </section>

          <section className={`${panel} p-5`}>
            <div className="flex items-center gap-2">
              <Zap size={19} className="text-amber-400" />
              <h2 className="font-semibold">Slow mode</h2>
            </div>

            <p className="mt-2 text-sm text-zinc-500">
              Set how long users must wait between messages.
            </p>

            <div className="mt-5">
              <label className="mb-2 block text-sm text-zinc-400">
                Message interval
              </label>

              <select
                value={settings.slowModeSeconds}
                onChange={e =>
                  setSettings(s => ({
                    ...s,
                    slowModeSeconds: Number(e.target.value),
                  }))
                }
                className={field}
              >
                <option value={0}>Disabled - no delay</option>
                <option value={3}>3 seconds</option>
                <option value={5}>5 seconds</option>
                <option value={10}>10 seconds</option>
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={60}>1 minute</option>
                <option value={120}>2 minutes</option>
                <option value={300}>5 minutes</option>
                <option value={600}>10 minutes</option>
                <option value={1800}>30 minutes</option>
                <option value={3600}>1 hour</option>
              </select>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#15151b] p-4">
            <div>
              <p className="text-sm font-medium">Save chat settings</p>
              <p className="mt-1 text-xs text-zinc-500">
                Apply your lockdown and slow-mode changes.
              </p>
            </div>

            <button
              onClick={() => void saveSettings()}
              disabled={saving}
              className={`${button} bg-pink-500 text-white hover:bg-pink-600`}
            >
              {saving ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <CheckCircle2 size={15} />
              )}
              {saving ? "Saving..." : "Save settings"}
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      {!loading && tab === "messages" && (
        <div className="space-y-4">

          {/* Announcement */}
          <section className={`${panel} p-5`}>
            <SectionTitle
              title="Official announcement"
              description="Send a message to everyone in Lovy World as LovyDate."
            />

            <textarea
              value={announcement}
              onChange={e => setAnnouncement(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Write your announcement..."
              className={`${field} mt-4 resize-y`}
            />

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-500">
                {announcement.length}/500 characters
              </span>

              <button
                disabled={announcementLoading || !announcement.trim()}
                onClick={() => void sendAnnouncement()}
                className={`${button} bg-pink-500 text-white hover:bg-pink-600`}
              >
                {announcementLoading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <MessageSquare size={15} />
                )}
                Send announcement
              </button>
            </div>
          </section>

          {/* Feed */}
          <section className={`${panel} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle
                title="World messages"
                description={`${worldFeed.length} messages loaded. Newest messages appear first.`}
              />

              <button
                onClick={() => void loadData()}
                disabled={loading}
                className={`${button} border border-white/10 text-zinc-300 hover:bg-white/5`}
              >
                <RefreshCw size={15} />
                Refresh feed
              </button>
            </div>

            {/* Moderation fields */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs text-zinc-400">
                  User action reason
                </label>
                <input
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="Reason for warning or restriction..."
                  className={field}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs text-zinc-400">
                  Warning message
                </label>
                <input
                  value={warningMessage}
                  onChange={e => setWarningMessage(e.target.value)}
                  placeholder="Message shown to the user..."
                  className={field}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs text-zinc-400">
                  Message removal reason
                </label>
                <input
                  value={messageReason}
                  onChange={e => setMessageReason(e.target.value)}
                  placeholder="Reason for removing a message..."
                  className={field}
                />
              </div>
            </div>

            {/* Message list */}
            <div className="mt-5 space-y-3">
              {worldFeed.length === 0 ? (
                <div className="rounded-lg border border-white/10 py-10 text-center">
                  <MessageSquare
                    size={25}
                    className="mx-auto text-zinc-600"
                  />
                  <p className="mt-3 text-sm text-zinc-400">
                    No World messages found.
                  </p>
                </div>
              ) : (
                visibleWorldFeed.map(item => (
                  <article
                    key={`${item.messageType}-${item.id}`}
                    className="rounded-lg border border-white/10 bg-[#0d0d12] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {item.messageType === "system" ? (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-500/10 font-semibold text-pink-300">
                            L
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!item.userId}
                            onClick={() => setSelectedUser(item)}
                            className="shrink-0 rounded-full"
                          >
                            {item.userPhoto ? (
                              <img
                                src={item.userPhoto}
                                alt=""
                                className="h-10 w-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold">
                                {(item.userName || "U")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>
                            )}
                          </button>
                        )}

                        <div className="min-w-0">
                          {item.messageType === "system" ? (
                            <p className="text-sm font-semibold text-pink-300">
                              LovyDate
                            </p>
                          ) : (
                            <button
                              type="button"
                              disabled={!item.userId}
                              onClick={() => setSelectedUser(item)}
                              className="text-left text-sm font-semibold text-white hover:text-pink-300"
                            >
                              {item.userName || "Unknown user"}
                            </button>
                          )}

                          <div className="mt-1 flex flex-wrap gap-2">
                            {item.messageType === "system" && (
                              <span className="text-[10px] text-pink-300">
                                OFFICIAL MESSAGE
                              </span>
                            )}

                            {item.isUnsent && (
                              <span className="text-[10px] text-red-300">
                                REMOVED
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 text-right text-[11px] text-zinc-500">
                        {date(item.createdAt)}
                      </span>
                    </div>

                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                      {item.content}
                    </p>

                    {!item.isUnsent && (
                      <div className="mt-3 flex justify-end border-t border-white/5 pt-3">
                        <button
                          disabled={actionLoading}
                          onClick={() => {
                            setMessageId(item.id);
                            void removeMessage(item.id);
                          }}
                          className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-300 transition hover:bg-red-500/10"
                        >
                          <Trash2 size={13} />
                          Remove message
                        </button>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>

            {/* Older messages */}
            {worldFeed.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <p className="text-xs text-zinc-500">
                  Showing {Math.min(visibleMessageCount, worldFeed.length)} of{" "}
                  {worldFeed.length} loaded messages
                </p>

                {hasMoreWorldMessages && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleMessageCount(count =>
                        Math.min(count + 50, worldFeed.length)
                      )
                    }
                    className={`${button} border border-white/10 text-zinc-300 hover:bg-white/5`}
                  >
                    Show 50 older messages
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* User moderation modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4"
          onClick={() => setSelectedUser(null)}
        >
          <section
            className={`${panel} my-auto w-full max-w-lg p-5 shadow-2xl`}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {selectedUser.userPhoto ? (
                  <img
                    src={selectedUser.userPhoto}
                    alt=""
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 text-lg font-semibold">
                    {(selectedUser.userName || "U")
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}

                <div>
                  <h2 className="font-semibold">
                    {selectedUser.userName || "Unknown user"}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    World user moderation
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedUser(null)}
                className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div>
                <label className="mb-2 block text-xs text-zinc-400">
                  Moderation reason
                </label>
                <textarea
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  rows={2}
                  placeholder="Enter a reason..."
                  className={`${field} resize-y`}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs text-zinc-400">
                  Suspension duration
                </label>
                <select
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  className={field}
                >
                  <option value="5">5 minutes</option>
                  <option value="10">10 minutes</option>
                  <option value="60">1 hour</option>
                  <option value="360">6 hours</option>
                  <option value="1440">24 hours</option>
                  <option value="10080">7 days</option>
                  <option value="43200">30 days</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs text-zinc-400">
                  Warning message
                </label>
                <textarea
                  value={warningMessage}
                  onChange={e => setWarningMessage(e.target.value)}
                  rows={2}
                  placeholder="Message shown to the user..."
                  className={`${field} resize-y`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  disabled={actionLoading}
                  onClick={() =>
                    void userAction("warn", selectedUser.userId!)
                  }
                  className={`${button} bg-blue-500/10 text-blue-300 hover:bg-blue-500/20`}
                >
                  <AlertTriangle size={15} />
                  Warn
                </button>

                <button
                  disabled={actionLoading}
                  onClick={() =>
                    void userAction("suspend", selectedUser.userId!)
                  }
                  className={`${button} bg-amber-500/10 text-amber-300 hover:bg-amber-500/20`}
                >
                  <Clock3 size={15} />
                  Suspend
                </button>

                <button
                  disabled={actionLoading}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Permanently ban this user from Lovy World?"
                      )
                    ) {
                      void userAction("ban", selectedUser.userId!);
                    }
                  }}
                  className={`${button} bg-red-500/10 text-red-300 hover:bg-red-500/20`}
                >
                  <Ban size={15} />
                  Permanent ban
                </button>

                <button
                  disabled={actionLoading}
                  onClick={() =>
                    void userAction("unban", selectedUser.userId!)
                  }
                  className={`${button} bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20`}
                >
                  <Unlock size={15} />
                  Unban
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-zinc-600">
        <Shield size={14} />
        Lovy World moderation · Actions are recorded by the backend audit system.
      </div>
    </div>
  );
}
