import { useState } from "react";
import PhoneFrame from "../phone-frame";
import type {
  ScannedProduct,
  UserAppScreen,
  VerificationStatus,
} from "../types";
import SplashScreen from "./splash-screen";
import HomeScreen from "./home-screen";
import QrScannerScreen from "./qr-scanner-screen";
import VerificationResultScreen from "./verification-result-screen";
import ProductDetailsScreen from "./product-details-screen";
import ReportScreen from "./report-screen";
import SettingsScreen from "./settings-screen";

const SCAN_LOGS_KEY = "three_d_qr_scan_logs";

const saveScanLog = (
  status: VerificationStatus,
  product: ScannedProduct
) => {
  const log = {
    id: crypto.randomUUID(),
    qrId: `QR-${Date.now()}`,
    productName: product.name,
    dateTime: new Date().toISOString(),
    location: "Auto-detected",
    deviceInfo: navigator.userAgent.slice(0, 50),
    status,
  };
  const existing = JSON.parse(localStorage.getItem(SCAN_LOGS_KEY) || "[]");
  localStorage.setItem(SCAN_LOGS_KEY, JSON.stringify([log, ...existing]));
};

export const getScanLogs = () =>
  JSON.parse(localStorage.getItem(SCAN_LOGS_KEY) || "[]");

const screenLabels: Record<UserAppScreen, string> = {
  splash: "2.1 Splash Screen",
  home: "2.2 Home Screen",
  scanner: "2.3 QR Scanner Screen",
  result: "2.4 Verification Result Screen",
  "product-details": "2.5 Product Details Screen",
  report: "2.6 Report Screen",
  settings: "2.7 Settings / About Screen",
};

const UserAppFlow = () => {
  const [screen, setScreen] = useState<UserAppScreen>("splash");
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("genuine");
  const [scannedProduct, setScannedProduct] = useState<ScannedProduct>({
    name: "Premium Face Cream",
    brand: "GlowCare",
    batchNumber: "BC-2024-0892",
    manufacturingDate: "15 Jan 2024",
    description: "Anti-aging moisturizer with SPF 30 protection.",
  });

  const handleScanComplete = (
    status: VerificationStatus,
    product: ScannedProduct
  ) => {
    setVerificationStatus(status);
    setScannedProduct(product);
    saveScanLog(status, product);
    setScreen("result");
  };

  const renderScreen = () => {
    switch (screen) {
      case "splash":
        return <SplashScreen onComplete={() => setScreen("home")} />;
      case "home":
        return <HomeScreen onNavigate={setScreen} />;
      case "scanner":
        return (
          <QrScannerScreen
            onBack={() => setScreen("home")}
            onScanComplete={handleScanComplete}
          />
        );
      case "result":
        return (
          <VerificationResultScreen
            status={verificationStatus}
            product={scannedProduct}
            onViewDetails={() => setScreen("product-details")}
            onReport={() => setScreen("report")}
            onScanAgain={() => setScreen("scanner")}
          />
        );
      case "product-details":
        return (
          <ProductDetailsScreen
            product={scannedProduct}
            onBack={() => setScreen("result")}
          />
        );
      case "report":
        return (
          <ReportScreen
            product={scannedProduct}
            onBack={() => setScreen("result")}
            onSubmit={() => setScreen("home")}
          />
        );
      case "settings":
        return <SettingsScreen onBack={() => setScreen("home")} />;
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
      <PhoneFrame title={screenLabels[screen]}>{renderScreen()}</PhoneFrame>

      <div className="w-full max-w-xs rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:mt-10">
        <h3 className="mb-3 text-sm font-semibold text-gray-800">
          Navigate Screens
        </h3>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(screenLabels) as UserAppScreen[]).map((key) => (
            <button
              key={key}
              onClick={() => setScreen(key)}
              className={`rounded-full px-3 py-1 text-xs transition ${
                screen === key
                  ? "bg-blue-700 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-blue-50"
              }`}
            >
              {screenLabels[key].replace(/^\d+\.\d+\s/, "")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default UserAppFlow;
