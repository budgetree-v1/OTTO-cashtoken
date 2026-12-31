import { FaQrcode, FaCog } from "react-icons/fa";
import type { UserAppScreen } from "../types";

const HomeScreen = ({
  onNavigate,
}: {
  onNavigate: (screen: UserAppScreen) => void;
}) => (
  <div className="flex h-full flex-col bg-gray-50">
    <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-5 py-8 text-white">
      <h1 className="text-lg font-bold">Product Verification</h1>
      <p className="mt-1 text-xs text-blue-100">
        Verify product authenticity instantly
      </p>
    </div>

    <div className="flex flex-1 flex-col items-center justify-center px-6">
      <button
        onClick={() => onNavigate("scanner")}
        className="flex w-full flex-col items-center gap-3 rounded-2xl bg-blue-700 py-8 text-white shadow-lg transition hover:bg-blue-800"
      >
        <FaQrcode className="text-4xl" />
        <span className="text-base font-semibold">Scan Product</span>
      </button>

      <div className="mt-8 w-full rounded-xl border border-blue-100 bg-white p-4">
        <h3 className="mb-2 text-sm font-semibold text-gray-800">
          How it works
        </h3>
        <ol className="space-y-2 text-xs text-gray-600">
          <li>1. Tap &quot;Scan Product&quot; to open the camera</li>
          <li>2. Point at the QR code on your product</li>
          <li>3. View instant authenticity results</li>
        </ol>
      </div>
    </div>

    <div className="flex justify-center border-t border-gray-200 bg-white py-3">
      <button
        onClick={() => onNavigate("settings")}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-blue-700"
      >
        <FaCog />
        Settings
      </button>
    </div>
  </div>
);

export default HomeScreen;
