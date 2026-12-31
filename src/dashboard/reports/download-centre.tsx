import { useState } from "react";
import Cookies from "js-cookie";
import { Download } from "lucide-react";
import toast from "react-hot-toast";
import { REPORTS } from "../../apis/all-api";
import { cleanParams } from "../../utils/api";
import { axiosInstance } from "../../utils/apiconnector";
import { ChartCard, Tabs } from "./parts";
import type { Filters } from "./shared";

type Format = "xlsx" | "csv" | "pdf";
const FORMATS: { value: Format; label: string }[] = [
  { value: "xlsx", label: "Excel" },
  { value: "csv", label: "CSV" },
  { value: "pdf", label: "PDF" },
];

const GROUPS = [
  { key: "business", title: "Business summary", files: { summary: "Summary", checks: "Verified totals" } },
  {
    key: "campaign",
    title: "Campaign and product",
    files: { campaigns: "Performance and budget", rewards: "Reward distribution", products: "Products" },
  },
  {
    key: "customer",
    title: "Customer",
    files: { customers: "Customer master", scans: "Scan history", retention: "Retention" },
  },
  { key: "qr", title: "QR codes", files: { qrs: "QR master, scanned and unscanned", lifecycle: "Lifecycle" } },
  {
    key: "payment",
    title: "Transaction and payment",
    files: { transactions: "History", exceptions: "Exceptions", outcomes: "Success and failure by mode" },
  },
  {
    key: "finance",
    title: "Financial and wallet",
    files: { payouts: "Payouts", ledger: "Wallet ledger", charges: "Charges and GST" },
  },
  {
    key: "location",
    title: "Location and time",
    files: { cities: "Cities", states: "States", regions: "Regions", trend: "Trend by date" },
  },
];

type Props = { filters: Filters; interval: string };

/** Admins only. The server refuses anyone else. */
const DownloadCentre = ({ filters, interval }: Props) => {
  const [format, setFormat] = useState<Format>("xlsx");
  const [busy, setBusy] = useState("");

  const download = async (report: string) => {
    setBusy(report);
    try {
      const { data } = await axiosInstance.get<Blob>(REPORTS.EXPORT, {
        params: { ...cleanParams({ ...filters, interval }), report, format },
        headers: { Authorization: `Bearer ${Cookies.get("access_token")}` },
        responseType: "blob",
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      link.href = url;
      link.download = `cashtoken-${report === "all" ? "full-report" : report}-${day}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error("Report download failed:", error);
      toast.error("The report could not be downloaded. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const button = (report: string, label: string, strong = false) => (
    <button
      key={report}
      type="button"
      disabled={!!busy}
      onClick={() => download(report)}
      className={`flex items-center gap-2 rounded-lg text-sm text-left disabled:opacity-50 ${
        strong
          ? "px-3 py-2 font-semibold border border-[#86efac] text-[#065f46] bg-emerald-50 hover:bg-emerald-100"
          : "px-2 py-1 text-gray-600 hover:text-[#065f46] hover:underline"
      }`}
    >
      <Download size={14} className="shrink-0" />
      {busy === report ? "Preparing..." : label}
    </button>
  );

  return (
    <ChartCard
      title="Download centre"
      note="Every record that matches the filters above, with full mobile numbers. No bank, UPI or map details."
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <Tabs label="File type" value={format} options={FORMATS} onChange={setFormat} />
          {button("all", "Full report in one file", true)}
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {GROUPS.map((group) => (
          <div key={group.key} className="rounded-xl border border-[#e5ebe8] p-4 space-y-1">
            {button(group.key, group.title, true)}
            {Object.entries(group.files).map(([key, label]) => button(key, label))}
          </div>
        ))}
      </div>
    </ChartCard>
  );
};

export default DownloadCentre;
