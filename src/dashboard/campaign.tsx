import { useCallback, useState } from "react";
import {
  CheckCircle2,
  EyeIcon,
  History,
  IndianRupee,
  Mail,
  Package,
  Pencil,
  PlusIcon,
  Search,
  Wand2,
} from "lucide-react";
import toast from "react-hot-toast";
import { ALL_QRS_URL } from "../apis/all-api";
import { DateFilter, ExcelButton, SelectFilter } from "../components/form";
import ScrollTable, { type Column, type Sort } from "../components/scroll-table";
import StatCards from "../components/stat-cards";
import StatusBadge from "../components/status-badge";
import Toggle from "../components/toggle";
import { api, cleanParams, errorMessage } from "../utils/api";
import type { ExcelColumn } from "../utils/excel";
import { dateTime, NA, rupees } from "../utils/format";
import { announceQrStatusChange } from "../utils/qr-status-events";
import { useDebounced } from "../utils/use-debounced";
import { useExcelExport } from "../utils/use-excel-export";
import { useInfiniteList } from "../utils/use-infinite-list";
import CampaignHistoryModal from "./campaign/campaign-history-modal";
import CampaignModal from "./campaign/campaign-modal";
import CampaignDataModel from "./campaign/campain-data-model";
import EditCampaignModal from "./campaign/edit-campaign-modal";
import { type Campaign, isRandom, rewardLabel } from "./campaign/shared";

const NO_FILTERS = { search: "", status: "", rewardType: "", from: "", to: "" };
type Filters = typeof NO_FILTERS;
type SortKey =
  | "createdAt"
  | "orderId"
  | "productName"
  | "baseAmount"
  | "quantity"
  | "qrAmount"
  | "totalCharge";
type Summary = {
  count: number;
  quantity: number;
  qrAmount: number;
  active: number;
  processed: number;
};
type Dialog = { type: "view" | "edit" | "history"; campaign: Campaign } | { type: "create" };

const EXPORT_COLUMNS: ExcelColumn<Campaign>[] = [
  { header: "S.No", value: (_, index) => index + 1, format: "number", width: 7 },
  { header: "Campaign Code", value: (c) => c.orderId },
  { header: "Product", value: (c) => c.productName, width: 28 },
  { header: "Cashback Type", value: (c) => (isRandom(c) ? "Random" : "Fixed") },
  { header: "Quantity", value: (c) => c.quantity, format: "number", width: 12 },
  { header: "Amount per QR (max. if random)", value: (c) => c.baseAmount, format: "amount", width: 30 },
  { header: "Total QR Amount", value: (c) => c.qrAmount, format: "amount" },
  { header: "Platform Fee", value: (c) => c.qrCharge, format: "amount" },
  { header: "GST", value: (c) => c.gstCharges, format: "amount" },
  { header: "Total Charges", value: (c) => c.totalCharge, format: "amount" },
  { header: "Active", value: (c) => (c.isActive ? "Yes" : "No"), width: 10 },
  { header: "Status", value: (c) => (c.processed ? "Done" : "Processing"), width: 12 },
  { header: "Created At (IST)", value: (c) => c.createdAt, format: "date", width: 22 },
];

const toParams = (filters: Filters, sort: Sort<SortKey>) => ({
  ...cleanParams(filters),
  sortBy: sort.by,
  sortDir: sort.dir,
});

const actionClass =
  "flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-[#065f46] bg-emerald-50 hover:bg-emerald-100 border border-[#bbf7d0] transition";

