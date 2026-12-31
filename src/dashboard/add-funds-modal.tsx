import { type FormEvent, useCallback, useEffect, useState } from "react";
import { FileText } from "lucide-react";
import toast from "react-hot-toast";
import { FUND_REQUESTS } from "../apis/all-api";
import { Field, inputClass } from "../components/form";
import Modal from "../components/modal";
import ScrollTable, { type Column } from "../components/scroll-table";
import StatusBadge from "../components/status-badge";
import { api, errorMessage } from "../utils/api";
import { axiosInstance } from "../utils/apiconnector";
import { dateTime, NA, rupees } from "../utils/format";
import { useDebounced } from "../utils/use-debounced";
import { useInfiniteList } from "../utils/use-infinite-list";
import Cookies from "js-cookie";

interface FundRequest {
  requestId: string;
  amount: number;
  /** Missing on requests from before it was asked for */
  method: Method | null;
  paymentDate: string;
  utr: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  /** Email address */
  requestedBy: string | null;
  isOwn: boolean;
  createdAt: string;
  history: {
    status: string;
    at: string;
    by: string | null;
    remarks?: string;
  }[];
}
const METHODS = ["UPI", "NEFT", "RTGS", "IMPS"] as const;
type Method = (typeof METHODS)[number];

/** Each is null until it is set up on the server */
interface PaymentOptions {
  bank: { accountName: string; accountNumber: string; ifsc: string; bankName: string } | null;
  upi: { id: string; name: string; qr: string } | null;
}
const canPayBy = (options: PaymentOptions, method: string) =>
  !!(method === "UPI" ? options.upi : options.bank);

const RECEIPT_MB = 5;
const EMPTY = { method: "", amount: "", paymentDate: "", utr: "", remarks: "" };
const today = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

