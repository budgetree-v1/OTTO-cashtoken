import { useCallback, useState } from "react";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { Search, Shield, UserCircle, Users } from "lucide-react";
import toast from "react-hot-toast";
import { USER_URL } from "../../apis/all-api";
import { ExcelButton } from "../../components/form";
import ScrollTable, { type Column } from "../../components/scroll-table";
import StatCards from "../../components/stat-cards";
import { api, errorMessage } from "../../utils/api";
import { downloadExcel, type ExcelColumn } from "../../utils/excel";
import { formattedDate } from "../../utils/date-formatter";
import { useDebounced } from "../../utils/use-debounced";
import { useInfiniteList } from "../../utils/use-infinite-list";
import DeleteModal from "../Delete_modal/deletemodal";
import UserModal from "./user-modal";

interface User {
  fullName: string;
  phoneNumber: string;
  email: string;
  role: string;
  createdAt: string;
  _id: string;
}
type Roles = { _id: string; count: number }[];

const EXPORT_COLUMNS: ExcelColumn<User>[] = [
  { header: "Full Name", value: (u) => u.fullName, width: 26 },
  { header: "Email", value: (u) => u.email, width: 32 },
  { header: "Phone Number", value: (u) => u.phoneNumber, width: 16 },
  { header: "Role", value: (u) => u.role, width: 10 },
  { header: "Joined (IST)", value: (u) => u.createdAt, format: "date", width: 22 },
];
const EXPORT_PAGE = 1000;

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const fetchUsers = async (page: number, limit: number, search: string) => {
  const { data } = await api<{
    data: { data: User[]; metadata: { total: number }[]; summary: Roles }[];
  }>("GET", USER_URL.GET_USER_URL, { params: { page, limit, search } });
  const [result] = data;
  return { items: result.data, total: result.metadata[0]?.total ?? 0, extra: result.summary };
};

const UserData = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [edit, setedit] = useState<User | null>(null);
  const [confirmDelete, setconfirmDelete] = useState(false);
  const [id, setid] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const search = useDebounced(searchQuery.trim());

  const load = useCallback(
    (page: number, limit: number) => fetchUsers(page, limit, search),
    [search]
  );
  const { reload, ...list } = useInfiniteList<User, Roles>(load, (user) => user._id);
  const count = (role: string) => list.extra?.find((entry) => entry._id === role)?.count ?? 0;
  const format = (value: number) => value.toLocaleString("en-IN");

  const handleDelete = async () => {
    try {
      await api("DELETE", `${USER_URL.DELETE_USER_URL}/${id}`);
      toast.success("User deleted successfully");
      reload();
    } catch (error) {
      toast.error(errorMessage(error, "The user could not be deleted"));
    }
  };

  const exportUsers = async () => {
    setIsExporting(true);
    try {
      const users = new Map<string, User>();
      let total = 0;
      for (let page = 1; page === 1 || users.size < total; page++) {
        const result = await fetchUsers(page, EXPORT_PAGE, searchQuery.trim());
        total = result.total;
        if (result.items.length === 0) break;
        result.items.forEach((user) => users.set(user._id, user));
      }
      if (users.size !== total) throw new Error("Incomplete export");
      await downloadExcel("users.xlsx", "Users", EXPORT_COLUMNS, [...users.values()]);
      toast.success(`Exported ${format(total)} users`);
    } catch (error) {
      console.error(error);
      toast.error("Export failed. No file was created.");
    } finally {
      setIsExporting(false);
    }
  };

  const columns: Column<User>[] = [
    { header: "S.No", cell: (_, index) => index + 1 },
    {
      header: "User",
      cell: (user) => (
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
              user.role === "admin" ? "bg-[#064e3b] text-white" : "bg-emerald-100 text-[#065f46]"
            }`}
          >
            {getInitials(user.fullName)}
          </div>
          <span className="font-semibold text-gray-800">{user.fullName}</span>
        </div>
      ),
    },
    { header: "Email", cell: (user) => user.email },
    { header: "Phone", cell: (user) => user.phoneNumber },
    {
      header: "Role",
      cell: (user) => (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg capitalize ${
            user.role === "admin"
              ? "bg-[#064e3b] text-white"
              : "bg-emerald-50 text-[#065f46] border border-[#bbf7d0]"
          }`}
        >
          {user.role === "admin" && <Shield size={10} />}
          {user.role}
        </span>
      ),
    },
    {
      header: "Joined",
      className: "text-xs whitespace-nowrap",
      cell: (user) => formattedDate(user.createdAt),
    },
    {
      header: "Actions",
      cell: (user) => (
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setedit(user);
              setModalOpen(true);
            }}
            className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#065f46] transition-colors"
            aria-label={`Edit ${user.fullName}`}
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setid(user._id);
              setconfirmDelete(true);
            }}
            className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
            aria-label={`Delete ${user.fullName}`}
          >
            <FaTrash size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-6">
      <StatCards
        cards={[
          { label: "Total Users", value: format(list.total), icon: Users },
          { label: "Admins", value: format(count("admin")), icon: Shield },
          { label: "Regular Users", value: format(count("user")), icon: UserCircle },
        ]}
      />

      <div className="dash-page-card overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-[#e5ebe8] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#064e3b]">User Management</h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage, edit and search through all registered users
              </p>
            </div>
            <ExcelButton busy={isExporting} onClick={exportUsers} />
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#059669]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email or phone..."
                aria-label="Search users"
                className="dash-search-input w-full pl-10 pr-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setedit(null);
                setModalOpen(true);
              }}
              className="dash-btn-primary flex items-center justify-center gap-2 px-5 py-2.5 text-sm shrink-0"
            >
              <FaPlus size={14} />
              Add User
            </button>
          </div>
        </div>
        <ScrollTable list={list} columns={columns} rowKey={(user) => user._id} noun="users" />
      </div>

      {modalOpen && (
        <UserModal setModalOpen={setModalOpen} getUserData={reload} edit={edit} setedit={setedit} />
      )}
      {confirmDelete && (
        <DeleteModal handler={handleDelete} onClose={() => setconfirmDelete(false)} setid={setid} />
      )}
    </div>
  );
};

export default UserData;
