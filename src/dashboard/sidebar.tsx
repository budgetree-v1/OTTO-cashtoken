import { useEffect, useState } from "react";
import { LogOut, ChevronDown, ChevronRight } from "lucide-react";
import {
  FaUsers,
  FaUserCheck,
  FaHistory,
  FaMagic,
  FaChartBar,
  FaBox,
} from "react-icons/fa";
import { BsBank } from "react-icons/bs";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { MdDashboard } from "react-icons/md";
import budgetreeLogo from "../assets/budgetree-logo.svg";
import {
  THREE_D_QR_SCREENS,
  isThreeDQrPath,
} from "./three-d-qr/screens";

const Sidebar = () => {
  const route = useLocation();
  const navigate = useNavigate();
  const role = localStorage.getItem("role");
  const name = localStorage.getItem("name") || "User";
  const [threeDExpanded, setThreeDExpanded] = useState(
    isThreeDQrPath(route.pathname)
  );

  useEffect(() => {
    if (isThreeDQrPath(route.pathname)) {
      setThreeDExpanded(true);
    }
  }, [route.pathname]);

  const menuItems = [
    { label: "Dashboard", icon: <MdDashboard />, path: "/dashboard/main", role: ["admin", "user"] },
    { label: "User", icon: <FaUsers />, path: "/dashboard/user", role: ["admin"] },
    { label: "Customers", icon: <FaUserCheck />, path: "/dashboard/customers", role: ["admin", "user"] },
    { label: "Transaction History", icon: <FaHistory />, path: "/dashboard/transactions", role: ["admin", "user"] },
    { label: "Campaign Management", icon: <FaMagic />, path: "/dashboard/campaign", role: ["admin", "user"] },
    { label: "Product Management", icon: <FaBox />, path: "/dashboard/product-management", role: ["admin", "user"] },
    { label: "Fund Source", icon: <BsBank />, path: "/dashboard/bank-account", role: ["admin"] },
    { label: "Reports", icon: <FaChartBar />, path: "/dashboard/reports", role: ["admin", "user"] },
  ];

  const isActive = (path: string) => route.pathname === path;

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    Cookies.remove("access_token");
    ["name", "role", "phone", "access_token"].forEach((k) => localStorage.removeItem(k));
    navigate("/", { replace: true });
  };

  return (
    <aside className="dash-sidebar w-[270px] h-full flex flex-col shrink-0 border-r border-white/10 shadow-2xl shadow-emerald-950/20">
      {/* Logo */}
      <div className="px-6 pt-8 pb-6 border-b border-white/10">
        <img
          src={budgetreeLogo}
          alt="Budgetree"
          className="h-9 w-auto"
          style={{ filter: "brightness(0) invert(1)" }}
        />
        <p className="mt-3 text-[11px] font-medium tracking-[0.2em] uppercase text-white/50">
          Cash Token Portal
        </p>
      </div>

      {/* Navigation */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-6">
        <p className="px-3 mb-3 text-[10px] font-semibold tracking-[0.18em] uppercase text-white/40">
          Main Menu
        </p>
        <ul className="flex flex-col gap-1.5">
          {menuItems
            .filter((item) => role !== null && item.role.includes(role as string))
            .map((item) => {
              const active = isActive(item.path);
              return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`dash-nav-item flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group
                    ${active ? "dash-nav-active font-semibold" : "font-medium text-white/80"}`}
                >
                  <span
                    className={`flex items-center justify-center w-9 h-9 rounded-lg text-base transition-all
                      ${
                        active
                          ? "bg-emerald-100 text-[#064e3b]"
                          : "bg-white/10 text-white group-hover:bg-white/15"
                      }`}
                  >
                    {item.icon}
                  </span>
                  <span className={`text-sm ${active ? "text-[#064e3b]" : "text-white/90"}`}>
                    {item.label}
                  </span>
                  {active && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#064e3b]" />
                  )}
                </Link>
              </li>
            );
            })}

          {false && (
            <li>
              <button
                onClick={() => setThreeDExpanded((prev) => !prev)}
                className={`dash-nav-item flex w-full items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200
                  ${isThreeDQrPath(route.pathname) ? "dash-nav-active font-semibold" : "font-medium"}`}
              >
                <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10 text-base">
                  QR
                </span>
                <span className="flex-1 text-left text-sm">3D QR</span>
                {threeDExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>

              {threeDExpanded && (
                <ul className="mt-1 flex flex-col gap-1 pl-4">
                  {THREE_D_QR_SCREENS.map((sub) => (
                    <li key={sub.id}>
                      <Link
                        to={sub.path}
                        className={`block rounded-lg px-4 py-2 text-xs font-medium transition-all duration-200
                          ${
                            isActive(sub.path)
                              ? "bg-white/20 text-white"
                              : "text-white/70 hover:bg-white/10 hover:text-white"
                          }`}
                      >
                        {sub.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )}
        </ul>
      </div>

      {/* User + Logout */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/5 mb-2">
          <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-sm font-bold text-white border border-white/20">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{name}</p>
            <p className="text-[11px] text-white/50 capitalize">{role || "user"}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="dash-nav-item w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 font-medium hover:bg-red-500/15 hover:text-red-200"
        >
          <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/10">
            <LogOut size={18} />
          </span>
          <span className="text-sm">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
