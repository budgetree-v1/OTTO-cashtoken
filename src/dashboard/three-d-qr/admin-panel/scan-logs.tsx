import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  FaQrcode,
  FaSearch,
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaDownload,
  FaSync,
  FaTh,
  FaList,
  FaMapMarkerAlt,
  FaMobileAlt,
} from "react-icons/fa";
import { Activity, Sparkles, ScanLine, Clock } from "lucide-react";
import toast from "react-hot-toast";
import { formattedDate } from "../../../utils/date-formatter";
import { getScanLogs } from "../storage";
import type { ScanLog, VerificationStatus } from "../types";

const STATUS_CONFIG: Record<
  VerificationStatus,
  { label: string; badge: string; icon: typeof FaCheckCircle; gradient: string }
> = {
  genuine: {
    label: "Genuine",
    badge: "bg-emerald-100 text-emerald-700 ring-emerald-200",
    icon: FaCheckCircle,
    gradient: "from-emerald-500 to-teal-600",
  },
  fake: {
    label: "Fake",
    badge: "bg-red-100 text-red-700 ring-red-200",
    icon: FaTimesCircle,
    gradient: "from-red-500 to-rose-600",
  },
  suspicious: {
    label: "Suspicious",
    badge: "bg-amber-100 text-amber-700 ring-amber-200",
    icon: FaExclamationTriangle,
    gradient: "from-amber-500 to-orange-600",
  },
};

const FILTERS: { id: VerificationStatus | "all"; label: string }[] = [
  { id: "all", label: "All Scans" },
  { id: "genuine", label: "Genuine" },
  { id: "fake", label: "Fake" },
  { id: "suspicious", label: "Suspicious" },
];

const relativeTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const ScanLogs = () => {
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | "all">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [refreshing, setRefreshing] = useState(false);

  const loadLogs = () => setLogs(getScanLogs());

  useEffect(() => {
    loadLogs();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadLogs();
    setTimeout(() => {
      setRefreshing(false);
      toast.success("Scan logs refreshed");
    }, 500);
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesStatus =
        statusFilter === "all" || log.status === statusFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        log.qrId.toLowerCase().includes(q) ||
        log.productName.toLowerCase().includes(q) ||
        (log.location || "").toLowerCase().includes(q) ||
        log.deviceInfo.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [logs, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: logs.length,
      genuine: logs.filter((l) => l.status === "genuine").length,
      fake: logs.filter((l) => l.status === "fake").length,
      suspicious: logs.filter((l) => l.status === "suspicious").length,
      today: logs.filter((l) => {
        const d = new Date(l.dateTime);
        const now = new Date();
        return d.toDateString() === now.toDateString();
      }).length,
    }),
    [logs]
  );

  const handleExport = () => {
    if (filteredLogs.length === 0) {
      toast.error("No logs to export");
      return;
    }
    const csv = [
      "QR ID,Product,Date & Time,Location,Device Info,Status",
      ...filteredLogs.map(
        (l) =>
          `"${l.qrId}","${l.productName}","${l.dateTime}","${l.location || ""}","${l.deviceInfo}","${l.status}"`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scan-logs-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredLogs.length} scan logs`);
  };

  const statCards = [
    {
      label: "Total Scans",
      value: stats.total,
      icon: ScanLine,
      gradient: "from-violet-600 to-indigo-700",
    },
    {
      label: "Genuine",
      value: stats.genuine,
      icon: FaCheckCircle,
      gradient: "from-emerald-500 to-teal-600",
    },
    {
      label: "Fake / Invalid",
      value: stats.fake,
      icon: FaTimesCircle,
      gradient: "from-red-500 to-rose-600",
    },
    {
      label: "Today",
      value: stats.today,
      icon: Clock,
      gradient: "from-sky-500 to-blue-600",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-violet-950 to-indigo-900 p-8 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 right-1/4 h-40 w-40 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              <Sparkles size={12} className="text-violet-300" />
              Real-time Scan Intelligence
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Scan Logs
            </h2>
            <p className="mt-2 max-w-lg text-sm text-violet-100/80">
              Complete scan history with timestamps, geolocation, device
              fingerprints, and authenticity verdicts for every QR verification.
            </p>
          </div>

          <div className="flex gap-3 self-start lg:self-center">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-50"
            >
              <FaSync className={refreshing ? "animate-spin" : ""} size={13} />
              Refresh
            </button>
            {localStorage.getItem("role") === "admin" && (<button
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold shadow-lg shadow-violet-500/30 transition hover:brightness-110"
            >
              <FaDownload size={13} />
              Export
            </button>)}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.gradient} p-5 text-white shadow-lg`}
          >
            <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
            <card.icon className="mb-3 text-2xl opacity-80" />
            <p className="text-3xl font-bold tabular-nums">
              {card.value.toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-white/80">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <FaSearch
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={14}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search QR ID, product, location, device..."
              className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              {filteredLogs.length} log{filteredLogs.length !== 1 ? "s" : ""}
            </span>
            <div className="flex rounded-lg border border-gray-200 p-0.5">
              <button
                onClick={() => setViewMode("grid")}
                className={`rounded-md p-2 transition ${
                  viewMode === "grid"
                    ? "bg-violet-600 text-white"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                <FaTh size={14} />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`rounded-md p-2 transition ${
                  viewMode === "list"
                    ? "bg-violet-600 text-white"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                <FaList size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const count =
              f.id === "all"
                ? logs.length
                : logs.filter((l) => l.status === f.id).length;
            return (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  statusFilter === f.id
                    ? "bg-violet-700 text-white shadow-md"
                    : "bg-gray-100 text-gray-600 hover:bg-violet-50 hover:text-violet-700"
                }`}
              >
                {f.label}
                <span className="ml-1.5 opacity-70">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Logs */}
      {filteredLogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/50 py-20">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100">
            <Activity className="text-3xl text-violet-600" />
          </div>
          <p className="text-sm font-medium text-gray-600">
            {search || statusFilter !== "all"
              ? "No logs match your filters"
              : "No scan logs yet"}
          </p>
          <p className="mt-1 max-w-sm text-center text-xs text-gray-400">
            {search || statusFilter !== "all"
              ? "Try adjusting search or filter criteria"
              : "Scan activity will appear here with date, location, and device details"}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredLogs.map((log, i) => {
            const config = STATUS_CONFIG[log.status];
            const StatusIcon = config.icon;
            return (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:border-violet-200 hover:shadow-md"
              >
                <div
                  className={`flex items-center justify-between bg-gradient-to-r ${config.gradient} px-5 py-3 text-white`}
                >
                  <div className="flex items-center gap-2">
                    <StatusIcon size={16} />
                    <span className="text-sm font-semibold capitalize">
                      {config.label}
                    </span>
                  </div>
                  <span className="text-xs text-white/70">
                    {relativeTime(log.dateTime)}
                  </span>
                </div>

                <div className="p-5">
                  <div className="mb-3 flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100">
                      <FaQrcode className="text-violet-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-800">
                        {log.productName}
                      </p>
                      <p className="truncate font-mono text-xs text-violet-600">
                        {log.qrId}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <Clock size={12} className="shrink-0 text-gray-400" />
                      <span>{formattedDate(log.dateTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FaMapMarkerAlt
                        size={11}
                        className="shrink-0 text-emerald-500"
                      />
                      <span className="truncate">
                        {log.location || "Location unavailable"}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <FaMobileAlt
                        size={11}
                        className="mt-0.5 shrink-0 text-blue-500"
                      />
                      <span className="line-clamp-2 break-all">
                        {log.deviceInfo}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <div className="grid min-w-[900px] grid-cols-12 gap-2 border-b bg-gradient-to-r from-gray-50 to-violet-50/40 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <div className="col-span-2">QR ID</div>
              <div className="col-span-2">Product</div>
              <div className="col-span-2">Date & Time</div>
              <div className="col-span-2">Location</div>
              <div className="col-span-3">Device Info</div>
              <div className="col-span-1">Status</div>
            </div>
            {filteredLogs.map((log, i) => {
              const config = STATUS_CONFIG[log.status];
              const StatusIcon = config.icon;
              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className="grid min-w-[900px] grid-cols-12 items-center gap-2 border-b px-5 py-4 text-sm last:border-0 transition hover:bg-violet-50/20"
                >
                  <div className="col-span-2 flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100">
                      <FaQrcode className="text-violet-600" size={12} />
                    </div>
                    <span className="truncate font-mono text-xs text-violet-700">
                      {log.qrId}
                    </span>
                  </div>
                  <div className="col-span-2 truncate font-medium text-gray-800">
                    {log.productName}
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-700">
                      {formattedDate(log.dateTime)}
                    </p>
                    <p className="text-[10px] text-gray-400">
                      {relativeTime(log.dateTime)}
                    </p>
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5 text-xs text-gray-500">
                    <FaMapMarkerAlt
                      size={10}
                      className="shrink-0 text-emerald-500"
                    />
                    <span className="truncate">
                      {log.location || "—"}
                    </span>
                  </div>
                  <div className="col-span-3 flex items-start gap-1.5 text-xs text-gray-400">
                    <FaMobileAlt
                      size={10}
                      className="mt-0.5 shrink-0 text-blue-500"
                    />
                    <span className="truncate" title={log.deviceInfo}>
                      {log.deviceInfo}
                    </span>
                  </div>
                  <div className="col-span-1">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ring-1 ${config.badge}`}
                    >
                      <StatusIcon size={9} />
                      {log.status}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {stats.suspicious > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 px-5 py-4">
          <FaExclamationTriangle className="shrink-0 text-amber-600" />
          <p className="text-sm text-amber-800">
            <strong>{stats.suspicious}</strong> suspicious scan
            {stats.suspicious !== 1 ? "s" : ""} detected — review in
            Counterfeit Reports.
          </p>
        </div>
      )}
    </div>
  );
};

export default ScanLogs;
