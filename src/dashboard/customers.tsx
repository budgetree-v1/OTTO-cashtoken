import { useCallback, useState } from "react";
import { ArrowLeftRight, IndianRupee, Search, Users } from "lucide-react";
import { CUSTOMERS } from "../apis/all-api";
import { ExcelButton } from "../components/form";
import ScrollTable, { type Column, type Sort } from "../components/scroll-table";
import { api, cleanParams } from "../utils/api";
import type { ExcelColumn } from "../utils/excel";
import { dateTime, NA, rupees } from "../utils/format";
import { useDebounced } from "../utils/use-debounced";
import { useExcelExport } from "../utils/use-excel-export";
import { useInfiniteList } from "../utils/use-infinite-list";
import CustomerHistoryModal from "./customers/customer-history-modal";
import { type Customer, namedCities } from "./customers/shared";

const NO_FILTERS = {
  search: "",
  city: "",
  campaign: "",
  from: "",
  to: "",
  minScans: "",
  maxScans: "",
  minAmount: "",
  maxAmount: "",
};
type Filters = typeof NO_FILTERS;

type SortKey =
  | "name"
  | "city"
  | "scans"
  | "transactions"
  | "scannedValue"
  | "amountPaid"
  | "firstScanAt"
  | "lastScanAt";

/** The export API sends no coordinates or QR codes. */
const EXCEL_COLUMNS: ExcelColumn<Customer>[] = [
  { header: "Customer Name", value: (c) => c.name, width: 24 },
  { header: "Mobile Number", value: (c) => c.mobile },
  { header: "Email", value: (c) => c.email, width: 28 },
  { header: "Total QR Scans", value: (c) => c.scans, format: "number" },
  { header: "Total Transactions", value: (c) => c.transactions, format: "number" },
  { header: "Total Scanned Value", value: (c) => c.scannedValue, format: "amount", width: 22 },
  { header: "Amount Paid", value: (c) => c.amountPaid, format: "amount" },
  { header: "Cities", value: (c) => c.cities.join(", "), width: 30 },
  { header: "Campaigns", value: (c) => c.campaigns.join(", "), width: 40 },
  { header: "First Scan (IST)", value: (c) => c.firstScanAt, format: "date", width: 22 },
  { header: "Last Scan (IST)", value: (c) => c.lastScanAt, format: "date", width: 22 },
];

const toParams = (filters: Filters, sort: Sort<SortKey>) => ({
  ...cleanParams(filters),
  sortBy: sort.by,
  sortDir: sort.dir,
});

type Extra = {
  summary: { customers: number; amountPaid: number; transactions: number };
  /** Transactions no customer is linked to */
  withoutMobile: number;
  options: { cities: string[]; campaigns: { id: string; name: string }[] };
};

const countLink = (count: number) => (
  <span className="font-bold text-[#065f46] underline decoration-dotted underline-offset-4">{count}</span>
);

const fieldClass = "dash-search-input w-full px-3 py-2 text-sm";
const labelClass = "block text-[11px] font-semibold text-gray-500 mb-1";

