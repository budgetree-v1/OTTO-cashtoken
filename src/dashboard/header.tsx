import { useCallback, useState, useRef, useEffect } from "react";
import { FiLogOut } from "react-icons/fi";
import { Plus, Settings, Wallet, ChevronDown } from "lucide-react";
import { BALANCE } from "../apis/all-api";
import { apiconnector } from "../utils/apiconnector";
import { BALANCE_CHANGED } from "../utils/api";
import { rupees } from "../utils/format";
import Cookies from "js-cookie";
import AddFundsModal from "./add-funds-modal";
import NotificationBell from "./notification-bell";
import { useLocation, useNavigate } from "react-router-dom";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard/main": "Dashboard",
  "/dashboard/user": "User Management",
  "/dashboard/customers": "Customers",
  "/dashboard/transactions": "Transaction History",
  "/dashboard/campaign": "Campaign Management",
  "/dashboard/product-management": "Product Management",
  "/dashboard/bank-account": "Fund Source",
  "/dashboard/reports": "Reports",
  "/dashboard/3d-qr/dashboard": "3D QR Dashboard",
};

const Headercomp = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  const [fundsOpen, setFundsOpen] = useState(false);
  const closeFunds = useCallback(() => setFundsOpen(false), []);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { WALLET_BALANCE } = BALANCE;
  const token = Cookies.get("access_token");
  const name = localStorage.getItem("name") || "User";
  const role = localStorage.getItem("role") || "user";
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.startsWith("/dashboard/3d-qr")
      ? "3D QR"
      : "Dashboard");

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getBalance = useCallback(async () => {
    try {
      const response = await apiconnector<any>("GET", WALLET_BALANCE, {}, {
        Authorization: `Bearer ${token}`,
      });
      setAmount(response.data.data.currentBalance);
    } catch (error) {
      console.error("Error fetching balance:", error);
    }
  }, [token, WALLET_BALANCE]);

  // Campaigns and approvals change the balance: other screens say so
  useEffect(() => {
    getBalance();
    window.addEventListener(BALANCE_CHANGED, getBalance);
    return () => window.removeEventListener(BALANCE_CHANGED, getBalance);
  }, [getBalance]);

  const handleLogout = () => {
    Cookies.remove("access_token");
    ["name", "role", "phone", "access_token"].forEach((k) => localStorage.removeItem(k));
    navigate("/", { replace: true });
  };

  return (
    <header className="dash-header sticky top-0 z-30 rounded-2xl px-5 py-4 mb-6">
      <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-3">
        {/* Left — page title */}
        <div>
          <p className="text-xs font-medium text-gray-400 tracking-wide uppercase">
            Welcome back, {name.split(" ")[0]}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#064e3b] mt-0.5">
            {pageTitle}
          </h1>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Balance pill: opens Add Funds for admins */}
          <button
            type="button"
            disabled={role !== "admin"}
            onClick={() => setFundsOpen(true)}
            title={role === "admin" ? "Add funds" : undefined}
            className="dash-balance-pill flex items-center gap-2 sm:gap-2.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-left enabled:hover:ring-2 enabled:hover:ring-[#86efac] transition"
          >
            <span className="hidden sm:flex w-8 h-8 rounded-lg bg-[#064e3b] items-center justify-center">
              <Wallet size={16} className="text-white" />
            </span>
            <span>
              <span className="hidden sm:block text-[10px] font-medium text-[#065f46]/70 uppercase tracking-wide leading-none">
                Wallet Balance
              </span>
              <span className="block text-sm sm:text-base font-bold text-[#064e3b] leading-tight sm:mt-0.5">
                {rupees(amount)}
              </span>
            </span>
            {role === "admin" && <Plus size={16} className="text-[#059669]" aria-label="Add funds" />}
          </button>

          {/* Notifications */}
          <NotificationBell />

          {/* User dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl border border-gray-100 bg-white hover:bg-[#f8faf9] hover:border-[#86efac] transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#065f46] to-[#064e3b] flex items-center justify-center text-xs font-bold text-white">
                {initials}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-semibold text-gray-800 leading-tight">{name}</p>
                <p className="text-[10px] text-gray-400 capitalize">{role}</p>
              </div>
              <ChevronDown
                size={14}
                className={`text-gray-400 transition-transform hidden md:block ${dropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-100 rounded-xl shadow-xl shadow-emerald-900/8 z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-50 bg-[#f8faf9]">
                  <p className="text-sm font-semibold text-gray-800 truncate">{name}</p>
                  <p className="text-xs text-gray-400 capitalize">{role} account</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <FiLogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Settings — kept for layout balance, opens same menu on mobile */}
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="w-10 h-10 rounded-xl border border-gray-100 bg-white items-center justify-center text-[#065f46] hover:bg-[#ecfdf5] hover:border-[#86efac] transition-all hidden sm:max-md:flex"
            aria-label="Settings"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>
      {fundsOpen && <AddFundsModal onClose={closeFunds} onBalanceChange={getBalance} />}
    </header>
  );
};

export default Headercomp;
