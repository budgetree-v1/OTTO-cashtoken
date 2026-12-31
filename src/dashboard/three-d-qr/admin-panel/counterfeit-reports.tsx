import { useEffect, useState } from "react";
import { formattedDate } from "../../../utils/date-formatter";
import { getReports, updateReportStatus } from "../storage";
import type { CounterfeitReport } from "../types";
import toast from "react-hot-toast";

const CounterfeitReports = () => {
  const [reports, setReports] = useState<CounterfeitReport[]>([]);

  const loadReports = () => setReports(getReports());

  useEffect(() => {
    loadReports();
  }, []);

  const updateStatus = (id: string, status: "pending" | "resolved") => {
    updateReportStatus(id, status);
    loadReports();
    toast.success(`Report marked as ${status}`);
  };

  return (
    <div>
      <h2 className="mb-1 text-xl font-bold text-gray-800">
        Counterfeit Reports
      </h2>
      <p className="mb-6 text-sm text-gray-500">
        3.5 User reports with status & action management
      </p>

      <div className="space-y-3">
        {reports.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
            No counterfeit reports yet. Submit a report from the User App.
          </div>
        ) : (
          reports.map((report) => (
            <div
              key={report.id}
              className="rounded-xl border border-gray-200 bg-white p-4"
            >
              <div className="mb-2 flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-800">
                    {report.productName}
                  </p>
                  <p className="text-xs text-gray-500">{report.brand}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs capitalize ${
                    report.status === "pending"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {report.status}
                </span>
              </div>
              <p className="mb-2 text-sm text-gray-600">{report.comment}</p>
              {report.imageName && (
                <p className="mb-2 text-xs text-gray-400">
                  Attachment: {report.imageName}
                </p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {formattedDate(report.submittedAt)}
                </span>
                {report.status === "pending" && (
                  <button
                    onClick={() => updateStatus(report.id, "resolved")}
                    className="rounded-full bg-blue-700 px-3 py-1 text-xs text-white hover:bg-blue-800"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CounterfeitReports;
