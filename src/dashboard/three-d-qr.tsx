import { Navigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import type { AdminScreen } from "./three-d-qr/types";
import { THREE_D_QR_SCREENS } from "./three-d-qr/screens";
import AdminDashboard from "./three-d-qr/admin-panel/admin-dashboard";
import AdminProductManagement from "./three-d-qr/admin-panel/admin-product-management";
import QrCodeManagement from "./three-d-qr/admin-panel/qr-code-management";
import ScanLogs from "./three-d-qr/admin-panel/scan-logs";
import CounterfeitReports from "./three-d-qr/admin-panel/counterfeit-reports";
import AdminUserManagement from "./three-d-qr/admin-panel/admin-user-management";

const ThreeDQR = () => {
  const { screen } = useParams<{ screen?: string }>();
  const activeScreen = (screen as AdminScreen) || "dashboard";
  const current = THREE_D_QR_SCREENS.find((s) => s.id === activeScreen);

  if (!current) {
    return <Navigate to="/dashboard/3d-qr/dashboard" replace />;
  }

  const renderScreen = () => {
    switch (activeScreen) {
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
      default:
        return <Navigate to="/dashboard/3d-qr/dashboard" replace />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6"
    >
      {activeScreen !== "qr-codes" &&
        activeScreen !== "products" &&
        activeScreen !== "scan-logs" && (
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">3D QR</h1>
          <p className="mt-1 text-sm text-gray-500">{current.label}</p>
        </div>
      )}

      {activeScreen === "qr-codes" ||
      activeScreen === "products" ||
      activeScreen === "scan-logs" ? (
        renderScreen()
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          {renderScreen()}
        </div>
      )}
    </motion.div>
  );
};

export default ThreeDQR;
