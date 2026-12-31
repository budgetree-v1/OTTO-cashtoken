import Cookies from "js-cookie";
import { EditIcon, PlusIcon, Trash } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import AddBankAccount from "./bank_account_comp/add_bank";
import { BANK_ACCOUNT_API } from "../apis/all-api";
import { apiconnector } from "../utils/apiconnector";
import DeleteModal from "./Delete_modal/deletemodal";
import { CgExport } from "react-icons/cg";
import PremiumLoader from "../components/premium-loader";
import {
  Search,
  Landmark,
  ShieldCheck,
  ShieldX,
  CreditCard,
} from "lucide-react";

interface BankAccountRow {
  accountHolderName: string;
  accountNumber: string;
  phoneNumber: string;
  isVerified: string;
  ifsc: string;
  _id: string;
}

const columns = [
  { header: "Account Holder Name", accessor: "accountHolderName" },
  { header: "Account Number", accessor: "accountNumber" },
  { header: "Phone Number", accessor: "phoneNumber" },
  { header: "IFSC code", accessor: "ifsc" },
  { header: "Verified", accessor: "isVerified" },
];

const parseBankResponse = (response: any): BankAccountRow[] => {
  const data = response?.data?.data?.response?.[0]?.data;
  return Array.isArray(data) ? data : [];
};

const isVerified = (value: string | boolean) => value === "true" || value === true;

