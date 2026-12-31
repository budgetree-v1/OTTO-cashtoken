import { useCallback, useState } from "react";
import { ListFilter, Power, PowerOff } from "lucide-react";
import toast from "react-hot-toast";
import { ALL_QRS_URL } from "../../apis/all-api";
import ScrollTable, { type Column } from "../../components/scroll-table";
import Toggle from "../../components/toggle";
import { api, errorMessage } from "../../utils/api";
import { formattedDate } from "../../utils/date-formatter";
import { rupees } from "../../utils/format";
import { announceQrStatusChange } from "../../utils/qr-status-events";
import { useInfiniteList } from "../../utils/use-infinite-list";
import RewardTable from "./reward-table";
import SerialRangeStatusModal from "./serial-range-status-modal";
import { type Campaign, isRandom, rewardLabel } from "./shared";

interface QRDATA {
  qrUrl: string;
  qrID: string;
  amount: number;
  isActive: boolean;
  createdAt: string;
  isUsed: boolean;
  serialID: string;
  _id: string;
}

const CampaignDataModel = ({
  orderId,
  setOrderModal,
  campaignData,
}: {
  orderId: string;
  setOrderModal: (value: boolean) => void;
  campaignData: Campaign;
}) => {
  const { GET_QR_BY_ID, DISABLE_PARTICULAR_QR, ORDER_QRS_STATUS } = ALL_QRS_URL;
  const [serialRangeModalOpen, setSerialRangeModalOpen] = useState(false);
  const [updatingAllStatus, setUpdatingAllStatus] = useState(false);
  const role = localStorage.getItem("role");

  const load = useCallback(
    async (page: number, limit: number) => {
      const { qrs } = await api<{ qrs: { data: QRDATA[]; metadata: { total: number }[] }[] }>(
        "GET",
        GET_QR_BY_ID,
        { params: { orderId, page, limit } }
      );
      return { items: qrs[0].data, total: qrs[0].metadata[0]?.total ?? 0 };
    },
    [GET_QR_BY_ID, orderId]
  );
  const { reload, ...list } = useInfiniteList<QRDATA>(load, (qr) => qr._id);

  const disableQR = async (qr: QRDATA) => {
    try {
      await api("PATCH", `${DISABLE_PARTICULAR_QR}${qr._id}`);
      toast.success(`QR ${qr.serialID} is now ${qr.isActive ? "inactive" : "active"}`);
      announceQrStatusChange();
      reload();
    } catch (error) {
      toast.error(errorMessage(error, "The status could not be changed"));
    }
  };

  const setAllQrsStatus = async (isActive: boolean) => {
    setUpdatingAllStatus(true);
    try {
      await api("PATCH", `${ORDER_QRS_STATUS}/${orderId}/qrs-status`, { body: { isActive } });
      toast.success(isActive ? "All QRs activated." : "All QRs deactivated.");
      announceQrStatusChange();
      reload();
    } catch (error) {
      toast.error(errorMessage(error, "Failed to update status."));
    } finally {
      setUpdatingAllStatus(false);
    }
  };

  const columns: Column<QRDATA>[] = [
    ...(role === "admin"
      ? [
          {
            header: "Qr",
            cell: (qr: QRDATA) => <img src={qr.qrUrl} alt="QR Code" loading="lazy" className="w-14 h-14" />,
          },
        ]
      : []),
    { header: "Serial ID", cell: (qr) => qr.serialID },
    {
      header: "QR ID",
      className: "font-mono text-xs",
      cell: (qr) => (role === "admin" ? qr.qrID : qr.qrID.replace(/[^-]/g, (ch, i) => (i < 4 ? ch : "*"))),
    },
    {
      header: "Amount",
      cell: (qr) => rupees(isRandom(campaignData) ? qr.amount : campaignData.baseAmount),
    },
    { header: "Created at", cell: (qr) => formattedDate(qr.createdAt) },
    {
      header: "Is Used",
      cell: (qr) => (
        <span className={qr.isUsed ? "text-green-600" : "text-red-500"}>{qr.isUsed ? "Used" : "Not Used"}</span>
      ),
    },
    {
      header: "Active",
      cell: (qr) => <Toggle on={qr.isActive} label={`QR ${qr.serialID} active`} onChange={() => disableQR(qr)} />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/20 overflow-y-auto p-4">
      <div className="bg-white rounded-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto p-6 relative shadow-2xl">
        {/* Header */}
        <div className="flex justify-between items-start mb-6 sticky top-0 bg-white pb-4 border-b">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Campaign Details</h1>
            <p className="text-sm text-gray-500">Order ID: {campaignData?.orderId || orderId}</p>
          </div>
          <button
            onClick={() => setOrderModal(false)}
            className="text-gray-400 hover:text-gray-600 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition"
          >
            ×
          </button>
        </div>

        {/* Campaign Information Section */}
        {campaignData && (
          <div className="mb-6 space-y-4">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                Campaign Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Product Images */}
                <div className="space-y-4">
                  {campaignData.logoUrl && (
                    <div>
                      <label className="text-xs font-semibold text-gray-600 uppercase mb-2 block">Logo</label>
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <img
                          src={campaignData.logoUrl}
                          alt="Campaign Logo"
                          className="w-32 h-32 object-contain mx-auto rounded-lg"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Crect fill='%23f3f4f6' width='128' height='128'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%239ca3af' font-size='12'%3ENo Logo%3C/text%3E%3C/svg%3E";
                          }}
                        />
                      </div>
                    </div>
                  )}
                  
                  {campaignData.bannerUrl && (
                    <div>
                      <label className="text-xs font-semibold text-gray-600 uppercase mb-2 block">Banner</label>
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <img
                          src={campaignData.bannerUrl}
                          alt="Campaign Banner"
                          className="w-full h-40 object-cover rounded-lg"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='160'%3E%3Crect fill='%23f3f4f6' width='400' height='160'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%239ca3af' font-size='12'%3ENo Banner%3C/text%3E%3C/svg%3E";
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Product Details */}
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Product Name</label>
                    <p className="text-base font-medium text-gray-800 bg-white px-4 py-2 rounded-lg border border-gray-200">
                      {campaignData.productName || "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Product Description</label>
                    <p className="text-sm text-gray-700 bg-white px-4 py-2 rounded-lg border border-gray-200 min-h-[60px]">
                      {campaignData.productDescription || "N/A"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Status</label>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          campaignData.processed === false
                            ? "text-yellow-700 bg-yellow-100"
                            : "text-green-700 bg-green-100"
                        }`}
                      >
                        {campaignData.processed === false ? "PROCESSING" : "DONE"}
                      </span>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Active</label>
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          campaignData.isActive
                            ? "text-green-700 bg-green-100"
                            : "text-red-700 bg-red-100"
                        }`}
                      >
                        {campaignData.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Financial Details */}
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
              <h3 className="text-md font-semibold text-gray-800 mb-4">Financial Details</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Amount per QR</label>
                  <p className="text-lg font-bold text-gray-800">{rewardLabel(campaignData)}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">GST Charges</label>
                  <p className="text-lg font-bold text-gray-800">₹{Number(campaignData.gstCharges || 0).toFixed(2)}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Platform Charges</label>
                  <p className="text-lg font-bold text-gray-800">₹{Number(campaignData.qrCharge || 0).toFixed(2)}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Total Charges</label>
                  <p className="text-lg font-bold text-blue-600">₹{Number(campaignData.totalCharge || 0).toFixed(2)}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-300">
                <div>
                  <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Quantity</label>
                  <p className="text-lg font-bold text-gray-800">{campaignData.quantity || 0}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">QR Amount</label>
                  <p className="text-lg font-bold text-gray-800">₹{Number(campaignData.qrAmount || 0).toFixed(2)}</p>
                </div>
              </div>
              {campaignData.rewardShares && campaignData.rewardShares.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-300">
                  <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Reward distribution</p>
                  <RewardTable shares={campaignData.rewardShares} />
                </div>
              )}
              {campaignData.createdAt && (
                <div className="mt-4 pt-4 border-t border-gray-300">
                  <label className="text-xs font-semibold text-gray-600 uppercase mb-1 block">Created Date</label>
                  <p className="text-sm text-gray-700">{formattedDate(campaignData.createdAt)}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* QR Codes Section */}
        <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-lg font-semibold text-gray-800">
              QR Codes ({campaignData.quantity.toLocaleString("en-IN")})
            </h2>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setSerialRangeModalOpen(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 transition text-sm font-medium"
              title="Status by Serial Range"
            >
              <ListFilter size={18} />
              Serial Range
            </button>
            <button
              onClick={() => setAllQrsStatus(true)}
              disabled={updatingAllStatus}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 transition text-sm font-medium disabled:opacity-50"
              title="Activate all QRs in this order"
            >
              <Power size={18} />
              Activate all
            </button>
            <button
              onClick={() => setAllQrsStatus(false)}
              disabled={updatingAllStatus}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition text-sm font-medium disabled:opacity-50"
              title="Deactivate all QRs in this order"
            >
              <PowerOff size={18} />
              Deactivate all
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 overflow-hidden mb-4">
          <ScrollTable list={list} columns={columns} rowKey={(qr) => qr._id} noun="QR codes" height="max-h-[50vh]" />
        </div>
      </div>

      {serialRangeModalOpen && (
        <SerialRangeStatusModal
          setModalOpen={setSerialRangeModalOpen}
          defaultOrderId={orderId}
        />
      )}
    </div>
  );
};

export default CampaignDataModel;
