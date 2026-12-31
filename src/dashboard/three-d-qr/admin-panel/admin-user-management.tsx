import { useEffect, useState } from "react";
import { FaBan, FaCheck } from "react-icons/fa";
import { apiconnector } from "../../../utils/apiconnector";
import { USER_URL } from "../../../apis/all-api";
import Cookies from "js-cookie";
import { formattedDate } from "../../../utils/date-formatter";
import toast from "react-hot-toast";

interface User {
  _id: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  role: string;
  createdAt: string;
}

const BLOCKED_KEY = "three_d_qr_blocked_users";

const AdminUserManagement = () => {
  const token = Cookies.get("access_token");
  const [users, setUsers] = useState<User[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setBlocked(JSON.parse(localStorage.getItem(BLOCKED_KEY) || "[]"));
    const fetchUsers = async () => {
      try {
        const response = await apiconnector<any>(
          "GET",
          `${USER_URL.GET_USER_URL}?limit=10&page=1`,
          {},
          { Authorization: `Bearer ${token}` }
        );
        setUsers(response.data.data.data[0].data);
      } catch {
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [token]);

  const toggleBlock = (userId: string) => {
    const updated = blocked.includes(userId)
      ? blocked.filter((id) => id !== userId)
      : [...blocked, userId];
    localStorage.setItem(BLOCKED_KEY, JSON.stringify(updated));
    setBlocked(updated);
    toast.success(
      blocked.includes(userId) ? "User unblocked" : "User blocked"
    );
  };

  return (
    <div>
      <h2 className="mb-1 text-xl font-bold text-gray-800">User Management</h2>
      <p className="mb-6 text-sm text-gray-500">
        3.6 View users & block/unblock
      </p>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <div className="grid grid-cols-12 gap-2 border-b bg-gray-50 px-4 py-3 text-xs font-semibold text-gray-500">
          <div className="col-span-3">Name</div>
          <div className="col-span-2">Phone</div>
          <div className="col-span-3">Email</div>
          <div className="col-span-2">Role</div>
          <div className="col-span-1">Joined</div>
          <div className="col-span-1 text-right">Action</div>
        </div>
        {loading ? (
          <p className="p-6 text-center text-gray-500">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="p-6 text-center text-gray-500">No users found</p>
        ) : (
          users.map((user) => {
            const isBlocked = blocked.includes(user._id);
            return (
              <div
                key={user._id}
                className={`grid grid-cols-12 items-center gap-2 border-b px-4 py-3 text-sm last:border-0 hover:bg-gray-50 ${isBlocked ? "opacity-50" : ""}`}
              >
                <div className="col-span-3 truncate font-medium">
                  {user.fullName}
                  {isBlocked && (
                    <span className="ml-1 text-xs text-red-500">(Blocked)</span>
                  )}
                </div>
                <div className="col-span-2 truncate text-gray-600">
                  {user.phoneNumber}
                </div>
                <div className="col-span-3 truncate text-gray-500">
                  {user.email}
                </div>
                <div className="col-span-2 capitalize text-gray-500">
                  {user.role}
                </div>
                <div className="col-span-1 text-xs text-gray-400">
                  {formattedDate(user.createdAt)}
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    onClick={() => toggleBlock(user._id)}
                    className={`rounded p-1.5 ${isBlocked ? "hover:bg-green-50" : "hover:bg-red-50"}`}
                    title={isBlocked ? "Unblock" : "Block"}
                  >
                    {isBlocked ? (
                      <FaCheck className="text-green-600" size={14} />
                    ) : (
                      <FaBan className="text-red-600" size={14} />
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AdminUserManagement;
