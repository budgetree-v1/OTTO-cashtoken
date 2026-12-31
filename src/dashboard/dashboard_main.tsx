import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  ArrowLeftRight,
  Users,
  ShoppingBag,
  MapPin,
  PieChart as PieChartIcon,
  Activity,
  Trophy,
  BarChart3,
  ChevronRight,
  QrCode,
  IndianRupee,
} from "lucide-react";
import { STATIC_DATA } from "../apis/all-api";
import { apiconnector } from "../utils/apiconnector";
import Cookies from "js-cookie";
import CityLeaderboardModal from "./city-leaderboard-modal";
import IndiaScanMap from "./india-scan-map";
import { toScanMapPoints } from "../utils/india-city-coords";
import { UNKNOWN_LOCATION } from "../utils/format";
import { useQrStatusRefresh } from "../utils/qr-status-events";

const CHART_GREEN = "#059669";
const PIE_COLORS = ["#064e3b", "#059669", "#34d399", "#065f46", "#10b981", "#6ee7b7"];
/** Gray for scans in no region */
const regionColor = (name: string, index: number) =>
  name === UNKNOWN_LOCATION ? "#9ca3af" : PIE_COLORS[index % PIE_COLORS.length];
const BAR_COLORS = ["#064e3b", "#059669", "#34d399", "#065f46"];

const tooltipStyle = {
  borderRadius: "12px",
  border: "1px solid #86efac",
  background: "#ffffff",
  boxShadow: "0 8px 24px rgba(6,78,59,0.1)",
};

/** Rows shown in the city chart and leaderboard. */
const TOP_CITIES = 6;