const CampaignPage = () => {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState<Sort<SortKey>>({ by: "createdAt", dir: "desc" });
  const { isExporting, exportExcel } = useExcelExport();
  const applied = useDebounced(filters);
  const close = useCallback(() => setDialog(null), []);
  const isAdmin = localStorage.getItem("role") === "admin";
  const hasFilters = Object.values(filters).some((value) => value.trim());

  const load = useCallback(
    async (page: number, limit: number) => {
      const { orders } = await api<{
        orders: { data: Campaign[]; metadata: { total: number }[]; summary: Summary[] }[];
      }>("GET", ALL_QRS_URL.GET_ALL_QRS, { params: { ...toParams(applied, sort), page, limit } });
      const [result] = orders;
      return {
        items: result.data,
        total: result.metadata[0]?.total ?? 0,
        extra: result.summary[0],
      };
    },
    [applied, sort]
  );
  const { reload, ...list } = useInfiniteList<Campaign, Summary>(load, (c) => c._id);
  const summary = list.extra ?? { count: 0, quantity: 0, qrAmount: 0, active: 0, processed: 0 };
  const count = (value: number) => value.toLocaleString("en-IN");
  const set = (key: keyof Filters) => (value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const toggleActive = async (campaign: Campaign) => {
    try {
      await api("PATCH", `${ALL_QRS_URL.DEACTIVATE_ALL_QRS}${campaign._id}`);
      toast.success(`${campaign.orderId} is now ${campaign.isActive ? "inactive" : "active"}`);
      announceQrStatusChange();
      reload();
    } catch (error) {
      toast.error(errorMessage(error, "The status could not be changed"));
    }
  };

  const mailCodes = async (campaign: Campaign) => {
    const toastId = toast.loading("Sending Mail...");
    try {
      await api("POST", ALL_QRS_URL.SEND_TO_MAIL_QR, { params: { orderId: campaign._id } });
      toast.success("Mail sent successfully!", { id: toastId });
    } catch (error) {
      toast.error(errorMessage(error, "The mail could not be sent"), { id: toastId });
    }
  };

  const columns: Column<Campaign, SortKey>[] = [
    { header: "S.No", cell: (_, index) => index + 1 },
    {
      header: "Campaign Code",
      sort: "orderId",
      className: "font-mono text-xs font-semibold text-gray-800 whitespace-nowrap",
      cell: (c) => c.orderId,
    },
    { header: "Product", sort: "productName", className: "min-w-[140px]", cell: (c) => c.productName ?? NA },
    { header: "Qty", sort: "quantity", className: "tabular-nums", cell: (c) => count(c.quantity) },
    {
      header: "Amount per QR",
      sort: "baseAmount",
      className: "font-semibold text-[#064e3b] tabular-nums whitespace-nowrap",
      cell: rewardLabel,
    },
    { header: "Total QR Amount", sort: "qrAmount", className: "tabular-nums whitespace-nowrap", cell: (c) => rupees(c.qrAmount) },
    { header: "Total Charges", sort: "totalCharge", className: "tabular-nums whitespace-nowrap", cell: (c) => rupees(c.totalCharge) },
    { header: "Created", sort: "createdAt", className: "text-xs whitespace-nowrap", cell: (c) => dateTime(c.createdAt) },
    { header: "Status", cell: (c) => <StatusBadge status={c.processed === false ? "PROCESSING" : "DONE"} /> },
    {
      header: "Actions",
      cell: (campaign) => (
        <div className="flex items-center gap-1.5">
          <button type="button" className={actionClass} onClick={() => setDialog({ type: "history", campaign })}>
            <History size={14} /> History
          </button>
          <button
            type="button"
            title="View"
            aria-label={`View ${campaign.orderId}`}
            className={actionClass}
            onClick={() => setDialog({ type: "view", campaign })}
          >
            <EyeIcon size={14} />
          </button>
          <button
            type="button"
            title="Edit"
            aria-label={`Edit ${campaign.orderId}`}
            className={actionClass}
            onClick={() => setDialog({ type: "edit", campaign })}
          >
            <Pencil size={14} />
          </button>
          <Toggle on={campaign.isActive} label={`${campaign.orderId} active`} onChange={() => toggleActive(campaign)} />
          {isAdmin && (
            <button
              type="button"
              onClick={() => mailCodes(campaign)}
              title="Export to Email"
              aria-label={`Email the QR codes of ${campaign.orderId}`}
              className="p-1.5 rounded-lg text-gray-500 hover:text-[#065f46] hover:bg-emerald-50 transition"
            >
              <Mail size={16} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-6">
      <StatCards
        cards={[
          { label: "Campaigns", value: count(summary.count), icon: Wand2 },
          { label: "Total QR Amount", value: rupees(summary.qrAmount), icon: IndianRupee },
          { label: "Total Quantity", value: count(summary.quantity), icon: Package },
          { label: "Active / Done", value: `${count(summary.active)} / ${count(summary.processed)}`, icon: CheckCircle2 },
        ]}
      />

      <div className="dash-page-card overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-[#e5ebe8] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#064e3b]">Campaigns</h2>
              <p className="text-sm text-gray-500 mt-1">Search, filters and sorting cover every campaign</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 lg:shrink-0">
              <div className="relative sm:flex-1 lg:w-72 lg:flex-none">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#059669]" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => set("search")(e.target.value)}
                  placeholder="Code, product or description..."
                  aria-label="Search campaigns"
                  className="dash-search-input w-full pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
              {isAdmin && (
                <ExcelButton
                  busy={isExporting}
                  onClick={() =>
                    exportExcel({
                      url: ALL_QRS_URL.EXPORT_CAMPAIGNS,
                      params: toParams(filters, sort),
                      fileName: "campaigns.xlsx",
                      noun: "campaigns",
                      columns: EXPORT_COLUMNS,
                    })
                  }
                />
              )}
              <button
                type="button"
                onClick={() => setDialog({ type: "create" })}
                className="dash-btn-primary flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0"
              >
                <PlusIcon size={16} />
                Create Campaign
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <SelectFilter
              label="Status"
              value={filters.status}
              onChange={set("status")}
              all="All statuses"
              options={[
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
              ]}
            />
            <SelectFilter
              label="Cashback type"
              value={filters.rewardType}
              onChange={set("rewardType")}
              all="All types"
              options={[
                { value: "fixed", label: "Fixed" },
                { value: "random", label: "Random" },
              ]}
            />
            <DateFilter label="Created from" value={filters.from} onChange={set("from")} />
            <DateFilter label="Created until" value={filters.to} onChange={set("to")} />
          </div>
          {hasFilters && (
            <button type="button" onClick={() => setFilters(NO_FILTERS)} className="text-sm font-semibold text-[#065f46] hover:underline">
              Clear filters
            </button>
          )}
        </div>
        <ScrollTable
          list={list}
          columns={columns}
          rowKey={(c) => c._id}
          noun="campaigns"
          sort={sort}
          onSort={setSort}
          empty={hasFilters ? "No campaigns match these filters" : "Create your first campaign to get started"}
        />
      </div>

      {dialog?.type === "create" && <CampaignModal onClose={close} onCreated={reload} />}
      {dialog?.type === "edit" && (
        <EditCampaignModal campaign={dialog.campaign} onClose={close} onSaved={reload} />
      )}
      {dialog?.type === "history" && <CampaignHistoryModal campaign={dialog.campaign} onClose={close} />}
      {dialog?.type === "view" && (
        <CampaignDataModel
          orderId={dialog.campaign._id}
          setOrderModal={close}
          campaignData={dialog.campaign}
        />
      )}
    </div>
  );
};

export default CampaignPage;
