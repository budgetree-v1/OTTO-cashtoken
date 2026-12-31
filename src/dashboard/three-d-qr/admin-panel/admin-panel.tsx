import { useState } from "react";
import type { AdminScreen } from "../types";
import AdminDashboard from "./admin-dashboard";
import AdminProductManagement from "./admin-product-management";
import QrCodeManagement from "./qr-code-management";
import ScanLogs from "./scan-logs";
import CounterfeitReports from "./counterfeit-reports";
import AdminUserManagement from "./admin-user-management";

const adminScreens: { id: AdminScreen; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "products", label: "Products" },
  { id: "qr-codes", label: "QR Codes" },
  { id: "scan-logs", label: "Scan Logs" },
  { id: "reports", label: "Reports" },
  { id: "users", label: "Users" },
];

const AdminPanel = () => {
  const [screen, setScreen] = useState<AdminScreen>("dashboard");

  const renderScreen = () => {
    switch (screen) {
      case "dashboard":
        return <AdminDashboard />;
      case "products":
        return <AdminProductManagement />;
      case "qr-codes":
        return <QrCodeManagement />;
      case "scan-logs":
        return <ScanLogs />;
      case "reports":
        return <CounterfeitReports />;
      case "users":
        return <AdminUserManagement />;
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {adminScreens.map((s) => (
          <button
            key={s.id}
            onClick={() => setScreen(s.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              screen === s.id
                ? "bg-blue-700 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-blue-50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {renderScreen()}
    </div>
  );
};

export default AdminPanel;
