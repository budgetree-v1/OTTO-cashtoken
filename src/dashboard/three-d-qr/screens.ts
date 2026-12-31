import type { AdminScreen } from "./types";

export const THREE_D_QR_SCREENS: {
  id: AdminScreen;
  label: string;
  path: string;
}[] = [
  { id: "dashboard", label: "Dashboard", path: "/dashboard/3d-qr/dashboard" },
  { id: "products", label: "Product Management", path: "/dashboard/3d-qr/products" },
  { id: "qr-codes", label: "QR Code Management", path: "/dashboard/3d-qr/qr-codes" },
  { id: "scan-logs", label: "Scan Logs", path: "/dashboard/3d-qr/scan-logs" },
  { id: "reports", label: "Counterfeit Reports", path: "/dashboard/3d-qr/reports" },
];

export const THREE_D_QR_BASE = "/dashboard/3d-qr";

export const isThreeDQrPath = (pathname: string) =>
  pathname.startsWith(THREE_D_QR_BASE);
