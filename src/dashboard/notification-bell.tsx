import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCircle2, QrCode, XCircle } from "lucide-react";
import Cookies from "js-cookie";
import { NOTIFICATIONS } from "../apis/all-api";
import { apiconnector } from "../utils/apiconnector";

type Notification = {
  id: string;
  type: "payout_paid" | "payout_failed" | "campaign_created";
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
};

type NotificationList = {
  items: Notification[];
  unreadCount: number;
  asOf: string;
};

const REFRESH_MS = 60_000;

const STYLES = {
  payout_paid: { icon: CheckCircle2, color: "text-[#059669]", path: "/dashboard/transactions" },
  payout_failed: { icon: XCircle, color: "text-red-600", path: "/dashboard/transactions" },
  campaign_created: { icon: QrCode, color: "text-[#064e3b]", path: "/dashboard/campaign" },
};

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<NotificationList | null>(null);
  const [failed, setFailed] = useState(false);
  const [position, setPosition] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Bumped when marking as read, so an older response can't restore the count
  const versionRef = useRef(0);
  const navigate = useNavigate();
  const token = Cookies.get("access_token");

  const load = useCallback(async () => {
    const version = versionRef.current;
    try {
      const response = await apiconnector<{ data: { data: NotificationList } }>(
        "GET",
        NOTIFICATIONS.LIST,
        undefined,
        { Authorization: `Bearer ${token}` }
      );
      if (version !== versionRef.current) return;
      setList(response.data.data.data);
      setFailed(false);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      setFailed(true);
    }
  }, [token]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!buttonRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    const close = () => setOpen(false);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("resize", close);
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const markAllRead = async () => {
    if (!list) return;
    versionRef.current += 1;
    try {
      await apiconnector(
        "POST",
        NOTIFICATIONS.MARK_READ,
        { readAt: list.asOf },
        { Authorization: `Bearer ${token}` }
      );
    } catch (error) {
      console.error("Error marking notifications as read:", error);
    }
    // Ask the server either way, so the count shown is always the real one
    versionRef.current += 1;
    await load();
  };

  const toggle = () => {
    if (!open) {
      load();
      const rect = buttonRef.current!.getBoundingClientRect();
      const isPhone = window.innerWidth < 640;
      setPosition({
        top: rect.bottom + 8,
        right: isPhone ? 16 : window.innerWidth - rect.right,
      });
    }
    setOpen(!open);
  };

  const unread = list?.unreadCount ?? 0;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        className="relative w-10 h-10 rounded-xl border border-gray-100 bg-white flex items-center justify-center text-[#065f46] hover:bg-[#ecfdf5] hover:border-[#86efac] transition-all"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#064e3b] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {/* Rendered in <body>: the header and page would otherwise clip it */}
      {open && createPortal(
        <div
          ref={panelRef}
          style={position}
          role="region"
          aria-label="Notifications"
          className="fixed w-96 max-w-[calc(100vw-2rem)] font-poppins bg-white border border-gray-100 rounded-xl shadow-xl shadow-emerald-900/8 z-[1050] overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-[#f8faf9]">
            <p className="text-sm font-semibold text-gray-800">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-[#065f46] hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {failed && (
              <p className="px-4 py-3 text-sm text-red-600">
                Couldn't load notifications.{" "}
                <button type="button" onClick={load} className="font-semibold underline">
                  Try again
                </button>
              </p>
            )}
            {!failed && !list && (
              <p className="px-4 py-8 text-sm text-gray-400 text-center">Loading...</p>
            )}
            {list?.items.length === 0 && (
              <p className="px-4 py-8 text-sm text-gray-400 text-center">
                Nothing in the last 30 days
              </p>
            )}
            {list?.items.map((item) => {
              const { icon: Icon, color, path } = STYLES[item.type];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(path);
                  }}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left border-b border-gray-50 hover:bg-[#f8faf9] transition-colors ${
                    item.read ? "" : "bg-[#ecfdf5]"
                  }`}
                >
                  <Icon size={18} className={`${color} shrink-0 mt-0.5`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gray-800">
                      {item.title}
                      {!item.read && <span className="sr-only"> (unread)</span>}
                    </span>
                    <span className="block text-xs text-gray-500 mt-0.5 break-words">
                      {item.message}
                    </span>
                    <span className="block text-[11px] text-gray-400 mt-1">
                      {new Date(item.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default NotificationBell;