const formatNumber = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}k` : n.toLocaleString("en-IN");

const formatRupee = (n: number) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type ReportsMetrics = {
  totalQrs: number;
  activeQrs: number;
  inactiveQrs: number;
  scannedQrs: number;
  unscannedQrs: number;
  utilizationRate: string;
  scannedAmount: number;
  /** Unscanned, and can still be claimed */
  payableAmount: number;
  /** Unscanned, but the code or its campaign is switched off */
  disabledAmount: number;
};

type CityRow = { location: string; scans: number; lat?: number; lon?: number };
type RegionRow = { regionType: string; scans: number; percentage: number };

const emptyReportsMetrics = (): ReportsMetrics => ({
  totalQrs: 0,
  activeQrs: 0,
  inactiveQrs: 0,
  scannedQrs: 0,
  unscannedQrs: 0,
  utilizationRate: "0.00",
  scannedAmount: 0,
  payableAmount: 0,
  disabledAmount: 0,
});

export default function DashboardMain() {
  const { GET_STATIC_DATA, GET_SCAN_LOCATIONS, GET_SCAN_MIX, GET_QR_STATISTICS, GET_CHARGE_SATISTICS } =
    STATIC_DATA;
  const token = Cookies.get("access_token");
  const name = localStorage.getItem("name")?.split(" ")[0] || "there";

  const [staticData, setstaticData] = useState({
    transactions: 0,
    customers: 0,
    orders: 0,
    transactionBreakdown: {
      paid: { count: 0 },
      pending: { count: 0 },
      failed: { count: 0 },
    },
  });

  const [locationScanData, setLocationScanData] = useState<CityRow[]>([]);
  const [scanLocationStats, setScanLocationStats] = useState({
    period: "All time",
    totalScans: 0,
    totalCities: 0,
    avgScansPerCity: 0,
    unknownLocationScans: 0,
  });

  const [scanShare, setScanShare] = useState<
    { name: string; value: number }[]
  >([
    { name: "Metro", value: 0 },
    { name: "Tier 1", value: 0 },
    { name: "Tier 2/3", value: 0 },
  ]);

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const closeLeaderboard = useCallback(() => setShowLeaderboard(false), []);

  const [isScanLocationsLoading, setIsScanLocationsLoading] = useState(true);
  const [isScanMixLoading, setIsScanMixLoading] = useState(true);
  const [isReportsLoading, setIsReportsLoading] = useState(true);
  const [reportsMetrics, setReportsMetrics] = useState<ReportsMetrics>(emptyReportsMetrics);

  const [scanMixStats, setScanMixStats] = useState<{
    period: string;
    totalScans: number;
    distribution: RegionRow[];
  }>({
    period: "All time",
    totalScans: 0,
    distribution: [],
  });

  // Raised to load everything again, without the loading spinners
  const [refreshes, setRefreshes] = useState(0);
  useQrStatusRefresh(() => setRefreshes((n) => n + 1));

  useEffect(() => {
    const firstLoad = refreshes === 0;
    const fetchData = async () => {
      try {
        const response = await apiconnector<any>(
          "GET",
          `${GET_STATIC_DATA}`,
          {},
          { Authorization: `Bearer ${token}` }
        );
        const data = response.data.data.data;
        setstaticData((prev) => ({ ...prev, ...data }));
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    const fetchScanLocations = async () => {
      try {
        setIsScanLocationsLoading(firstLoad);
        const response = await apiconnector<any>(
          "GET",
          `${GET_SCAN_LOCATIONS}`,
          {},
          { Authorization: `Bearer ${token}` }
        );
        const apiData = response.data.data.data;
        // Every named city: the same scope as totalCities and avgScansPerCity
        const transformedData = apiData.cities.map(
          (city: { city: string; scans: number; lat: number; lon: number }) => ({
            location: city.city,
            scans: city.scans,
            lat: city.lat,
            lon: city.lon,
          })
        );
        setLocationScanData(transformedData);
        setScanLocationStats({
          period: apiData.period,
          totalScans: apiData.totalScans,
          totalCities: apiData.totalCities,
          avgScansPerCity: apiData.avgScansPerCity,
          unknownLocationScans: apiData.unknownLocationScans,
        });
      } catch (error) {
        console.error("Error fetching scan locations:", error);
      }
      setIsScanLocationsLoading(false);
    };

    const fetchScanMix = async () => {
      try {
        setIsScanMixLoading(firstLoad);
        const response = await apiconnector<any>(
          "GET",
          `${GET_SCAN_MIX}`,
          {},
          { Authorization: `Bearer ${token}` }
        );
        const apiData = response.data.data.data;
        const transformedData = apiData.distribution.map(
          (item: { regionType: string; percentage: number }) => ({
            name: item.regionType,
            value: item.percentage,
          })
        );
        setScanShare(transformedData);
        setScanMixStats({
          period: apiData.period,
          totalScans: apiData.totalScans,
          distribution: apiData.distribution,
        });
      } catch (error) {
        console.error("Error fetching scan mix:", error);
      }
      setIsScanMixLoading(false);
    };

    const fetchReportsMetrics = async () => {
      try {
        setIsReportsLoading(firstLoad);
        const [qrStatisticsResponse, chargeStatisticsResponse] = await Promise.allSettled([
          apiconnector<any>("GET", GET_QR_STATISTICS, {}, { Authorization: `Bearer ${token}` }),
          apiconnector<any>("GET", GET_CHARGE_SATISTICS, {}, { Authorization: `Bearer ${token}` }),
        ]);

        const qrStatisticsData =
          qrStatisticsResponse.status === "fulfilled"
            ? qrStatisticsResponse.value.data?.data.data || {}
            : {};
        const chargeStatisticsData =
          chargeStatisticsResponse.status === "fulfilled"
            ? chargeStatisticsResponse.value.data?.data || {}
            : {};

        // A failed refresh must not turn good figures into zeros
        if (!firstLoad && [qrStatisticsResponse, chargeStatisticsResponse].some((r) => r.status === "rejected"))
          return;
        const amounts = chargeStatisticsData?.data?.summary ?? {};

        setReportsMetrics({
          totalQrs: qrStatisticsData.totalQRs ?? 0,
          activeQrs: qrStatisticsData.activeQRs ?? 0,
          inactiveQrs: qrStatisticsData.inactiveQRs ?? 0,
          scannedQrs: qrStatisticsData.scannedQRs ?? 0,
          unscannedQrs: qrStatisticsData.unscannedQRs ?? 0,
          utilizationRate: qrStatisticsData.utilizationRate || "0.00",
          scannedAmount: amounts.scannedAmount ?? 0,
          payableAmount: amounts.payableAmount ?? 0,
          disabledAmount: amounts.disabledAmount ?? 0,
        });
      } catch (error) {
        console.error("Error fetching reports metrics:", error);
      }
      setIsReportsLoading(false);
    };

    fetchData();
    fetchScanLocations();
    fetchScanMix();
    fetchReportsMetrics();
  }, [refreshes, token, GET_STATIC_DATA, GET_SCAN_LOCATIONS, GET_SCAN_MIX, GET_QR_STATISTICS, GET_CHARGE_SATISTICS]);

  const distribution: RegionRow[] =
    scanMixStats.distribution.length > 0
      ? scanMixStats.distribution
      : [
          { regionType: "Metro", scans: 0, percentage: 0 },
          { regionType: "Tier 1", scans: 0, percentage: 0 },
          { regionType: "Tier 2/3", scans: 0, percentage: 0 },
        ];

  const analytics = useMemo(() => {
    const sortedCities = [...locationScanData].sort((a, b) => b.scans - a.scans);
    const topCity = sortedCities[0] ?? { location: "—", scans: 0 };
    const secondCity = sortedCities[1] ?? { location: "—", scans: 0 };

    // Every city that shares the lowest count, not just one of them
    const lowestScans = sortedCities[sortedCities.length - 1]?.scans ?? 0;
    const leastCities = sortedCities.filter((city) => city.scans === lowestScans);

    const topRegion = [...distribution].sort((a, b) => b.scans - a.scans)[0] ?? {
      regionType: "—",
      scans: 0,
      percentage: 0,
    };

    const totalScans = scanLocationStats.totalScans || 0;
    const topCityShare =
      totalScans > 0 ? Math.round((topCity.scans / totalScans) * 100) : 0;

    return {
      sortedCities,
      topCity,
      secondCity,
      topRegion,
      topCityShare,
      lowestScans,
      leastCities,
      lowestShare: totalScans > 0 ? ((lowestScans / totalScans) * 100).toFixed(1) : "0.0",
    };
  }, [locationScanData, distribution, scanLocationStats]);

  const { paid, pending, failed } = staticData.transactionBreakdown;
  const statCards = [
    {
      title: "Total Transactions",
      path: "/dashboard/transactions",
      value: staticData.transactions,
      outcomes: true,
      icon: ArrowLeftRight,
      accent: "from-[#064e3b] to-[#065f46]",
    },
    {
      title: "Customer Count",
      path: "/dashboard/customers",
      value: staticData.customers,
      icon: Users,
      accent: "from-[#047857] to-[#059669]",
    },
    {
      title: "Total Campaigns",
      path: "/dashboard/campaign",
      value: staticData.orders,
      icon: ShoppingBag,
      accent: "from-[#065f46] to-[#10b981]",
    },
  ];

  // const quickActions = [
  //   {
  //     label: "Create Campaign",
  //     desc: "Launch new QR campaign",
  //     path: "/dashboard/campaign",
  //     icon: Wand2,
  //     roles: ["admin", "user"],
  //     color: "bg-emerald-50 text-[#064e3b]",
  //   },
  //   {
  //     label: "Transactions",
  //     desc: "View payment history",
  //     path: "/dashboard/transactions",
  //     icon: History,
  //     roles: ["admin", "user"],
  //     color: "bg-emerald-50 text-[#065f46]",
  //   },
  //   {
  //     label: "Users",
  //     desc: "Manage team access",
  //     path: "/dashboard/user",
  //     icon: Users,
  //     roles: ["admin"],
  //     color: "bg-emerald-50 text-[#047857]",
  //   },
  //   {
  //     label: "Products",
  //     desc: "Edit product catalog",
  //     path: "/dashboard/product-management",
  //     icon: FaBox,
  //     roles: ["admin", "user"],
  //     color: "bg-emerald-50 text-[#064e3b]",
  //     isReactIcon: true,
  //   },
  //   {
  //     label: "Outlets",
  //     desc: "Manage store locations",
  //     path: "/dashboard/outlet-management",
  //     icon: FaStore,
  //     roles: ["admin", "user"],
  //     color: "bg-emerald-50 text-[#065f46]",
  //     isReactIcon: true,
  //   },
  //   {
  //     label: "Fund Source",
  //     desc: "Bank & wallet setup",
  //     path: "/dashboard/bank-account",
  //     icon: BsBank,
  //     roles: ["admin", "user"],
  //     color: "bg-emerald-50 text-[#047857]",
  //     isReactIcon: true,
  //   },
  //   {
  //     label: "Reports",
  //     desc: "Download insights",
  //     path: "/dashboard/reports",
  //     icon: FileBarChart,
  //     roles: ["admin"],
  //     color: "bg-emerald-50 text-[#064e3b]",
  //   },
  // ].filter((item) => role && item.roles.includes(role));

  const remainingCities = Math.max(analytics.sortedCities.length - TOP_CITIES, 0);
  const remainingScans =
    scanLocationStats.totalScans -
    analytics.sortedCities.slice(0, TOP_CITIES).reduce((sum, c) => sum + c.scans, 0);

  const maxCityScans = analytics.sortedCities[0]?.scans || 1;

  const qrBarData = useMemo(
    () => [
      { name: "Active", count: reportsMetrics.activeQrs },
      { name: "Inactive", count: reportsMetrics.inactiveQrs },
      { name: "Scanned", count: reportsMetrics.scannedQrs },
      { name: "Unscanned", count: reportsMetrics.unscannedQrs },
    ],
    [reportsMetrics]
  );

  const scanPieData = useMemo(() => {
    const items = [
      { name: "Scanned", value: reportsMetrics.scannedQrs },
      { name: "Unscanned", value: reportsMetrics.unscannedQrs },
    ].filter((d) => d.value > 0);
    return items.length > 0 ? items : [{ name: "No scans yet", value: 1 }];
  }, [reportsMetrics.scannedQrs, reportsMetrics.unscannedQrs]);

  const financialBarData = useMemo(
    () => [
      { name: "Scanned", amount: reportsMetrics.scannedAmount },
      { name: "Available", amount: reportsMetrics.payableAmount },
      { name: "Switched off", amount: reportsMetrics.disabledAmount },
    ],
    [reportsMetrics]
  );

  const hasScanData = reportsMetrics.scannedQrs + reportsMetrics.unscannedQrs > 0;

  const scanMapPoints = useMemo(
    () => toScanMapPoints(locationScanData),
    [locationScanData]
  );

  const ChartLoadingOverlay = () => (
    <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-xl z-10">
      <div className="flex items-center gap-2 text-sm text-[#065f46]">
        <div className="w-4 h-4 border-2 border-emerald-200 border-t-[#064e3b] rounded-full animate-spin" />
        Loading chart...
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-8">
      {showLeaderboard && (
        <CityLeaderboardModal
          cities={analytics.sortedCities}
          totalScans={scanLocationStats.totalScans}
          unknownLocationScans={scanLocationStats.unknownLocationScans}
          period={scanLocationStats.period}
          onClose={closeLeaderboard}
        />
      )}

      {/* Overview banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="dash-banner relative overflow-hidden p-6 sm:p-8 text-white"
      >
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute -right-4 bottom-0 w-32 h-32 rounded-full bg-white/5" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-emerald-200/80 text-sm font-medium">
              Overview · {scanLocationStats.period}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1">
              Hello, {name}
            </h2>
            <p className="text-white/75 text-sm mt-2 max-w-lg">
              Top city{" "}
              <span className="text-white font-semibold">{analytics.topCity.location}</span>{" "}
              leads with{" "}
              <span className="text-white font-semibold">
                {analytics.topCity.scans.toLocaleString("en-IN")} scans
              </span>{" "}
              ({analytics.topCityShare}% of total).
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {[
              {
                label: "QR codes scanned",
                value: reportsMetrics.scannedQrs,
                hint: "QR codes that have been redeemed",
              },
              {
                label: "Transactions",
                value: staticData.transactions,
                hint: "Payment attempts. One QR code can have several if a payment failed",
              },
              {
                label: "With location",
                value: scanLocationStats.totalScans,
                hint: "Transactions with a valid location. City and region figures use these",
              },
              { label: "Cities", value: scanLocationStats.totalCities, hint: "Cities with at least one scan" },
            ].map(({ label, value, hint }) => (
              <div
                key={label}
                title={hint}
                className="bg-white/10 backdrop-blur border border-white/15 rounded-xl px-4 py-3 text-center min-w-[100px]"
              >
                <p className="text-[10px] uppercase tracking-wider text-emerald-200/70">{label}</p>
                <p className="text-xl font-bold mt-0.5">{formatNumber(value)}</p>
              </div>
            ))}
            <div className="bg-white/10 backdrop-blur border border-white/15 rounded-xl px-4 py-3 text-center min-w-[100px]">
              <p className="text-[10px] uppercase tracking-wider text-emerald-200/70">Top Region</p>
              <p className="text-sm font-bold mt-1">{analytics.topRegion.regionType}</p>
            </div>
          </div>
        </div>
      </motion.div>

     

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
          >
            <div className="dash-stat-card p-5 h-full relative">
            <div className="flex items-start justify-between">
              <div
                className={`w-11 h-11 rounded-xl bg-gradient-to-br ${stat.accent} flex items-center justify-center shadow-lg shadow-emerald-900/15`}
              >
                <stat.icon size={20} className="text-white" />
              </div>
              <ChevronRight size={16} className="text-emerald-500" />
            </div>
            <p className="text-xs font-medium text-gray-400 mt-4 uppercase tracking-wide">
              {/* The link covers the whole card */}
              <Link
                to={stat.path}
                className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-[#059669]"
              >
                {stat.title}
              </Link>
            </p>
            <p className="text-3xl font-bold text-[#064e3b] mt-1">
              {stat.value.toLocaleString("en-IN")}
            </p>
            {stat.outcomes && (
              <p className="relative z-10 text-xs text-gray-500 mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                {[
                  { status: "paid", label: "paid", count: paid.count },
                  { status: "pending", label: "pending", count: pending.count },
                  { status: "failed", label: "failed", count: failed.count },
                ].map(({ status, label, count }) => (
                  <Link
                    key={status}
                    to={`${stat.path}?status=${status}`}
                    className="font-semibold text-[#065f46] hover:underline"
                  >
                    {count.toLocaleString("en-IN")} {label}
                  </Link>
                ))}
              </p>
            )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Analytics insights */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 size={18} className="text-[#064e3b]" />
          <h3 className="text-base font-bold text-[#064e3b]">Key Analytics</h3>
        </div>
        <div
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          {/* Featured — most scanned city */}
          <div className="dash-insight-featured p-5 sm:col-span-2 xl:col-span-1 relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/5" />
            <div className="flex items-center gap-2 mb-3">
              <Trophy size={16} className="text-emerald-200" />
              <span className="text-[10px] font-semibold uppercase tracking-widest text-emerald-200/80">
                Most Scanned City
              </span>
            </div>
            {isScanLocationsLoading ? (
              <div className="h-16 flex items-center">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            ) : (
              <>
                <p className="text-2xl font-bold truncate">{analytics.topCity.location}</p>
                <p className="text-3xl font-bold mt-1 text-emerald-100">
                  {analytics.topCity.scans.toLocaleString("en-IN")}
                  <span className="text-sm font-medium text-white/60 ml-2">scans</span>
                </p>
                <p className="text-xs text-emerald-200/70 mt-2">
                  {analytics.topCityShare}% of all scans
                </p>
              </>
            )}
          </div>


        

          <div className="dash-insight-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity size={16} className="text-[#065f46]" />
              <span className="dash-section-label">Avg per City</span>
            </div>
            <p className="text-2xl font-bold text-[#064e3b]">
              {scanLocationStats.avgScansPerCity.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-400 mt-2">scans per city</p>
          </div>

          <div className="dash-insight-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <MapPin size={16} className="text-[#065f46]" />
              <span className="dash-section-label">Least Scanned City</span>
            </div>
            {isScanLocationsLoading ? (
              <div className="w-4 h-4 border-2 border-emerald-200 border-t-[#064e3b] rounded-full animate-spin" />
            ) : analytics.sortedCities.length < 2 ? (
              <>
                <p className="text-2xl font-bold text-[#064e3b]">N/A</p>
                <p className="text-xs text-gray-400 mt-2">Needs scans from at least two cities</p>
              </>
            ) : (
              <>
                <p className="text-lg font-bold text-[#064e3b] max-h-24 overflow-y-auto">
                  {analytics.leastCities.map((city) => city.location).join(", ")}
                </p>
                <p className="text-2xl font-bold text-[#064e3b] mt-1">
                  {analytics.lowestScans.toLocaleString("en-IN")}
                  <span className="text-sm font-medium text-gray-400 ml-2">
                    {analytics.lowestScans === 1 ? "scan" : "scans"}
                    {analytics.leastCities.length > 1 && " each"}
                  </span>
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  {analytics.leastCities.length > 1 &&
                    `${analytics.leastCities.length} cities tied · `}
                  {analytics.lowestShare}% of all scans
                  {analytics.leastCities.length > 1 && " each"}
                </p>
              </>
            )}
          </div>

          <Link
            to="/dashboard/reports"
            className="dash-insight-card p-5 flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-[#059669]"
          >
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 size={16} className="text-[#065f46]" />
                <span className="dash-section-label">Reports</span>
              </div>
            </div>
            <span className="flex items-center gap-1 text-sm font-semibold text-[#065f46]">
              View Full Report
              <ChevronRight size={16} />
            </span>
          </Link>
        </div>
      </motion.div>

      {/* Charts + city leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="dash-chart-card p-6 xl:col-span-2"
        >
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <MapPin size={18} className="text-[#064e3b]" />
              </div>
              <div>
                <p className="dash-section-label">Scans by location</p>
                <h3 className="text-lg font-bold text-gray-900 mt-0.5">
                  Top performing cities
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  {scanLocationStats.period}
                </p>
              </div>
            </div>
            <span className="dash-badge text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-pulse" />
              Live
            </span>
          </div>

          <div className="h-72 xl:h-96 relative">
            {isScanLocationsLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-xl z-10">
                <div className="flex items-center gap-2 text-sm text-[#065f46]">
                  <div className="w-4 h-4 border-2 border-emerald-200 border-t-[#064e3b] rounded-full animate-spin" />
                  Loading chart...
                </div>
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.sortedCities.slice(0, TOP_CITIES)} margin={{ left: -10, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ebe8" vertical={false} />
                <XAxis
                  dataKey="location"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#6b7280", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#6b7280", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #86efac",
                    background: "#ffffff",
                    boxShadow: "0 8px 24px rgba(6,78,59,0.1)",
                  }}
                  cursor={{ fill: "rgba(5,150,105,0.06)" }}
                />
                <Bar dataKey="scans" radius={[6, 6, 0, 0]} fill={CHART_GREEN} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* City leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.18 }}
          className="dash-chart-card p-6"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Trophy size={18} className="text-[#064e3b]" />
            </div>
            <div>
              <p className="dash-section-label">City leaderboard</p>
              <h3 className="text-lg font-bold text-gray-900 mt-0.5">Top scanned cities</h3>
            </div>
          </div>

          {isScanLocationsLoading ? (
            <div className="flex justify-center py-16">
              <div className="w-5 h-5 border-2 border-emerald-200 border-t-[#064e3b] rounded-full animate-spin" />
            </div>
          ) : analytics.sortedCities.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-12">No city data yet</p>
          ) : (
            <div className="space-y-4">
              {analytics.sortedCities.slice(0, TOP_CITIES).map((city, idx) => {
                const pct = Math.round((city.scans / maxCityScans) * 100);
                const share =
                  scanLocationStats.totalScans > 0
                    ? Math.round((city.scans / scanLocationStats.totalScans) * 100)
                    : 0;
                return (
                  <div key={city.location}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0
                            ${idx === 0 ? "bg-[#064e3b] text-white" : "bg-emerald-50 text-[#065f46]"}`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-gray-800 truncate">
                          {city.location}
                        </span>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <span className="text-sm font-bold text-[#064e3b]">
                          {city.scans.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[10px] text-gray-400 ml-1">({share}%)</span>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-emerald-50 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, backgroundColor: idx === 0 ? "#064e3b" : "#059669" }}
                      />
                    </div>
                  </div>
                );
              })}
              {remainingScans > 0 && (
                <p className="text-xs text-gray-400">
                  {remainingCities > 0 &&
                    `${remainingCities} more ${remainingCities === 1 ? "city" : "cities"}`}
                  {remainingCities > 0 && scanLocationStats.unknownLocationScans > 0 && " and "}
                  {scanLocationStats.unknownLocationScans > 0 && "Unknown Location"}:{" "}
                  {remainingScans.toLocaleString("en-IN")} scans
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowLeaderboard(true)}
            className="mt-5 w-full flex items-center justify-center gap-1.5 text-sm font-semibold text-[#065f46] hover:text-[#064e3b] transition-colors py-2 rounded-lg hover:bg-emerald-50"
          >
            View Full Leaderboard
            <ChevronRight size={14} />
          </button>
        </motion.div>
      </div>

      {/* Pie chart row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2 }}
          className="dash-chart-card p-6 lg:col-span-1 flex flex-col"
        >
          <div className="flex items-start gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <PieChartIcon size={18} className="text-[#064e3b]" />
            </div>
            <div>
              <p className="dash-section-label">Scan mix</p>
              <h3 className="text-lg font-bold text-gray-900 mt-0.5">
                Region distribution
              </h3>
            </div>
          </div>

          <div className="flex-1 flex items-center gap-4">
          <div className="h-36 w-36 shrink-0 relative">
            {isScanMixLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-xl z-10">
                <div className="w-4 h-4 border-2 border-emerald-200 border-t-[#064e3b] rounded-full animate-spin" />
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={scanShare}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={64}
                  paddingAngle={3}
                >
                  {scanShare.map((entry, index) => (
                    <Cell key={entry.name} fill={regionColor(entry.name, index)} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #86efac",
                    background: "#ffffff",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex-1 space-y-2.5">
            {scanShare.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5 text-gray-600">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: regionColor(item.name, idx) }}
                  />
                  {item.name}
                </div>
                <span className="font-bold text-[#064e3b]">{item.value}%</span>
              </div>
            ))}
          </div>
          </div>
        </motion.div>

        {/* Region breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.25 }}
          className="lg:col-span-2 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-[#064e3b]" />
            <h3 className="text-base font-bold text-[#064e3b]">Region Analytics</h3>
            <span className="text-xs text-gray-400 ml-1">· {scanMixStats.period}</span>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "Scans with location", value: scanMixStats.totalScans },
              { label: "Cities", value: scanLocationStats.totalCities },
              { label: "Top city share", value: `${analytics.topCityShare}%` },
            ].map((item) => (
              <div key={item.label} className="dash-stat-card p-4 flex flex-col justify-center">
                <span className="dash-section-label">{item.label}</span>
                <span className="text-xl font-bold text-[#064e3b] mt-2 block">
                  {typeof item.value === "number"
                    ? item.value.toLocaleString("en-IN")
                    : item.value}
                </span>
              </div>
            ))}
          </div>

          <div className={`flex-1 grid grid-cols-1 gap-4 ${distribution.length > 3 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {distribution.map((item, idx) => (
              <div key={item.regionType} className="dash-chart-card p-5 flex flex-col justify-center">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="dash-section-label">{item.regionType}</p>
                    <p className="text-lg font-bold text-[#064e3b] mt-1">
                      {item.scans.toLocaleString("en-IN")}{" "}
                      <span className="text-sm font-medium text-gray-400">{item.scans === 1 ? "scan" : "scans"}</span>
                    </p>
                  </div>
                  <span
                    className="text-sm font-bold px-2.5 py-1 rounded-lg"
                    style={{
                      backgroundColor: `${regionColor(item.regionType, idx)}18`,
                      color: regionColor(item.regionType, idx),
                    }}
                  >
                    {item.percentage}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-emerald-50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: regionColor(item.regionType, idx),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* QR & financial reports charts */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.28 }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <QrCode size={18} className="text-[#064e3b]" />
            <h3 className="text-base font-bold text-[#064e3b]">QR & Financial Overview</h3>
          </div>
          <Link
            to="/dashboard/reports"
            className="flex items-center gap-1 text-xs font-semibold text-[#065f46] hover:text-[#064e3b] transition-colors"
          >
            Full reports
            <ChevronRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="dash-chart-card p-6 xl:col-span-2"
          >
            <div className="flex items-start gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <BarChart3 size={18} className="text-[#064e3b]" />
              </div>
              <div>
                <p className="dash-section-label">QR metrics</p>
                <h3 className="text-lg font-bold text-gray-900 mt-0.5">QR code comparison</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  {reportsMetrics.totalQrs.toLocaleString("en-IN")} total ·{" "}
                  {reportsMetrics.utilizationRate}% scanned
                </p>
              </div>
            </div>
            <div className="h-72 relative">
              {isReportsLoading && <ChartLoadingOverlay />}
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={qrBarData} margin={{ left: -10, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5ebe8" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#6b7280", fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#6b7280", fontSize: 11 }}
                  />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(5,150,105,0.06)" }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
                    {qrBarData.map((entry, index) => (
                      <Cell key={entry.name} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.32 }}
            className="dash-chart-card p-6"
          >
            <div className="flex items-start gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <PieChartIcon size={18} className="text-[#064e3b]" />
              </div>
              <div>
                <p className="dash-section-label">QR codes</p>
                <h3 className="text-lg font-bold text-gray-900 mt-0.5">Scanned vs unscanned</h3>
              </div>
            </div>
            <div className="h-52 relative">
              {isReportsLoading && <ChartLoadingOverlay />}
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={scanPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={hasScanData ? 3 : 0}
                  >
                    {scanPieData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={hasScanData ? PIE_COLORS[index % PIE_COLORS.length] : "#e5ebe8"}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {hasScanData ? (
                scanPieData.map((item, idx) => {
                  const total = reportsMetrics.scannedQrs + reportsMetrics.unscannedQrs;
                  const share = total > 0 ? Math.round((item.value / total) * 1000) / 10 : 0;
                  return (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        {item.name}
                      </div>
                      <span className="font-bold text-[#064e3b]">
                        {item.value.toLocaleString("en-IN")} ({share}%)
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-gray-400 text-center py-2">No scan data yet</p>
              )}
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.34 }}
            className="dash-chart-card p-6 flex flex-col"
          >
            <div className="flex items-start gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <IndianRupee size={18} className="text-[#064e3b]" />
              </div>
              <div>
                <p className="dash-section-label">Financial</p>
                <h3 className="text-lg font-bold text-gray-900 mt-0.5">Amount breakdown</h3>
              </div>
            </div>
            <div className="flex-1 min-h-64 relative">
              {isReportsLoading && <ChartLoadingOverlay />}
              <div className="absolute inset-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financialBarData} margin={{ left: -10, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5ebe8" vertical={false} />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#6b7280", fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#6b7280", fontSize: 11 }}
                    tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "rgba(5,150,105,0.06)" }}
                    formatter={(value: number) => [formatRupee(value), "Amount"]}
                  />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]} fill={CHART_GREEN} maxBarSize={64} />
                </BarChart>
              </ResponsiveContainer>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.36 }}
            className="dash-chart-card p-6 lg:col-span-2"
          >
            <div className="flex items-start gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <MapPin size={18} className="text-[#064e3b]" />
              </div>
              <div>
                <p className="dash-section-label">Location mapping</p>
                <h3 className="text-lg font-bold text-gray-900 mt-0.5">India scan map</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  {scanLocationStats.period} · {scanMapPoints.length} cities plotted
                </p>
              </div>
            </div>
            <IndiaScanMap
              cities={locationScanData}
              loading={isScanLocationsLoading}
              height="460px"
            />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
