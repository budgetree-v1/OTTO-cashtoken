import Cookies from "js-cookie";
import { PlusIcon } from "lucide-react";

import { useEffect, useState } from "react";

import AddRecharge from "./recharge_comp/recharge_modal";
import { apiconnector } from "../utils/apiconnector";
import { RECHARGE_API } from "../apis/all-api";
import { CgExport } from "react-icons/cg";
import { FaDownload } from "react-icons/fa";
import { safeUrl } from "../utils/safe-url";
import { rupees } from "../utils/format";
// import AllCardComp from "./card_comp/allcardComp";

interface FormData {
  bankAccount: string;
  attachment: string;
  contactNumber: string;
  transactionId: string;
  _id: string;
  remarks: string;
  amount: number;
  isVerify: boolean;
}

const RechargeRequest = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const token = Cookies.get("access_token");
  const [pageNumber, setpageNumber] = useState(1);
  const [rechargeData, setrechargeData] = useState<FormData[]>([]);
  const [totalPages, settotalPages] = useState(1);
  const { GET_RECHARGE } = RECHARGE_API;
  const [edit, setedit] = useState({});
  const [accountId, _] = useState("");
  const role = localStorage.getItem("role");

  const columns = [
    { header: "Contact Number", accessor: "contactNumber" },
    { header: "Transaction Id", accessor: "transactionId" },
    { header: "Amount", accessor: "amount" },
    { header: "Status", accessor: "isVerify" },
    { header: "Remarks", accessor: "remarks" },
  ];

  const getRechargeData = async () => {
    try {
      const response = await apiconnector<any>(
        "GET",
        `${GET_RECHARGE}?limit=10&page=${pageNumber}`,
        {},
        {
          Authorization: `Bearer ${token}`,
        }
      );

      const data: FormData[] = response.data.data.transactions[0].data;
      setrechargeData(data);
      settotalPages(response.data.data.transactions[0].metadata[0].maxPage);
    } catch (error) {
      console.log(error);
    }
  };
  useEffect(() => {
    getRechargeData();
  }, [pageNumber]);

  const handleSearch = async (searchValue: string) => {
    try {
      const response = await apiconnector<any>(
        "GET",
        `${GET_RECHARGE}?limit=10&page=1&search=${searchValue}`,
        {},
        {
          Authorization: `Bearer ${token}`,
        }
      );
      const data: FormData[] = response.data.data.transactions[0].data;

      setrechargeData(data);
    } catch (error) {
      console.log(error);
    }
  };

  const handleExportCSV = () => {
    const headers = columns.map((c) => c.header);
    const accessors = columns.map((c) => c.accessor);

    const csvRows = [
      headers.join(","), // header row
      ...rechargeData.map((row) =>
        accessors
          .map((accessor) => {
            const value = (row as any)[accessor];
            return `"${value}"`;
          })
          .join(",")
      ),
    ];

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "recharge_requests.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div>
        <div className="bg-white rounded-xl p-6 shadow border w-full mt-5">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                Recharge Requests
                <span className="inline-block bg-blue-100 text-blue-700 text-xs font-medium px-2 py-[2px] rounded-full">
                  {rechargeData.length} requests
                </span>
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage, verify, and search through all recharge requests
              </p>
            </div>

            {role === "admin" && (
              <button
                className="flex items-center gap-2 bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 hover:brightness-110 text-white px-4 py-2 rounded-full shadow-md transition-all"
                onClick={handleExportCSV}
              >
                <CgExport />
                <span className="font-semibold">Export</span>
              </button>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
            <input
              type="text"
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by contact number..."
              className="flex-1 min-w-[250px] max-w-md border border-gray-200 rounded-full px-4 py-2 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            />
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-white rounded-full shadow-md hover:brightness-110 transition"
            >
              <PlusIcon size={18} />
              <span className="text-sm font-medium">Add Recharge</span>
            </button>
          </div>

          {/* Column Headers */}
          {/* Column Headers */}
          <div className="grid grid-cols-[1.5fr_2.5fr_1fr_1fr_2fr_2fr] gap-2 mb-6 bg-gray-100 text-gray-500 text-xs font-semibold rounded-t-xl px-4 py-2">
            <div>Contact Number</div>
            <div>Transaction Id</div>
            <div>Amount</div>
            <div>Status</div>
            <div>Remarks</div>
            <div>Attachment</div>
            {/* <div className="text-right">Action</div> */}
          </div>

          {/* Rows */}
          <div className="space-y-2">
            {rechargeData.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-[1.5fr_2.5fr_1fr_1fr_2fr_2fr] gap-2 items-center bg-white rounded-xl px-4 py-3 border border-gray-200 hover:shadow-md hover:shadow-blue-200 transition"
              >
                <div className="text-sm font-medium text-blue-700 truncate">
                  {item.contactNumber}
                </div>
                <div className="text-sm truncate">{item.transactionId}</div>
                <div className="text-sm font-medium">
                  {rupees(item.amount)}
                </div>
                <div>
                  <span
                    className={`inline-block px-2 py-1 text-xs rounded-full font-medium ${
                      item.isVerify
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.isVerify ? "Verified" : "Not Verified"}
                  </span>
                </div>
                <div className="text-sm truncate">{item.remarks || "-"}</div>
                <div className="text-sm truncate text-blue-600">
                  <a href={safeUrl(item.attachment)} target="_blank" rel="noopener noreferrer">
                    <FaDownload />
                  </a>
                </div>
                {/* <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => {
                      setedit(item);
                      setModalOpen(true);
                    }}
                    className="p-1 rounded-md bg-blue-50 hover:bg-blue-100 transition"
                  >
                    <PlusIcon size={16} className="text-blue-600" />
                  </button>
                </div> */}
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-center items-center gap-2 mt-6 flex-wrap">
            <button
              onClick={() => setpageNumber((prev) => Math.max(1, prev - 1))}
              disabled={pageNumber === 1}
              className="px-4 py-2 rounded-full border border-gray-300 bg-white hover:bg-gray-50 hover:shadow transition flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setpageNumber(i + 1)}
                className={`px-4 py-2 rounded-full border transition ${
                  pageNumber === i + 1
                    ? "bg-blue-600 text-white shadow-lg scale-105"
                    : "bg-white text-gray-700 hover:bg-blue-100 hover:text-blue-600"
                }`}
              >
                {i + 1}
              </button>
            ))}

            <button
              onClick={() =>
                setpageNumber((prev) => Math.min(totalPages, prev + 1))
              }
              disabled={pageNumber === totalPages}
              className="px-4 py-2 rounded-full border border-gray-300 bg-white hover:bg-gray-50 hover:shadow transition flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <AddRecharge
          setModalOpen={setModalOpen}
          getRechargeData={getRechargeData}
          edit={edit}
          account_id={accountId}
          setedit={setedit}
        />
      )}
    </>
  );
};

export default RechargeRequest;