const maskAccount = (num: string) => {
  if (!num || num.length < 4) return num;
  return `•••• ${num.slice(-4)}`;
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const BankAccount = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const token = Cookies.get("access_token");
  const [allAccounts, setAllAccounts] = useState<BankAccountRow[]>([]);
  const { GET_DETAILS, DELETE_BANK_ACCOUNT } = BANK_ACCOUNT_API;
  const [edit, setEdit] = useState<BankAccountRow | null>(null);
  const [accountId, setAccountId] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const role = localStorage.getItem("role");

  const getBankAccount = async () => {
    setLoading(true);
    try {
      const response = await apiconnector<any>(
        "GET",
        `${GET_DETAILS}?limit=10000&page=1`,
        {},
        { Authorization: `Bearer ${token}` }
      );
      setAllAccounts(parseBankResponse(response));
    } catch (error) {
      console.log(error);
      setAllAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getBankAccount();
  }, []);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allAccounts;
    return allAccounts.filter(
      (row) =>
        row.accountHolderName?.toLowerCase().includes(q) ||
        row.accountNumber?.toLowerCase().includes(q) ||
        row.phoneNumber?.toLowerCase().includes(q) ||
        row.ifsc?.toLowerCase().includes(q)
    );
  }, [allAccounts, search]);

  const stats = useMemo(() => {
    const verified = filteredAccounts.filter((a) => isVerified(a.isVerified)).length;
    const notVerified = filteredAccounts.length - verified;
    return { total: filteredAccounts.length, verified, notVerified };
  }, [filteredAccounts]);

  const handleDelete = async () => {
    const toastId = toast.loading("Deleting account...");
    try {
      const response = await apiconnector<any>(
        "DELETE",
        `${DELETE_BANK_ACCOUNT}/${id}`,
        {},
        { Authorization: `Bearer ${token}` }
      );
      if (response.data.status) {
        toast.success("Bank account deleted successfully!");
        getBankAccount();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.log(error);
    }
    toast.dismiss(toastId);
    setConfirmDelete(false);
    setId(null);
  };

  const handleExportCSV = () => {
    const headers = columns.map((c) => c.header);
    const accessors = columns.map((c) => c.accessor);
    const csvRows = [
      headers.join(","),
      ...filteredAccounts.map((row) =>
        accessors
          .map((accessor) => {
            const value = row[accessor as keyof BankAccountRow];
            return `"${value ?? ""}"`;
          })
          .join(",")
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "bank_accounts.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openAddModal = () => {
    setEdit(null);
    setAccountId("");
    setModalOpen(true);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Total Accounts",
            value: stats.total,
            icon: Landmark,
            accent: "from-[#064e3b] to-[#065f46]",
          },
          {
            label: "Verified",
            value: stats.verified,
            icon: ShieldCheck,
            accent: "from-[#047857] to-[#059669]",
          },
          {
            label: "Not Verified",
            value: stats.notVerified,
            icon: ShieldX,
            accent: "from-[#065f46] to-[#10b981]",
          },
        ].map((item) => (
          <div key={item.label} className="dash-stat-card p-5 flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-xl bg-gradient-to-br ${item.accent} flex items-center justify-center shadow-md shadow-emerald-900/10`}
            >
              <item.icon size={22} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                {item.label}
              </p>
              <p className="text-2xl font-bold text-[#064e3b]">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main card */}
      <div className="dash-page-card overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-[#e5ebe8]">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold text-[#064e3b]">
                  Fund Source
                </h2>
                <span className="dash-badge text-[11px] font-semibold px-2.5 py-1 rounded-full">
                  {filteredAccounts.length} account{filteredAccounts.length !== 1 ? "s" : ""}
                  {search.trim() ? " found" : ""}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Manage bank accounts for wallet payouts
              </p>
            </div>
            {role === "admin" && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="flex items-center justify-center gap-2 border border-[#86efac] text-[#065f46] bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shrink-0"
              >
                <CgExport size={16} />
                Export CSV
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#059669]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, account, phone or IFSC..."
                className="dash-search-input w-full pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="dash-btn-primary flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0"
            >
              <PlusIcon size={16} />
              Add Bank Account
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="relative overflow-auto max-h-[70vh]">
          {loading && (
            <PremiumLoader
              variant="full"
              message="Loading bank accounts"
              submessage="Fetching your fund source details..."
              size="md"
            />
          )}

          <div className="min-w-[800px]">
            <div className="sticky top-0 z-10 grid grid-cols-12 bg-[#f0f7f4] text-[#065f46] text-[11px] font-semibold uppercase tracking-wider px-4 py-3.5 gap-3 border-b border-[#e5ebe8]">
              <div className="col-span-3">Account Holder</div>
              <div className="col-span-2">Account No.</div>
              <div className="col-span-2">Phone</div>
              <div className="col-span-2">IFSC</div>
              <div className="col-span-1">Status</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            {!loading && filteredAccounts.length === 0 ? (
              <div className="py-20 text-center">
                <CreditCard size={40} className="mx-auto text-emerald-200 mb-3" />
                <p className="text-sm font-semibold text-gray-500">No bank accounts found</p>
                <p className="text-xs text-gray-400 mt-1">
                  {search ? "Try a different search term" : "Add your first bank account"}
                </p>
                {!search && (
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="dash-btn-primary mt-4 px-5 py-2.5 text-sm inline-flex items-center gap-2"
                  >
                    <PlusIcon size={14} />
                    Add Bank Account
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#eef2f0]">
                {!loading &&
                  filteredAccounts.map((row) => (
                    <div
                      key={row._id}
                      className="grid grid-cols-12 px-4 py-3.5 items-center gap-3 hover:bg-[#f8faf9] transition-colors group even:bg-[#fafcfb]"
                    >
                      <div className="col-span-3 flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 text-[#065f46] flex items-center justify-center text-xs font-bold shrink-0">
                          {getInitials(row.accountHolderName)}
                        </div>
                        <span className="text-sm font-semibold text-gray-800 truncate">
                          {row.accountHolderName}
                        </span>
                      </div>
                      <div
                        className="col-span-2 text-sm font-mono text-gray-600 truncate"
                        title={row.accountNumber}
                      >
                        {maskAccount(row.accountNumber)}
                      </div>
                      <div className="col-span-2 text-sm text-gray-600 truncate">
                        {row.phoneNumber}
                      </div>
                      <div className="col-span-2">
                        <span className="inline-block text-xs font-mono font-semibold text-[#065f46] bg-emerald-50 border border-[#bbf7d0] px-2 py-1 rounded-lg uppercase">
                          {row.ifsc}
                        </span>
                      </div>
                      <div className="col-span-1">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-1 rounded-lg border whitespace-nowrap ${
                            isVerified(row.isVerified)
                              ? "bg-emerald-50 text-[#065f46] border-[#86efac]"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          {isVerified(row.isVerified) ? "Verified" : "Pending"}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setModalOpen(true);
                            setEdit(row);
                            setAccountId(row._id);
                          }}
                          className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#065f46] transition-colors"
                          title="Edit"
                        >
                          <EditIcon size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelete(true);
                            setId(row._id);
                          }}
                          className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                          title="Delete"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {modalOpen && (
        <AddBankAccount
          setModalOpen={setModalOpen}
          getBankAccount={getBankAccount}
          edit={edit}
          account_id={accountId}
          setedit={setEdit}
        />
      )}
      {confirmDelete && (
        <DeleteModal
          setid={setId}
          handler={handleDelete}
          onClose={() => {
            setConfirmDelete(false);
            setId(null);
          }}
        />
      )}
    </div>
  );
};

export default BankAccount;
