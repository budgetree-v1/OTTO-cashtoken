import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeftRight, CheckCircle2, Clock, IndianRupee, Search, User } from "lucide-react";
import { TRANSACTION_URL } from "../apis/all-api";
import { DateFilter, ExcelButton, SelectFilter } from "../components/form";
import ScrollTable, { type Column, type Sort } from "../components/scroll-table";
import StatCards from "../components/stat-cards";
import StatusBadge from "../components/status-badge";
import { api, cleanParams } from "../utils/api";
import type { ExcelColumn } from "../utils/excel";
import { dateTime, NA, rupees } from "../utils/format";
import { useDebounced } from "../utils/use-debounced";
import { useExcelExport } from "../utils/use-excel-export";
import { useInfiniteList } from "../utils/use-infinite-list";
import { MapLink } from "./customers/shared";
import { EmailCell, type Transaction } from "./transaction/shared";
import UserTransactionModal from "./transaction/user-transaction-modal";

const NO_FILTERS = { search: "", campaign: "", city: "", status: "", mode: "", from: "", to: "" };
type Filters = typeof NO_FILTERS;

type SortKey =
  | "createdAt"
  | "transactionID"
  | "campaignCode"
  | "name"
  | "city"
  | "mode"
  | "amount"
  | "status"
  | "beforeWalletBalance"
  | "afterWalletBalance";

type Extra = {
  summary: { total: number; amount: number; paid: number; pending: number; failed: number };
  options: { cities: string[]; campaigns: { id: string; name: string }[] };
};

interface ExportRow {
  transactionID: string;
  campaignCode: string | null;
  qrID: string;
  serialID: string | null;
  name: string;
  email: string;
  phone: string;
  city: string | null;
  mode: string;
  amount: number;
  remarks: string;
  beforeWalletBalance: number;
  afterWalletBalance: number;
  status: string;
  failureReason: string | null;
  resolution: string | null;
  createdAt: string;
}

const mono = "font-mono text-xs max-w-[150px] truncate";
const money = "font-semibold text-[#064e3b] tabular-nums whitespace-nowrap";
/** Failures from before reasons were stored */
const NOT_RECORDED = "Reason not recorded";
const isUpi = (mode?: string) => mode?.toLowerCase() === "upi";

const COLUMNS: Column<Transaction, SortKey>[] = [
  { header: "S.No", cell: (_, index) => index + 1 },
  {
    header: "Transaction ID",
    sort: "transactionID",
    className: mono,
    cell: (t) => <span title={t.transactionID}>{t.transactionID}</span>,
  },
  {
    header: "Campaign Code",
    sort: "campaignCode",
    className: "whitespace-nowrap",
    cell: (t) => <span title={t.campaignName ?? undefined}>{t.campaignCode ?? NA}</span>,
  },
  { header: "QR ID", className: mono, cell: (t) => <span title={t.qrID}>{t.qrID}</span> },
  { header: "Serial ID", cell: (t) => t.qr.serialID ?? NA },
  { header: "Customer", sort: "name", className: "whitespace-nowrap", cell: (t) => t.name || NA },
  { header: "Email", cell: (t) => <EmailCell email={t.email} /> },
  { header: "Phone", className: "font-mono text-xs", cell: (t) => t.phone || NA },
  { header: "City", sort: "city", className: "whitespace-nowrap", cell: (t) => t.city ?? NA },
  { header: "Mode", sort: "mode", className: "uppercase", cell: (t) => t.mode || NA },
  {
    header: "Map",
    // Only admins receive the coordinates
    cell: (t) =>
      t.lattitude && t.longitude ? (
        <MapLink city="Map" lat={t.lattitude} lon={t.longitude} />
      ) : (
        NA
      ),
  },
  { header: "Amount", sort: "amount", className: money, cell: (t) => rupees(t.amount) },
  { header: "UPI ID", className: mono, cell: (t) => (isUpi(t.mode) && t.vpa ? t.vpa : NA) },
  { header: "Bene Bank Name", className: mono, cell: (t) => t.beneName || NA },
  { header: "Bene Acc", className: mono, cell: (t) => t.beneAcc || NA },
  { header: "Bene IFSC", className: mono, cell: (t) => t.beneIfsc || NA },
  {
    header: "Remarks",
    className: "max-w-[160px] truncate",
    cell: (t) => <span title={t.remarks}>{t.remarks || NA}</span>,
  },
  {
    header: "Before Bal.",
    sort: "beforeWalletBalance",
    className: money,
    cell: (t) => rupees(t.beforeWalletBalance),
  },
  {
    header: "After Bal.",
    sort: "afterWalletBalance",
    className: money,
    cell: (t) => rupees(t.afterWalletBalance),
  },
  { header: "Status", sort: "status", cell: (t) => <StatusBadge status={t.payoutStatus} /> },
  {
    header: "Failure Reason",
    className: "text-xs min-w-[190px] max-w-[260px]",
    // The server sends a resolution with every failed transaction
    cell: (t) =>
      t.resolution ? (
        <>
          <p className="text-red-700">{t.failureReason ?? NOT_RECORDED}</p>
          <p className="text-gray-500 mt-0.5">{t.resolution}</p>
        </>
      ) : (
        "–"
      ),
  },
  {
    header: "Created At",
    sort: "createdAt",
    className: "text-xs whitespace-nowrap",
    cell: (t) => dateTime(t.createdAt),
  },
];

