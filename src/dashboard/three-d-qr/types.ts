export type UserAppScreen =
  | "splash"
  | "home"
  | "scanner"
  | "result"
  | "product-details"
  | "report"
  | "settings";

export type VerificationStatus = "genuine" | "fake" | "suspicious";

export interface ScannedProduct {
  name: string;
  brand: string;
  image?: string;
  batchNumber: string;
  manufacturingDate: string;
  description: string;
}

export interface ScanLog {
  id: string;
  qrId: string;
  productName: string;
  dateTime: string;
  location?: string;
  deviceInfo: string;
  status: VerificationStatus;
}

export interface CounterfeitReport {
  id: string;
  productName: string;
  brand: string;
  comment: string;
  imageName?: string;
  status: "pending" | "resolved";
  submittedAt: string;
}

export type AdminScreen =
  | "dashboard"
  | "products"
  | "qr-codes"
  | "scan-logs"
  | "reports"
  | "users";