const openReceipt = async (requestId: string) => {
  // Opened first: browsers block a window that appears after waiting
  const tab = window.open("", "_blank");
  try {
    const { data } = await axiosInstance.get<Blob>(`${FUND_REQUESTS.LIST}/${requestId}/receipt`, {
      headers: { Authorization: `Bearer ${Cookies.get("access_token")}` },
      responseType: "blob",
    });
    const url = URL.createObjectURL(data);
    if (tab) tab.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch {
    tab?.close();
    toast.error("The receipt could not be opened");
  }
};

/** Approve or reject one pending request. */
const Decide = ({ request, onDone }: { request: FundRequest; onDone: () => void }) => {
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const send = async (decision: "approve" | "reject") => {
    if (decision === "reject" && !remarks.trim()) {
      toast.error("Say why the request is rejected");
      return;
    }
    setBusy(true);
    try {
      await api("POST", `${FUND_REQUESTS.LIST}/${request.requestId}/${decision}`, {
        body: { remarks: remarks.trim() },
      });
      toast.success(
        decision === "approve"
          ? `${rupees(request.amount)} added to the wallet`
          : `${request.requestId} rejected`
      );
    } catch (error) {
      toast.error(errorMessage(error, "The decision could not be saved"));
    } finally {
      setBusy(false);
      // Someone else may have decided first: show how it stands now
      onDone();
    }
  };

  if (confirming) {
    return (
      <div className="min-w-[200px] text-xs">
        <p>Payment of {rupees(request.amount)} received in the bank?</p>
        <div className="flex gap-2 mt-1.5">
          <button type="button" disabled={busy} onClick={() => send("approve")} className="px-2.5 py-1.5 rounded-lg font-semibold text-white bg-[#059669] disabled:opacity-50">
            Yes, add to wallet
          </button>
          <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="px-2.5 py-1.5 rounded-lg font-semibold border border-[#e5ebe8]">
            Cancel
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="min-w-[200px]">
      <input
        type="text"
        value={remarks}
        maxLength={300}
        onChange={(event) => setRemarks(event.target.value)}
        placeholder="Remarks"
        aria-label={`Remarks for ${request.requestId}`}
        className="w-full px-2.5 py-1.5 mb-1.5 border border-[#d1e7dd] rounded-lg text-xs"
      />
      <div className="flex gap-2 text-xs">
        <button
          type="button"
          disabled={busy || request.isOwn}
          title={request.isOwn ? "Another admin has to approve your own request" : undefined}
          onClick={() => setConfirming(true)}
          className="px-2.5 py-1.5 rounded-lg font-semibold text-white bg-[#059669] disabled:opacity-40"
        >
          Approve
        </button>
        <button type="button" disabled={busy} onClick={() => send("reject")} className="px-2.5 py-1.5 rounded-lg font-semibold text-red-600 bg-red-50 disabled:opacity-40">
          Reject
        </button>
      </div>
      {request.isOwn && <p className="text-[11px] text-gray-400 mt-1">Another admin has to approve this</p>}
    </div>
  );
};

const Requests = ({ onDecided }: { onDecided: () => void }) => {
  const [filters, setFilters] = useState({ search: "", status: "" });
  const applied = useDebounced(filters);
  const load = useCallback(
    async (page: number, limit: number) => {
      const params: Record<string, string | number> = { page, limit, search: applied.search.trim() };
      if (applied.status) params.status = applied.status;
      const { data } = await api<{ data: { items: FundRequest[]; total: number } }>(
        "GET",
        FUND_REQUESTS.LIST,
        { params }
      );
      return data;
    },
    [applied]
  );
  const { reload, ...list } = useInfiniteList<FundRequest>(load, (request) => request.requestId);

  const columns: Column<FundRequest>[] = [
    {
      header: "Request ID",
      className: "whitespace-nowrap",
      cell: (r) => (
        <>
          <p className="font-mono text-xs font-semibold text-gray-800">{r.requestId}</p>
          <p className="text-[11px] text-gray-400">
            {dateTime(r.createdAt)} · {r.requestedBy ?? NA}
          </p>
        </>
      ),
    },
    { header: "Amount", className: "font-semibold text-[#064e3b] whitespace-nowrap", cell: (r) => rupees(r.amount) },
    { header: "Method", className: "whitespace-nowrap", cell: (r) => r.method ?? "Bank transfer" },
    { header: "Payment Date", className: "whitespace-nowrap", cell: (r) => r.paymentDate },
    { header: "UTR / Reference", className: "font-mono text-xs", cell: (r) => r.utr },
    {
      header: "Receipt",
      cell: (r) => (
        <button type="button" onClick={() => openReceipt(r.requestId)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#065f46] hover:underline">
          <FileText size={13} /> View
        </button>
      ),
    },
    { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      header: "History & Remarks",
      className: "min-w-[220px] text-xs",
      cell: (r) => (
        <ul className="space-y-1">
          {r.history.map((step) => (
            <li key={step.at}>
              <span className="font-semibold">{step.status === "PENDING" ? "Submitted" : step.status === "APPROVED" ? "Approved" : "Rejected"}</span>{" "}
              by {step.by ?? NA}, {dateTime(step.at)}
              {step.remarks && <span className="block text-gray-400">“{step.remarks}”</span>}
            </li>
          ))}
        </ul>
      ),
    },
    {
      header: "Decision",
      cell: (r) =>
        r.status === "PENDING" ? (
          <Decide
            request={r}
            onDone={() => {
              reload();
              onDecided();
            }}
          />
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="border border-[#e5ebe8] rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 p-4 border-b border-[#e5ebe8]">
        <h3 className="font-bold text-[#064e3b] mr-auto">Fund requests</h3>
        <input
          type="text"
          value={filters.search}
          onChange={(event) => setFilters({ ...filters, search: event.target.value })}
          placeholder="Request ID, UTR or email..."
          aria-label="Search fund requests"
          className="dash-search-input px-3 py-2 text-sm"
        />
        <select
          value={filters.status}
          onChange={(event) => setFilters({ ...filters, status: event.target.value })}
          aria-label="Request status"
          className="dash-search-input px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>
      <ScrollTable list={list} columns={columns} rowKey={(r) => r.requestId} noun="fund requests" height="max-h-[45vh]" />
    </div>
  );
};

type Props = { onClose: () => void; onBalanceChange: () => void };

const AddFundsModal = ({ onClose, onBalanceChange }: Props) => {
  // undefined: loading, null: could not be loaded
  const [options, setOptions] = useState<PaymentOptions | null | undefined>();
  const [form, setForm] = useState(EMPTY);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  /** Changes to show the list afresh, and to clear the file input */
  const [submitted, setSubmitted] = useState(0);

  useEffect(() => {
    api<{ data: PaymentOptions }>("GET", FUND_REQUESTS.PAYMENT_OPTIONS)
      .then(({ data }) => {
        setOptions(data);
        const method = METHODS.find((one) => canPayBy(data, one)) ?? "";
        setForm((current) => ({ ...current, method }));
      })
      .catch(() => {
        setOptions(null);
        toast.error("The payment options could not be loaded");
      });
  }, []);

  const set = (key: keyof typeof EMPTY, value: string) => setForm({ ...form, [key]: value });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem =
      !(Number(form.amount) > 0)
        ? "Enter the amount you paid"
        : !form.paymentDate
          ? "Enter the payment date"
          : !form.utr.trim()
            ? "Enter the UTR / reference number"
            : !receipt
              ? "Upload the payment receipt"
              : receipt.size > RECEIPT_MB * 1024 * 1024
                ? `The receipt must be ${RECEIPT_MB} MB or smaller`
                : "";
    setError(problem);
    if (problem) return;
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => value.trim() && body.append(key, value.trim()));
    body.append("receipt", receipt!);
    setSending(true);
    try {
      const { data } = await api<{ data: FundRequest }>("POST", FUND_REQUESTS.LIST, { body });
      toast.success(`Request ${data.requestId} sent for approval`);
      setForm({ ...EMPTY, method: form.method });
      setReceipt(null);
      setSubmitted((count) => count + 1);
    } catch (failure) {
      setError(errorMessage(failure, "The request could not be sent"));
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      title="Add Funds"
      subtitle="Pay by UPI or bank transfer, then send the payment details. The wallet is credited once another admin has checked the payment."
      width="max-w-6xl"
      onClose={onClose}
    >
      <div className="space-y-5 py-3">
        {options === undefined ? (
          <p className="py-6 text-center text-sm text-gray-500">Loading payment options...</p>
        ) : !options?.upi && !options?.bank ? (
          <p className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
            {options
              ? "The UPI ID and bank account for payments aren't set up on the server yet, so new requests are switched off."
              : "The payment options could not be loaded. Close this and try again."}{" "}
            Earlier requests are still shown below.
          </p>
        ) : (
          <div className="grid lg:grid-cols-[1fr_2fr] gap-5">
            <div className="rounded-xl bg-[#f0f7f4] border border-[#e5ebe8] p-4 text-sm self-start space-y-4">
              <fieldset>
                <legend className="text-xs font-semibold text-[#065f46] mb-1.5">
                  Payment Method<span className="text-red-600"> *</span>
                </legend>
                <div className="grid grid-cols-4 gap-1.5">
                  {METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      aria-pressed={form.method === method}
                      disabled={!canPayBy(options, method)}
                      title={canPayBy(options, method) ? undefined : "Not set up on the server yet"}
                      onClick={() => set("method", method)}
                      className={`py-2 rounded-lg border text-xs font-semibold disabled:opacity-40 ${
                        form.method === method
                          ? "bg-[#065f46] text-white border-[#065f46]"
                          : "bg-white border-[#d1e7dd] text-[#065f46] enabled:hover:bg-emerald-50"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </fieldset>
              {form.method === "UPI" && options.upi ? (
                <div className="text-center">
                  <p className="font-bold text-[#064e3b]">Scan with any UPI app</p>
                  <img
                    src={options.upi.qr}
                    alt={`UPI QR code of ${options.upi.name}`}
                    className="w-52 h-52 mx-auto my-3 rounded-xl border border-[#e5ebe8] bg-white"
                  />
                  <p className="font-semibold text-gray-800">{options.upi.name}</p>
                  <p className="text-xs text-gray-600 break-all select-all">{options.upi.id}</p>
                </div>
              ) : (
                options.bank && (
                  <dl className="space-y-3">
                    <p className="font-bold text-[#064e3b]">Pay to this account</p>
                    {[
                      ["Account holder", options.bank.accountName],
                      ["Account number", options.bank.accountNumber],
                      ["Bank", options.bank.bankName],
                      ["IFSC", options.bank.ifsc],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-xs text-gray-500">{label}</dt>
                        <dd className="font-semibold text-gray-800 break-all select-all">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )
              )}
            </div>
            <form onSubmit={submit} noValidate className="grid sm:grid-cols-2 gap-4">
              <Field label="Amount (₹)" required>
                <input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => set("amount", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Payment Date" required>
                <input type="date" max={today()} value={form.paymentDate} onChange={(e) => set("paymentDate", e.target.value)} className={inputClass} />
              </Field>
              <Field label="UTR / Reference Number" required hint={form.method === "UPI" ? "The 12-digit UPI reference number" : "Each payment can be sent once"}>
                <input type="text" value={form.utr} onChange={(e) => set("utr", e.target.value)} className={inputClass} />
              </Field>
              <Field label="Payment Receipt / Screenshot" required hint={`JPG, PNG or PDF, max ${RECEIPT_MB} MB`}>
                <input
                  key={submitted}
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
                  className={inputClass}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Remarks">
                  <input type="text" maxLength={300} value={form.remarks} onChange={(e) => set("remarks", e.target.value)} className={inputClass} />
                </Field>
              </div>
              <div className="sm:col-span-2 flex items-center justify-end gap-4">
                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={sending} className="dash-btn-primary px-6 py-2.5 text-sm disabled:opacity-50">
                  {sending ? "Sending..." : "Send for approval"}
                </button>
              </div>
            </form>
          </div>
        )}
        <Requests key={submitted} onDecided={onBalanceChange} />
      </div>
    </Modal>
  );
};

export default AddFundsModal;