/** The export API sends exactly these fields: no bank, UPI or coordinates. */
const EXPORT_COLUMNS: ExcelColumn<ExportRow>[] = [
  { header: "S.No", value: (_, index) => index + 1, format: "number", width: 7 },
  { header: "Transaction ID", value: (t) => t.transactionID, width: 44 },
  { header: "Campaign Code", value: (t) => t.campaignCode, width: 16 },
  { header: "QR ID", value: (t) => t.qrID, width: 38 },
  { header: "Serial ID", value: (t) => t.serialID, width: 15 },
  { header: "Customer Name", value: (t) => t.name, width: 24 },
  { header: "Email", value: (t) => t.email, width: 28 },
  { header: "Mobile Number", value: (t) => t.phone, width: 15 },
  { header: "City", value: (t) => t.city, width: 16 },
  { header: "Payment Mode", value: (t) => t.mode?.toUpperCase(), width: 14 },
  { header: "Amount", value: (t) => t.amount, format: "amount", width: 14 },
  { header: "Remarks", value: (t) => t.remarks, width: 28 },
  { header: "Balance Before", value: (t) => t.beforeWalletBalance, format: "amount" },
  { header: "Balance After", value: (t) => t.afterWalletBalance, format: "amount" },
  { header: "Status", value: (t) => t.status, width: 12 },
  {
    header: "Failure Reason",
    value: (t) => (t.resolution ? (t.failureReason ?? NOT_RECORDED) : ""),
    width: 32,
  },
  { header: "Resolution", value: (t) => t.resolution ?? "", width: 32 },
  { header: "Created At (IST)", value: (t) => t.createdAt, format: "date", width: 22 },
];

const toParams = (filters: Filters, sort: Sort<SortKey>) => ({
  ...cleanParams(filters),
  sortBy: sort.by,
  sortDir: sort.dir,
});

