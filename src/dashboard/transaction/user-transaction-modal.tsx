import { useCallback, useState } from "react";
import { X, Search, User } from "lucide-react";
import toast from "react-hot-toast";
import { TRANSACTION_URL } from "../../apis/all-api";
import { inputClass } from "../../components/form";
import ScrollTable, { type Column } from "../../components/scroll-table";
import StatusBadge from "../../components/status-badge";
import { api, cleanParams } from "../../utils/api";
import { dateTime, NA, rupees } from "../../utils/format";
import { useInfiniteList } from "../../utils/use-infinite-list";
import { EmailCell, type Transaction } from "./shared";

interface UserTransactionModalProps {
  onClose: () => void;
}

const COLUMNS: Column<Transaction>[] = [
  {
    header: "Txn ID",
    className: "font-mono text-xs max-w-[160px] truncate",
    cell: (t) => <span title={t.transactionID}>{t.transactionID}</span>,
  },
  { header: "Campaign Code", className: "whitespace-nowrap", cell: (t) => t.campaignCode ?? NA },
  { header: "Name", cell: (t) => t.name || NA },
  { header: "Email", cell: (t) => <EmailCell email={t.email} /> },
  { header: "Phone", cell: (t) => t.phone || NA },
  { header: "City", cell: (t) => t.city ?? NA },
  {
    header: "Amount",
    className: "font-semibold text-[#064e3b] tabular-nums whitespace-nowrap",
    cell: (t) => rupees(t.amount),
  },
  { header: "Status", cell: (t) => <StatusBadge status={t.payoutStatus} /> },
  {
    header: "Created At",
    className: "text-xs whitespace-nowrap",
    cell: (t) => dateTime(t.createdAt),
  },
];

const Results = ({ who }: { who: Record<string, string> }) => {
  const load = useCallback(
    async (page: number, limit: number) => {
      const { transactions } = await api<{
        transactions: { data: Transaction[]; metadata: { total: number }[] }[];
      }>("GET", TRANSACTION_URL.GET_BY_USER_URL, { params: { ...who, page, limit } });
      const [result] = transactions;
      return { items: result.data, total: result.metadata[0]?.total ?? 0 };
    },
    [who]
  );
  const list = useInfiniteList(load, (t) => t._id);
  return (
    <ScrollTable
      list={list}
      columns={COLUMNS}
      rowKey={(t) => t._id}
      noun="transactions"
      height="max-h-[50vh]"
      empty="No transactions found. Try different details"
    />
  );
};

export default function UserTransactionModal({ onClose }: UserTransactionModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [who, setWho] = useState<Record<string, string> | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = cleanParams({ name, email, phone });
    if (Object.keys(entered).length === 0) {
      toast.error("Enter at least one of name, email, or phone");
      return;
    }
    setWho(entered);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#e5ebe8] w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[#064e3b] to-[#059669]" />

        <div className="p-6 border-b border-[#e5ebe8] shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <User size={20} className="text-[#064e3b]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#064e3b]">Get User Data</h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  Search transactions by name, email, or phone
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition p-1"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSearch} className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name (e.g. Rajat)"
              className={inputClass}
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (e.g. rajat@example.com)"
              className={inputClass}
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="Phone (e.g. 9876543210)"
              className={inputClass}
            />
            <button
              type="submit"
              className="sm:col-span-3 dash-btn-primary flex items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-60"
            >
              <Search size={16} />
              Search Transactions
            </button>
          </form>
        </div>

        {who ? (
          <Results who={who} />
        ) : (
          <p className="py-16 text-center text-sm text-gray-400">
            Enter user details and search to view transactions
          </p>
        )}
      </div>
    </div>
  );
}
