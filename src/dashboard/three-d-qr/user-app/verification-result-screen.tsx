import {
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
} from "react-icons/fa";
import type { ScannedProduct, VerificationStatus } from "../types";

const statusConfig = {
  genuine: {
    icon: FaCheckCircle,
    label: "Genuine Product",
    color: "text-green-600",
    bg: "bg-green-50 border-green-200",
    emoji: "✅",
  },
  fake: {
    icon: FaTimesCircle,
    label: "Fake / Invalid Product",
    color: "text-red-600",
    bg: "bg-red-50 border-red-200",
    emoji: "❌",
  },
  suspicious: {
    icon: FaExclamationTriangle,
    label: "Already Scanned / Suspicious",
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
    emoji: "⚠️",
  },
};

const VerificationResultScreen = ({
  status,
  product,
  onViewDetails,
  onReport,
  onScanAgain,
}: {
  status: VerificationStatus;
  product: ScannedProduct;
  onViewDetails: () => void;
  onReport: () => void;
  onScanAgain: () => void;
}) => {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className="flex h-full flex-col bg-gray-50 px-5 py-6">
      <div
        className={`mb-6 flex flex-col items-center rounded-2xl border p-6 ${config.bg}`}
      >
        <span className="mb-2 text-4xl">{config.emoji}</span>
        <Icon className={`mb-2 text-3xl ${config.color}`} />
        <h2 className={`text-lg font-bold ${config.color}`}>{config.label}</h2>
      </div>

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4">
        <div className="mb-3">
          <p className="text-xs text-gray-500">Product Name</p>
          <p className="font-semibold text-gray-800">{product.name}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Brand Name</p>
          <p className="font-semibold text-gray-800">{product.brand}</p>
        </div>
      </div>

      <div className="mt-auto space-y-2">
        <button
          onClick={onViewDetails}
          className="w-full rounded-full bg-blue-700 py-3 text-sm font-medium text-white hover:bg-blue-800"
        >
          View Product Details
        </button>
        {status !== "genuine" && (
          <button
            onClick={onReport}
            className="w-full rounded-full border border-red-300 py-3 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Report Fake Product
          </button>
        )}
        <button
          onClick={onScanAgain}
          className="w-full rounded-full border border-gray-300 py-3 text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          Scan Again
        </button>
      </div>
    </div>
  );
};

export default VerificationResultScreen;
