import { NA, rupees } from "../../utils/format";

export type Filters = {
  from: string;
  to: string;
  campaign: string;
  product: string;
  rewardType: string;
  state: string;
  city: string;
  region: string;
  status: string;
  mode: string;
};

export const NO_FILTERS: Filters = {
  from: "",
  to: "",
  campaign: "",
  product: "",
  rewardType: "",
  state: "",
  city: "",
  region: "",
  status: "",
  mode: "",
};

/** Which records to list, on top of the page's filters. */
export type Drill = {
  title: string;
  report: string;
  /** Page filters this figure stands for: offered as a filter for the page */
  filters?: Partial<Filters>;
  /** Narrowing that only the list knows, such as an hour of the week */
  only?: Record<string, string>;
};

export type Period = {
  from: string;
  to: string;
  transactions: number;
  customers: number;
  paid: number;
};

type Outcomes = {
  total: number;
  successful: number;
  pending: number;
  rejected: number;
  failed: number;
  successRate: number;
};

export type CampaignFigures = {
  id: string;
  /** null for old campaigns */
  code: string | null;
  product: string | null;
  active: boolean;
  generated: number;
  scanned: number;
  scanRate: number;
  budget: number;
  used: number;
  remaining: number;
  spend: number;
  transactions: number;
  customers: number;
  paid: number;
};

export type Place = {
  /** null when the scan has no usable location */
  place: string | null;
  transactions: number;
  customers: number;
  paid: number;
  share: number;
  /** Centre of a known city */
  lat?: number;
  lon?: number;
};

export type Analytics = {
  generatedAt: string;
  options: {
    campaigns: { id: string; name: string }[];
    products: string[];
    cities: string[];
    states: string[];
  };
  unlinkedQrs: number;
  campaigns: CampaignFigures[];
  qr: {
    generated: number;
    active: number;
    inactive: number;
    scanned: number;
    unscanned: number;
    disabled: number;
    onHold: number;
    holdExpired: number;
    available: number;
    scanRate: number;
  };
  customers: {
    unique: number;
    repeat: number;
    once: number;
    repeatRate: number;
    withoutMobile: number;
    top: { id: string; name: string | null; scans: number; paid: number }[];
    months: {
      month: string;
      from: string;
      to: string;
      customers: number;
      newCustomers: number;
      returning: number;
      retentionRate: number | null;
    }[];
  };
  finance: {
    rewardValue: number;
    scannedValue: number;
    unusedRewards: number;
    switchedOffRewards: number;
    paid: number;
    pending: number;
    platformFee: number;
    gst: number;
    payoutCharges: number;
    credits: number;
    debits: number;
    walletBalance: number;
  };
  transactions: Outcomes & { modes: (Outcomes & { mode: string | null; paid: number })[] };
  cities: Place[];
  states: Place[];
  regions: Place[];
  products: {
    product: string | null;
    generated: number;
    scanned: number;
    scanRate: number;
    transactions: number;
    paid: number;
  }[];
  interval: "day" | "week" | "month";
  trend: Period[];
  /** Transactions by weekday (from Monday) and hour, Indian time */
  heatmap: number[][];
  checks: { name: string; total: number; parts: number; ok: boolean }[];
};

/** Checked for colour blindness together. Always used in this order. */
export const SERIES = ["#059669", "#2a78d6", "#eda100", "#7c4dbe"];
/** Only for how a payment ended, always with its name beside it. */
export const STATUS = [
  { key: "successful", name: "Successful", color: "#0ca30c" },
  { key: "pending", name: "Pending", color: "#fab219" },
  { key: "rejected", name: "Rejected", color: "#d03b3b" },
  { key: "failed", name: "Failed", color: "#ec835a" },
] as const;

export const campaignName = (row: { code: string | null; product: string | null }) =>
  [row.code, row.product].filter(Boolean).join(" · ") || "Unnamed campaign";

export const count = (value: number) => value.toLocaleString("en-IN");
export const percent = (value: number | null) =>
  value === null ? NA : `${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`;

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
export const shortCount = (value: number) => compact.format(value);
export const shortRupees = (value: number) => `₹${compact.format(value)}`;
export { rupees };

const short = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });
export const dayLabel = (day: string) => short(day, { day: "numeric", month: "short" });
export const monthLabel = (day: string) => short(day, { month: "short", year: "2-digit" });
export const periodLabel = ({ from, to }: { from: string; to: string }) => {
  const full = (day: string) => short(day, { day: "numeric", month: "short", year: "numeric" });
  return from === to ? full(from) : `${full(from)} – ${full(to)}`;
};
