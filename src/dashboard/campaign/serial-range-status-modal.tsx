import { useState } from "react";
import { apiconnector } from "../../utils/apiconnector";
import { announceQrStatusChange } from "../../utils/qr-status-events";
import { ALL_QRS_URL } from "../../apis/all-api";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import axios from "axios";
import { ListFilter } from "lucide-react";

export interface SerialRangeFormData {
  orderId: string;
  fromSerialID: number;
  toSerialID: number;
  isActive: boolean;
}

interface SerialRangeStatusModalProps {
  setModalOpen: (value: boolean) => void;
  defaultOrderId?: string;
}

const SerialRangeStatusModal = ({
  setModalOpen,
  defaultOrderId = "",
}: SerialRangeStatusModalProps) => {
  const [formData, setFormData] = useState<SerialRangeFormData>({
    orderId: defaultOrderId,
    fromSerialID: 1,
    toSerialID: 100,
    isActive: true,
  });
  const [isLoading, setIsLoading] = useState(false);
  const token = Cookies.get("access_token");
  const { STATUS_BY_SERIAL_RANGE } = ALL_QRS_URL;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.orderId.trim()) {
      toast.error("Order ID is required");
      return;
    }
    if (formData.fromSerialID < 0 || formData.toSerialID < 0) {
      toast.error("Serial IDs must be non-negative");
      return;
    }
    if (formData.fromSerialID > formData.toSerialID) {
      toast.error("From Serial ID must be less than or equal to To Serial ID");
      return;
    }

    setIsLoading(true);
    const toastId = toast.loading("Updating status...");

    try {
      const response = await apiconnector<any>(
        "PATCH",
        STATUS_BY_SERIAL_RANGE,
        {
          orderId: formData.orderId.trim(),
          fromSerialID: formData.fromSerialID,
          toSerialID: formData.toSerialID,
          isActive: formData.isActive,
        },
        { Authorization: `Bearer ${token}` }
      );

      if (response.data?.status !== false) {
        toast.success(response.data?.message || "Status updated");
        announceQrStatusChange();
        setModalOpen(false);
      } else {
        toast.error(response.data?.message || "Request failed");
      }
    } catch (error: unknown) {
      console.error("Error fetching status by serial range:", error);
      let errorMessage = "The status could not be changed.";
      if (axios.isAxiosError(error)) {
        errorMessage =
          error.response?.data?.message ||
          error.message ||
          "Failed to connect to the server.";
      } else if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "string") {
        errorMessage = error;
      }
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
      toast.dismiss(toastId);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/20 overflow-y-auto p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 relative shadow-2xl my-8">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <ListFilter className="text-blue-600" size={20} />
            <h2 className="text-xl font-bold text-gray-800">
              Status by Serial Range
            </h2>
          </div>
          <button
            onClick={() => setModalOpen(false)}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-gray-700 mb-1 block">
              Order ID
            </label>
            <input
              type="text"
              value={formData.orderId}
              readOnly
              placeholder="e.g. 507f1f77bcf86cd799439011"
              className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-gray-100 text-gray-700 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 mb-1 block">
              From Serial ID
            </label>
            <input
              type="number"
              min={0}
              value={formData.fromSerialID}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  fromSerialID: Number(e.target.value) || 0,
                }))
              }
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700 mb-1 block">
              To Serial ID
            </label>
            <input
              type="number"
              min={0}
              value={formData.toSerialID}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  toSerialID: Number(e.target.value) || 0,
                }))
              }
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              disabled={isLoading}
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-gray-700">Active</span>
            <label
              className="relative inline-flex items-center cursor-pointer"
              title={formData.isActive ? "Active" : "Inactive"}
            >
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="sr-only peer"
                disabled={isLoading}
              />
              <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-green-500 peer-focus:ring-2 peer-focus:ring-green-400 transition-all"></div>
              <div className="absolute left-0.5 top-0.5 bg-white w-5 h-5 rounded-full transition-all peer-checked:translate-x-full"></div>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50"
              disabled={isLoading}
            >
              {isLoading ? "Submitting..." : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SerialRangeStatusModal;