const Customers = () => {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState<Sort<SortKey>>({ by: "lastScanAt", dir: "desc" });
  const [selected, setSelected] = useState<Customer | null>(null);
  const { isExporting, exportExcel } = useExcelExport();
  const applied = useDebounced(filters);
  const closeHistory = useCallback(() => setSelected(null), []);
  const isAdmin = localStorage.getItem("role") === "admin";
  const hasFilters = Object.values(filters).some((value) => value.trim());

  const load = useCallback(
    async (page: number, limit: number) => {
      const { data } = await api<{ data: Extra & { items: Customer[]; total: number } }>(
        "GET",
        CUSTOMERS.LIST,
        { params: { ...toParams(applied, sort), page, limit } }
      );
      return { items: data.items, total: data.total, extra: data };
    },
    [applied, sort]
  );
  const list = useInfiniteList<Customer, Extra>(load, (customer) => customer.id);
  const failed = list.failed && list.items.length === 0;
  const data: Extra = list.extra ?? {
    summary: { customers: 0, amountPaid: 0, transactions: 0 },
    withoutMobile: 0,
    options: { cities: [], campaigns: [] },
  };

  const setFilter = (key: keyof Filters, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const open = (customer: Customer) => () => setSelected(customer);
  const columns: Column<Customer, SortKey>[] = [
    { header: "S.No", cell: (_, index) => index + 1 },
    {
      header: "Customer",
      sort: "name",
      className: "whitespace-nowrap",
      cell: (c) => (
        <button type="button" onClick={open(c)} className="font-semibold text-[#065f46] hover:underline">
          {c.name ?? NA}
        </button>
      ),
    },
    { header: "Mobile", className: "font-mono text-xs", cell: (c) => c.mobile },
    {
      header: "Email",
      cell: (c) => (
        <span title={c.email ?? undefined} className="block max-w-[160px] truncate">
          {c.email ?? NA}
        </span>
      ),
    },
    {
      header: "QR Scans",
      sort: "scans",
      cell: (c) => (
        <button
          type="button"
          onClick={open(c)}
          aria-label={`${c.scans} QR scans, show history`}
        >
          {countLink(c.scans)}
        </button>
      ),
    },
    { header: "Transactions", sort: "transactions", cell: (c) => c.transactions },
    {
      header: "Scanned Value",
      sort: "scannedValue",
      className: "tabular-nums whitespace-nowrap",
      cell: (c) => rupees(c.scannedValue),
    },
    {
      header: "Amount Paid",
      sort: "amountPaid",
      className: "font-semibold text-[#064e3b] tabular-nums whitespace-nowrap",
      cell: (c) => rupees(c.amountPaid),
    },
    {
      header: "Cities",
      sort: "city",
      className: "whitespace-nowrap",
      cell: (c) => (
        <button
          type="button"
          onClick={open(c)}
          title={c.cities.join(", ")}
          className="text-left text-[#065f46] hover:underline"
        >
          {namedCities(c).length > 1 ? countLink(namedCities(c).length) : c.cities[0]}
        </button>
      ),
    },
    {
      header: "First Scan",
      sort: "firstScanAt",
      className: "text-xs min-w-[105px]",
      cell: (c) => dateTime(c.firstScanAt),
    },
    {
      header: "Last Scan",
      sort: "lastScanAt",
      className: "text-xs min-w-[105px]",
      cell: (c) => dateTime(c.lastScanAt),
    },
  ];

  const cards = [
    { label: "Customer Count", value: data.summary.customers.toLocaleString("en-IN"), icon: Users },
    { label: "Total Amount Disbursed", value: rupees(data.summary.amountPaid), icon: IndianRupee },
    { label: "Total Transactions", value: data.summary.transactions.toLocaleString("en-IN"), icon: ArrowLeftRight },
  ];

  const textFilter = (key: keyof Filters, label: string, type: "date" | "number") => (
    <label key={key}>
      <span className={labelClass}>{label}</span>
      <input
        type={type}
        min={type === "number" ? 0 : undefined}
        value={filters[key]}
        onChange={(event) => setFilter(key, event.target.value)}
        className={fieldClass}
      />
    </label>
  );

  return (
    <div className="space-y-5 pb-6">
      <div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {cards.map((card) => (
            <div key={card.label} className="dash-stat-card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#064e3b] to-[#059669] flex items-center justify-center shrink-0">
                <card.icon size={20} className="text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{card.label}</p>
                <p className="text-xl font-bold text-[#064e3b] truncate">{failed ? NA : card.value}</p>
              </div>
            </div>
          ))}
        </div>
        {!failed && (hasFilters || data.withoutMobile > 0) && (
          <p className="text-xs text-gray-500 mt-2">
            {hasFilters
              ? "Lifetime totals of the customers matching your filters."
              : `${data.withoutMobile} more ${data.withoutMobile === 1 ? "transaction has" : "transactions have"} no valid mobile number, so no customer is linked.`}
          </p>
        )}
      </div>

      <div className="dash-page-card overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-[#e5ebe8] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#064e3b]">Customers</h2>
              <p className="text-sm text-gray-500 mt-1">
                One mobile number is one customer. Click a customer for cities, campaigns and every scan.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 lg:shrink-0">
              <div className="relative sm:flex-1 lg:w-72 lg:flex-none">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#059669]" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(event) => setFilter("search", event.target.value)}
                  placeholder={isAdmin ? "Search name, phone or email..." : "Name, email or full phone..."}
                  aria-label="Search customers"
                  className="dash-search-input w-full pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
              {isAdmin && (
                <ExcelButton
                  busy={isExporting}
                  onClick={() =>
                    exportExcel({
                      url: CUSTOMERS.EXPORT,
                      params: toParams(filters, sort),
                      fileName: "customers.xlsx",
                      noun: "customers",
                      columns: EXCEL_COLUMNS,
                    })
                  }
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <label>
              <span className={labelClass}>City</span>
              <select
                value={filters.city}
                onChange={(event) => setFilter("city", event.target.value)}
                className={fieldClass}
              >
                <option value="">All cities</option>
                {data.options.cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelClass}>Campaign code</span>
              <select
                value={filters.campaign}
                onChange={(event) => setFilter("campaign", event.target.value)}
                className={fieldClass}
              >
                <option value="">All campaigns</option>
                {data.options.campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.name}
                  </option>
                ))}
              </select>
            </label>
            {textFilter("from", "Scanned from", "date")}
            {textFilter("to", "Scanned until", "date")}
            {textFilter("minScans", "Min. QR scans", "number")}
            {textFilter("maxScans", "Max. QR scans", "number")}
            {textFilter("minAmount", "Min. amount paid (₹)", "number")}
            {textFilter("maxAmount", "Max. amount paid (₹)", "number")}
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
          columns={columns}
          rowKey={(customer) => customer.id}
          noun="customers"
          sort={sort}
          onSort={setSort}
          empty={hasFilters ? "No customers match these filters" : "Customers appear here once they scan a QR code"}
        />
      </div>

      {selected && (
        <CustomerHistoryModal
          customer={selected}
          campaign={data.options.campaigns.find((campaign) => campaign.id === applied.campaign)}
          showMap={isAdmin}
          onClose={closeHistory}
        />
      )}
    </div>
  );
};

export default Customers;
