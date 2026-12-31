import { useEffect, useRef } from "react";

const NAME = "qr-status-changed";
/** Other tabs of the portal. Missing in a few old browsers. */
const channel = "BroadcastChannel" in window ? new BroadcastChannel(NAME) : null;

/** Call after a campaign or QR code was switched on or off. */
export const announceQrStatusChange = () => {
  window.dispatchEvent(new Event(NAME));
  channel?.postMessage(null);
};

/** At most this often when coming back to the tab */
const FOCUS_PAUSE_MS = 15_000;

/**
 * Runs `refresh` after a QR status change here or in another tab, and when the
 * person comes back to this tab, in case someone else changed something.
 */
export const useQrStatusRefresh = (refresh: () => void) => {
  const latest = useRef(refresh);
  latest.current = refresh;

  useEffect(() => {
    let last = Date.now();
    const run = () => {
      last = Date.now();
      latest.current();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - last > FOCUS_PAUSE_MS) run();
    };
    window.addEventListener(NAME, run);
    channel?.addEventListener("message", run);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(NAME, run);
      channel?.removeEventListener("message", run);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
};
