import { useState } from "react";
import { ArrowLeft, Upload } from "lucide-react";
import toast from "react-hot-toast";
import type { CounterfeitReport, ScannedProduct } from "../types";

const REPORTS_KEY = "three_d_qr_counterfeit_reports";

export const saveReport = (report: CounterfeitReport) => {
  const existing = JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
  localStorage.setItem(REPORTS_KEY, JSON.stringify([report, ...existing]));
};

export const getReports = (): CounterfeitReport[] =>
  JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");

const ReportScreen = ({
  product,
  onBack,
  onSubmit,
}: {
  product: ScannedProduct;
  onBack: () => void;
  onSubmit: () => void;
}) => {
  const [comment, setComment] = useState("");
  const [imageName, setImageName] = useState("");

  const handleSubmit = () => {
    if (!comment.trim()) {
      toast.error("Please add a comment");
      return;
    }
    saveReport({
      id: crypto.randomUUID(),
      productName: product.name,
      brand: product.brand,
      comment,
      imageName: imageName || undefined,
      status: "pending",
      submittedAt: new Date().toISOString(),
    });
    toast.success("Report submitted successfully");
    onSubmit();
  };

  return (
    <div className="flex h-full flex-col bg-gray-50">
      <div className="flex items-center gap-3 bg-red-600 px-4 py-4 text-white">
        <button onClick={onBack} className="rounded-full p-1 hover:bg-white/10">
          <ArrowLeft size={20} />
        </button>
        <h2 className="text-sm font-semibold">Report Fake Product</h2>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <div className="mb-4 rounded-xl border border-red-100 bg-red-50 p-3">
          <p className="text-xs text-red-700">
            Reporting: <strong>{product.name}</strong> by {product.brand}
          </p>
        </div>

        <label className="mb-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-gray-300 bg-white py-8 hover:border-blue-400">
          <Upload className="mb-2 text-gray-400" size={28} />
          <span className="text-xs text-gray-500">
            {imageName || "Upload evidence image"}
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => setImageName(e.target.files?.[0]?.name || "")}
          />
        </label>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Describe why you believe this product is fake..."
          rows={5}
          className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="border-t border-gray-200 bg-white p-4">
        <button
          onClick={handleSubmit}
          className="w-full rounded-full bg-red-600 py-3 text-sm font-medium text-white hover:bg-red-700"
        >
          Submit Report
        </button>
      </div>
    </div>
  );
};

export default ReportScreen;
