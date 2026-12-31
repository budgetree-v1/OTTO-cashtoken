import type { CounterfeitReport, ScanLog, VerificationStatus, ScannedProduct } from "./types";

const SCAN_LOGS_KEY = "three_d_qr_scan_logs";
const REPORTS_KEY = "three_d_qr_counterfeit_reports";

export const getScanLogs = (): ScanLog[] =>
  JSON.parse(localStorage.getItem(SCAN_LOGS_KEY) || "[]");

export const saveScanLog = (
  status: VerificationStatus,
  product: ScannedProduct
) => {
  const log: ScanLog = {
    id: crypto.randomUUID(),
    qrId: `QR-${Date.now()}`,
    productName: product.name,
    dateTime: new Date().toISOString(),
    location: "Auto-detected",
    deviceInfo: navigator.userAgent.slice(0, 50),
    status,
  };
  const existing = getScanLogs();
  localStorage.setItem(SCAN_LOGS_KEY, JSON.stringify([log, ...existing]));
};

export const getReports = (): CounterfeitReport[] =>
  JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");

export const saveReport = (report: CounterfeitReport) => {
  const existing = getReports();
  localStorage.setItem(REPORTS_KEY, JSON.stringify([report, ...existing]));
};

export const updateReportStatus = (
  id: string,
  status: "pending" | "resolved"
) => {
  const updated = getReports().map((r) =>
    r.id === id ? { ...r, status } : r
  );
  localStorage.setItem(REPORTS_KEY, JSON.stringify(updated));
};
