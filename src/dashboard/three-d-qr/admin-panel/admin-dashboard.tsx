import { useEffect, useState } from "react";
import { FaBox, FaQrcode, FaExclamationTriangle } from "react-icons/fa";
import { apiconnector } from "../../../utils/apiconnector";
import { PRODUCT_URL, STATIC_DATA } from "../../../apis/all-api";
import Cookies from "js-cookie";
import { getReports } from "../storage";
import { getScanLogs } from "../storage";

const AdminDashboard = () => {
  const token = Cookies.get("access_token");
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalScans: 0,
    fakeAlerts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [productsRes, qrStatsRes] = await Promise.allSettled([
          apiconnector<any>(
            "GET",
            `${PRODUCT_URL.GET_PRODUCTS_URL}?limit=1&page=1`,
            {},
            { Authorization: `Bearer ${token}` }
          ),
          apiconnector<any>(
            "GET",
            STATIC_DATA.GET_QR_STATISTICS,
            {},
            { Authorization: `Bearer ${token}` }
          ),
        ]);

        let totalProducts = 0;
        if (productsRes.status === "fulfilled") {
          const data = productsRes.value?.data?.data;
          if (Array.isArray(data)) totalProducts = data.length;
          else if (data?.data?.[0]?.metadata?.[0]?.total)
            totalProducts = data.data[0].metadata[0].total;
        }

        let totalScans = getScanLogs().length;
        if (qrStatsRes.status === "fulfilled") {
          totalScans =
            qrStatsRes.value?.data?.data?.scannedQrs ?? totalScans;
        }

        const fakeAlerts =
          getReports().filter((r) => r.status === "pending").length +
          getScanLogs().filter(
            (l: { status: string }) =>
              l.status === "fake" || l.status === "suspicious"
          ).length;

        setStats({ totalProducts, totalScans, fakeAlerts });
      } catch {
        setStats({
          totalProducts: 0,
          totalScans: getScanLogs().length,
          fakeAlerts: getReports().filter((r) => r.status === "pending")
            .length,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [token]);

  const cards = [
    {
      label: "Total Products",
      value: stats.totalProducts,
      icon: FaBox,
      color: "from-blue-500 to-blue-700",
    },
    {
      label: "Total Scans",
      value: stats.totalScans,
      icon: FaQrcode,
      color: "from-green-500 to-green-700",
    },
    {
      label: "Fake Scan Alerts",
      value: stats.fakeAlerts,
      icon: FaExclamationTriangle,
      color: "from-red-500 to-red-700",
    },
  ];

  return (
    <div>
      <h2 className="mb-1 text-xl font-bold text-gray-800">Dashboard</h2>
      <p className="mb-6 text-sm text-gray-500">3.1 Admin Dashboard</p>

      {loading ? (
        <p className="text-gray-500">Loading dashboard...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map((card) => (
            <div
              key={card.label}
              className={`rounded-xl bg-gradient-to-br ${card.color} p-5 text-white shadow-md`}
            >
              <card.icon className="mb-3 text-2xl opacity-80" />
              <p className="text-3xl font-bold">{card.value}</p>
              <p className="mt-1 text-sm opacity-90">{card.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
