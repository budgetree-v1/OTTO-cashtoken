import { useCallback, useState } from "react";
import { ALL_QRS_URL } from "../../apis/all-api";
import { ExcelButton } from "../../components/form";
import Modal from "../../components/modal";
import ScrollTable, { type Column } from "../../components/scroll-table";
import StatusBadge from "../../components/status-badge";
import { api, cleanParams } from "../../utils/api";
import type { ExcelColumn } from "../../utils/excel";
import { dateTime, NA, rupees } from "../../utils/format";
import { useDebounced } from "../../utils/use-debounced";
import { useExcelExport } from "../../utils/use-excel-export";
import { useInfiniteList } from "../../utils/use-infinite-list";
import { MapLink } from "../customers/shared";
import type { Campaign } from "./shared";

/** One QR code, or one transaction on it. */
interface HistoryRow {
  qrID: string;
  serialID: string | null;
  scanned: boolean;
  reward: number;
  transactionID: string | null;
  status: string | null;
  name: string | null;
  mobile: string | null;
  email: string | null;
  payout: number | null;
  at: string | null;
  city: string | null;
  /** Sent to admins only */
  lat?: string;
  lon?: string;
}
interface Summary {
  generated: number;
  scanned: number;
  unscanned: number;
  customers: number;
  transactions: number;
  scannedAmount: number;
  payoutAmount: number;
  remainingReward: number;
  cities: { city: string; transactions: number }[];
}

const EXPORT_COLUMNS: ExcelColumn<HistoryRow>[] = [
  { header: "Serial ID", value: (r) => r.serialID },
  { header: "QR ID", value: (r) => r.qrID, width: 38 },
  { header: "QR Status", value: (r) => (r.scanned ? "Scanned" : "Unscanned"), width: 12 },
  { header: "Transaction ID", value: (r) => r.transactionID, width: 44 },
  { header: "Transaction Status", value: (r) => r.status },
  { header: "Customer Name", value: (r) => r.name, width: 24 },
  { header: "Mobile Number", value: (r) => r.mobile, width: 15 },
  { header: "Email", value: (r) => r.email, width: 28 },
  { header: "Reward", value: (r) => r.reward, format: "amount", width: 14 },
  { header: "Payout", value: (r) => r.payout, format: "amount", width: 14 },
  { header: "Date & Time (IST)", value: (r) => r.at, format: "date", width: 22 },
  { header: "City", value: (r) => r.city },
];

const COLUMNS: Column<HistoryRow>[] = [
  { header: "Serial ID", cell: (r) => r.serialID ?? NA },
  { header: "QR ID", className: "font-mono text-xs max-w-[150px] truncate", cell: (r) => <span title={r.qrID}>{r.qrID}</span> },
  {
    header: "QR Status",
    cell: (r) => (
      <span className={`text-xs font-semibold ${r.scanned ? "text-[#059669]" : "text-gray-500"}`}>
        {r.scanned ? "Scanned" : "Unscanned"}
      </span>
    ),
  },
  {
    header: "Transaction ID",
    className: "font-mono text-xs max-w-[150px] truncate",
    cell: (r) => <span title={r.transactionID ?? undefined}>{r.transactionID ?? NA}</span>,
  },
  { header: "Txn Status", cell: (r) => <StatusBadge status={r.status} /> },
  { header: "Customer", className: "whitespace-nowrap", cell: (r) => r.name ?? NA },
  { header: "Mobile", className: "font-mono text-xs", cell: (r) => r.mobile ?? NA },
  { header: "Email", cell: (r) => r.email ?? NA },
  { header: "Reward", className: "whitespace-nowrap", cell: (r) => rupees(r.reward) },
  { header: "Payout", className: "font-semibold text-[#064e3b] whitespace-nowrap", cell: (r) => rupees(r.payout) },
  { header: "Date & Time", className: "text-xs whitespace-nowrap", cell: (r) => dateTime(r.at) },
  { header: "City", cell: (r) => r.city ?? NA },
  {
    header: "Map",
    cell: (r) => (r.lat && r.lon ? <MapLink city="Map" lat={r.lat} lon={r.lon} /> : NA),
  },
];

const CampaignHistoryModal = ({ campaign, onClose }: { campaign: Campaign; onClose: () => void }) => {
  const [filters, setFilters] = useState({ search: "", show: "" });
  const applied = useDebounced(filters);
  const { isExporting, exportExcel } = useExcelExport();
  const isAdmin = localStorage.getItem("role") === "admin";
  const url = `${ALL_QRS_URL.GET_ALL_QRS}/${campaign._id}/history`;

  const load = useCallback(
    async (page: number, limit: number) => {
      const { data } = await api<{ data: { summary: Summary; total: number; items: HistoryRow[] } }>(
        "GET",
        url,
        { params: { ...cleanParams(applied), page, limit } }
      );
      return { items: data.items, total: data.total, extra: data.summary };
    },
    [url, applied]
  );
  const keyOf = (row: HistoryRow) => `${row.qrID} ${row.transactionID ?? ""}`;
  const list = useInfiniteList<HistoryRow, Summary>(load, keyOf);
  const summary = list.extra;
  const count = (value: number) => value.toLocaleString("en-IN");

  return (
    <Modal
      title={`Campaign history · ${campaign.orderId}`}
      subtitle={campaign.productName}
      width="max-w-6xl"
      onClose={onClose}
    >
      <div className="space-y-4 py-3">
        {summary && (
          <>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ["QRs generated", count(summary.generated)],
                ["Scanned", count(summary.scanned)],
                ["Unscanned", count(summary.unscanned)],
                ["Unique customers", count(summary.customers)],
                ["Transactions", count(summary.transactions)],
                ["Scanned amount", rupees(summary.scannedAmount)],
                ["Paid out", rupees(summary.payoutAmount)],
                ["Remaining reward", rupees(summary.remainingReward)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-[#f0f7f4] border border-[#e5ebe8] px-4 py-3">
                  <dt className="text-xs text-gray-500">{label}</dt>
                  <dd className="text-lg font-bold text-[#064e3b]">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-[#065f46]">Cities: </span>
              {summary.cities.map((c) => `${c.city} (${count(c.transactions)})`).join(", ") || NA}
            </p>
          </>
        )}
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Serial ID, transaction, customer, city..."
            aria-label="Search campaign history"
            className="dash-search-input flex-1 min-w-[220px] px-3 py-2.5 text-sm"
          />
          <select
            value={filters.show}
            onChange={(e) => setFilters({ ...filters, show: e.target.value })}
            aria-label="QR status"
            className="dash-search-input px-3 py-2.5 text-sm"
          >
            <option value="">All QRs</option>
            <option value="scanned">Scanned</option>
            <option value="unscanned">Unscanned</option>
          </select>
          {isAdmin && (
            <ExcelButton
              busy={isExporting}
              onClick={() =>
                exportExcel({
                  url: `${url}/export`,
                  params: cleanParams(filters),
                  fileName: `${campaign.orderId}_history.xlsx`,
                  noun: "history rows",
                  columns: EXPORT_COLUMNS,
                })
              }
            />
          )}
        </div>
        <div className="border border-[#e5ebe8] rounded-xl overflow-hidden">
          <ScrollTable
            list={list}
            columns={isAdmin ? COLUMNS : COLUMNS.filter((column) => column.header !== "Map")}
            rowKey={keyOf}
            noun="history rows"
            height="max-h-[50vh]"
          />
        </div>
      </div>
    </Modal>
  );
};

export default CampaignHistoryModal;