const TransactionHistory = () => {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ ...NO_FILTERS, status: params.get("status") ?? "" });
  const [sort, setSort] = useState<Sort<SortKey>>({ by: "createdAt", dir: "desc" });
  const [userModalOpen, setUserModalOpen] = useState(false);
  const { isExporting, exportExcel } = useExcelExport();
  const applied = useDebounced(filters);
  const isAdmin = localStorage.getItem("role") === "admin";
  const hasFilters = Object.values(filters).some((value) => value.trim());

  const load = useCallback(
    async (page: number, limit: number) => {
      const { transactions } = await api<{
        transactions: (Extra & { data: Transaction[]; metadata: { total: number }[] })[];
      }>("GET", TRANSACTION_URL.TRANSACTION_GET_URL, {
        params: { ...toParams(applied, sort), page, limit },
      });
      const [result] = transactions;
      return { items: result.data, total: result.metadata[0]?.total ?? 0, extra: result };
    },
    [applied, sort]
  );
  const list = useInfiniteList<Transaction, Extra>(load, (t) => t._id);
  const summary = list.extra?.summary;
  const options = list.extra?.options;
  const count = (value?: number) => (value ?? 0).toLocaleString("en-IN");
  const set = (key: keyof Filters) => (value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-5 pb-6">
      <StatCards
        cards={[
          { label: "Total Amount", value: rupees(summary?.amount ?? 0), icon: IndianRupee },
          { label: "Successful", value: count(summary?.paid), icon: CheckCircle2 },
          {
            label: "Pending / Failed",
            value: `${count(summary?.pending)} / ${count(summary?.failed)}`,
            icon: Clock,
          },
        ]}
      />

      <div className="dash-page-card overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-[#e5ebe8] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold text-[#064e3b]">Transaction History</h2>
                <span className="dash-badge text-[11px] font-semibold px-2.5 py-1 rounded-full">
                  {count(summary?.total)} records
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Search, filters and sorting cover every transaction
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 lg:shrink-0">
              <div className="relative sm:flex-1 lg:w-64 lg:flex-none">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#059669]" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(event) => set("search")(event.target.value)}
                  placeholder="Name, phone, city, txn ID..."
                  aria-label="Search transactions"
                  className="dash-search-input w-full pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => setUserModalOpen(true)}
                    className="flex items-center justify-center gap-2 border border-[#86efac] text-[#065f46] bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shrink-0"
                  >
                    <User size={16} />
                    Get User Data
                  </button>
                  <ExcelButton
                    busy={isExporting}
                    onClick={() =>
                      exportExcel({
                        url: TRANSACTION_URL.EXPORT_URL,
                        params: toParams(filters, sort),
                        fileName: "transaction_history.xlsx",
                        noun: "transactions",
                        columns: EXPORT_COLUMNS,
                      })
                    }
                  />
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <SelectFilter
              label="Campaign code"
              value={filters.campaign}
              onChange={set("campaign")}
              all="All campaigns"
              options={(options?.campaigns ?? []).map((c) => ({ value: c.id, label: c.name }))}
            />
            <SelectFilter
              label="City"
              value={filters.city}
              onChange={set("city")}
              all="All cities"
              options={(options?.cities ?? []).map((city) => ({ value: city, label: city }))}
            />
            <SelectFilter
              label="Status"
              value={filters.status}
              onChange={set("status")}
              all="All statuses"
              options={[
                { value: "paid", label: "Successful" },
                { value: "pending", label: "Pending" },
                { value: "failed", label: "Failed" },
              ]}
            />
            <SelectFilter
              label="Payment mode"
              value={filters.mode}
              onChange={set("mode")}
              all="All modes"
              options={[
                { value: "imps", label: "IMPS" },
                { value: "upi", label: "UPI" },
              ]}
            />
            <DateFilter label="From" value={filters.from} onChange={set("from")} />
            <DateFilter label="Until" value={filters.to} onChange={set("to")} />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => setFilters(NO_FILTERS)}
              className="text-sm font-semibold text-[#065f46] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        <ScrollTable
          list={list}
          columns={isAdmin ? COLUMNS : COLUMNS.filter((column) => column.header !== "Map")}
          rowKey={(t) => t._id}
          noun="transactions"
          sort={sort}
          onSort={setSort}
          empty={
            <>
              <ArrowLeftRight size={40} className="mx-auto text-emerald-200 mb-3" />
              {hasFilters
                ? "No transactions match these filters"
                : "Transactions appear here once payouts are made"}
            </>
          }
        />
      </div>

      {userModalOpen && <UserTransactionModal onClose={() => setUserModalOpen(false)} />}
    </div>
  );
};

export default TransactionHistory;
