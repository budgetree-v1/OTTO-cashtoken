import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2, RefreshCw, TriangleAlert } from "lucide-react";
import { REPORTS } from "../apis/all-api";
import { DateFilter, SelectFilter } from "../components/form";
import PremiumLoader from "../components/premium-loader";
import { api, cleanParams, errorMessage } from "../utils/api";
import { dateTime, NA, UNKNOWN_LOCATION } from "../utils/format";
import { useQrStatusRefresh } from "../utils/qr-status-events";
import IndiaScanMap from "./india-scan-map";
import DownloadCentre from "./reports/download-centre";
import { BarList, ChartCard, Empty, Heatmap, Metrics, Section, Tabs } from "./reports/parts";
import RecordsModal from "./reports/records-modal";
import {
  type Analytics,
  campaignName,
  count,
  dayLabel,
  type Drill,
  type Filters,
  monthLabel,
  NO_FILTERS,
  percent,
  type Period,
  periodLabel,
  rupees,
  SERIES,
  shortCount,
  shortRupees,
  STATUS,
} from "./reports/shared";

const AXIS = { tickLine: false, axisLine: false, tick: { fill: "#6b7280", fontSize: 11 } } as const;
const GRID = { stroke: "#e5ebe8", vertical: false } as const;
const CURSOR = { fill: "rgba(5,150,105,0.08)" };
const TOOLTIP = {
  borderRadius: 12,
  border: "1px solid #e5ebe8",
  boxShadow: "0 8px 24px rgba(6,78,59,0.1)",
  fontSize: 12,
};
const LEGEND = {
  iconType: "circle",
  iconSize: 8,
  wrapperStyle: { fontSize: 12 },
  // In the order of the bars, not by name
  itemSorter: () => 0,
  formatter: (name: string) => <span className="text-gray-600">{name}</span>,
} as const;
const options = (values: string[]) => values.map((value) => ({ value, label: value }));
const chosen = <K extends string>(values: Record<K, string>) =>
  (Object.entries(values) as [K, string][]).map(([value, label]) => ({ value, label }));

const MEASURES = { transactions: "Transactions", customers: "Customers", paid: "Paid out" };
type Measure = keyof typeof MEASURES;
const INTERVALS = { day: "Daily", week: "Weekly", month: "Monthly" };
const PLACES = { cities: "City", states: "State", regions: "Region" };
type PlaceKind = keyof typeof PLACES;
const PLACE_FILTER = { cities: "city", states: "state", regions: "region" } as const;
const RANKS = { top: "Top", least: "Least" };

/** The day in India, `ago` days back */
const indianDay = (ago = 0) =>
  new Date(Date.now() - ago * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const RANGES = [
  { label: "Last 7 days", days: 6 },
  { label: "Last 30 days", days: 29 },
  { label: "Last 90 days", days: 89 },
];

const Reports = () => {
  const isAdmin = localStorage.getItem("role") === "admin";
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [interval, setInterval] = useState("");
  const [refreshes, setRefreshes] = useState(0);
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [drill, setDrill] = useState<Drill | null>(null);
  const [measure, setMeasure] = useState<Measure>("transactions");
  const [rank, setRank] = useState<keyof typeof RANKS>("top");
  const [placeKind, setPlaceKind] = useState<PlaceKind>("cities");

  useQrStatusRefresh(() => setRefreshes((n) => n + 1));

  useEffect(() => {
    let stale = false;
    setLoading(true);
    // Typing a date changes it several times
    const timer = setTimeout(async () => {
      try {
        const answer = await api<{ data: Analytics }>("GET", REPORTS.ANALYTICS, {
          params: cleanParams({ ...filters, interval }),
        });
        if (stale) return;
        setData(answer.data);
        setError("");
      } catch (failure) {
        if (stale) return;
        console.error("Error fetching the report:", failure);
        setError(errorMessage(failure, "The report could not be loaded."));
      }
      setLoading(false);
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [filters, interval, refreshes]);

  const set = (key: keyof Filters) => (value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const ranked = useMemo(() => {
    const rows = (data?.campaigns ?? []).filter((row) => row.generated > 0);
    const sign = rank === "top" ? -1 : 1;
    return [...rows]
      .sort((a, b) => sign * (a.scanRate - b.scanRate || a.scanned - b.scanned))
      .slice(0, 10);
  }, [data, rank]);

  if (!data) {
    return (
      <div className="dash-page-card p-12 text-center">
        {error ? (
          <>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <button
              type="button"
              onClick={() => setRefreshes((n) => n + 1)}
              className="dash-btn-primary px-4 py-2 text-sm"
            >
              Try again
            </button>
          </>
        ) : (
          <PremiumLoader variant="inline" message="Loading reports" submessage="One moment..." size="lg" />
        )}
      </div>
    );
  }

  const { qr, customers, finance, transactions, campaigns } = data;
  const list = (title: string, report: string, more: Omit<Drill, "title" | "report"> = {}) => () =>
    setDrill({ title, report, ...more });
  const amount = measure === "paid";
  const show = amount ? rupees : count;
  const active = campaigns.filter((row) => row.active).length;
  const filtered = Object.values(filters).some(Boolean);
  const failedChecks = data.checks.filter((check) => !check.ok);
  const budgets = [...campaigns].sort((a, b) => b.budget - a.budget).slice(0, 10)
    .map((row) => ({ ...row, label: row.code ?? row.product ?? "Unnamed" }));

  const comparison = [
    { name: "Active", value: qr.active, only: { active: "active" } },
    { name: "Inactive", value: qr.inactive, only: { active: "inactive" } },
    { name: "Scanned", value: qr.scanned, only: { qrState: "Scanned" } },
    { name: "Unscanned", value: qr.unscanned, only: { qrState: "Unscanned" } },
  ];
  const states = [
    { name: "Scanned", value: qr.scanned, note: "Redeemed" },
    { name: "Available", value: qr.available, note: `${count(qr.holdExpired)} after a hold expired` },
    { name: "On hold", value: qr.onHold, note: "In progress: being redeemed now" },
    { name: "Disabled", value: qr.disabled, note: "Unscanned, and the code or campaign is off" },
  ];
  const openTrend = (period: Period) =>
    setDrill({
      title: periodLabel(period),
      report: "transactions",
      filters: { from: period.from, to: period.to },
    });

  return (
    <div className="space-y-6 pb-8">
      <div className="dash-banner p-6 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Business analytics</h1>
          <p className="text-white/80 text-sm mt-1">Click a figure, bar, city or campaign to see its records.</p>
          <p className="text-xs text-white/70 mt-1">Updated {dateTime(data.generatedAt)}, Indian time</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshes((n) => n + 1)}
          disabled={loading}
          className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="dash-page-card p-5">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {RANGES.map(({ label, days }) => {
            const from = indianDay(days);
            const to = indianDay();
            const on = filters.from === from && filters.to === to;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => setFilters((current) => ({ ...current, from, to }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  on ? "bg-[#065f46] text-white border-[#065f46]" : "border-[#d1e7dd] text-[#065f46] hover:bg-emerald-50"
                }`}
              >
                {label}
              </button>
            );
          })}
          {filtered && (
            <button
              type="button"
              onClick={() => setFilters(NO_FILTERS)}
              className="px-3 py-1.5 text-xs font-semibold text-[#065f46] hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          <DateFilter label="From" value={filters.from} onChange={set("from")} />
          <DateFilter label="To" value={filters.to} onChange={set("to")} />
          <SelectFilter
            label="Campaign"
            all="All campaigns"
            value={filters.campaign}
            onChange={set("campaign")}
            options={data.options.campaigns.map(({ id, name }) => ({ value: id, label: name }))}
          />
          <SelectFilter
            label="Product"
            all="All products"
            value={filters.product}
            onChange={set("product")}
            options={options(data.options.products)}
          />
          <SelectFilter
            label="Cashback type"
            all="Fixed and random"
            value={filters.rewardType}
            onChange={set("rewardType")}
            options={chosen({ fixed: "Fixed", random: "Random" })}
          />
          <SelectFilter
            label="City"
            all="All cities"
            value={filters.city}
            onChange={set("city")}
            options={options(data.options.cities)}
          />
          <SelectFilter
            label="State"
            all="All states"
            value={filters.state}
            onChange={set("state")}
            options={options(data.options.states)}
          />
          <SelectFilter
            label="Region"
            all="All regions"
            value={filters.region}
            onChange={set("region")}
            options={options(["Metro", "Tier 1", "Tier 2/3"])}
          />
          <SelectFilter
            label="Transaction status"
            all="All statuses"
            value={filters.status}
            onChange={set("status")}
            options={STATUS.map(({ key, name }) => ({ value: key, label: name }))}
          />
          <SelectFilter
            label="Payment mode"
            all="UPI and IMPS"
            value={filters.mode}
            onChange={set("mode")}
            options={chosen({ upi: "UPI", imps: "IMPS" })}
          />
        </div>
        <p className="text-xs text-gray-500 mt-3">
          Campaign, product and cashback type apply to everything. Dates, place, status and payment mode apply to
          transactions, customers and wallet entries. QR codes and campaign budgets are shown as they are now.
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-600 mt-2">
            {error} The figures below are from before.
          </p>
        )}
      </div>

      <div className={`space-y-8 transition-opacity ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
        <Section title="Transactions and customers">
          <Metrics
            items={[
              {
                label: "Transactions",
                value: count(transactions.total),
                note: `${percent(transactions.successRate)} success rate`,
                onClick: list("Transactions", "transactions"),
              },
              ...STATUS.map(({ key, name }) => ({
                label: name,
                value: count(transactions[key]),
                note: key === "failed" ? "Older records only" : undefined,
                onClick: list(`${name} transactions`, "transactions", { filters: { status: key } }),
              })),
              {
                label: "Customer Count",
                value: count(customers.unique),
                note: customers.withoutMobile
                  ? `${count(customers.withoutMobile)} without a valid mobile are left out`
                  : "One mobile number is one customer",
                onClick: list("Customers", "customers"),
              },
              {
                label: "Repeat customers",
                value: count(customers.repeat),
                note: `${percent(customers.repeatRate)} scanned 2 or more codes`,
                onClick: list("Repeat customers", "customers", { only: { visits: "repeat" } }),
              },
              {
                label: "Paid out",
                value: rupees(finance.paid),
                note: `${rupees(finance.pending)} pending`,
                onClick: list("Payouts", "payouts"),
              },
            ]}
          />
          <ChartCard
            title="Trend"
            actions={
              <div className="flex flex-wrap gap-2">
                <Tabs label="Measure" value={measure} options={chosen(MEASURES)} onChange={setMeasure} />
                <Tabs label="Period" value={data.interval} options={chosen(INTERVALS)} onChange={setInterval} />
              </div>
            }
          >
            {data.trend.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.trend} margin={{ left: 0, right: 8 }}>
                    <CartesianGrid {...GRID} />
                    <XAxis
                      dataKey="from"
                      tickFormatter={data.interval === "month" ? monthLabel : dayLabel}
                      minTickGap={24}
                      {...AXIS}
                    />
                    <YAxis tickFormatter={amount ? shortRupees : shortCount} allowDecimals={amount} {...AXIS} />
                    <Tooltip
                      contentStyle={TOOLTIP}
                      cursor={CURSOR}
                      labelFormatter={(_, points) => points[0] && periodLabel(points[0].payload)}
                      formatter={(value: number) => [show(value), MEASURES[measure]]}
                    />
                    <Bar
                      dataKey={measure}
                      fill={SERIES[0]}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                      cursor="pointer"
                      isAnimationActive={false}
                      onClick={({ payload }) => openTrend(payload)}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty />
            )}
          </ChartCard>
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Result by payment mode" note="The success rate leaves out pending transactions">
              {transactions.modes.length ? (
                <>
                  <div style={{ height: 70 + transactions.modes.length * 56 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        layout="vertical"
                        data={transactions.modes.map((row) => ({ ...row, name: row.mode?.toUpperCase() ?? NA }))}
                      >
                        <XAxis type="number" tickFormatter={shortCount} allowDecimals={false} {...AXIS} />
                        <YAxis type="category" dataKey="name" width={44} {...AXIS} />
                        <Tooltip contentStyle={TOOLTIP} cursor={CURSOR} formatter={(value: number) => count(value)} />
                        <Legend {...LEGEND} />
                        {STATUS.map(({ key, name, color }) => (
                          <Bar
                            key={key}
                            dataKey={key}
                            name={name}
                            stackId="result"
                            fill={color}
                            stroke="#fff"
                            barSize={22}
                            cursor="pointer"
                            isAnimationActive={false}
                            onClick={({ payload }) =>
                              setDrill({
                                title: `${name} ${payload.name} transactions`,
                                report: "transactions",
                                filters: { status: key, ...(payload.mode && { mode: payload.mode }) },
                              })
                            }
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-3 text-sm text-gray-600 space-y-1">
                    {transactions.modes.map((row) => (
                      <li key={row.mode} className="flex justify-between gap-3">
                        <span>{row.mode?.toUpperCase() ?? "Not recorded"}</span>
                        <span>
                          <strong className="text-gray-900">{percent(row.successRate)}</strong> success ·{" "}
                          {rupees(row.paid)} paid
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <Empty />
              )}
            </ChartCard>
            <ChartCard title="When customers scan" note="Transactions by weekday and hour, Indian time">
              <Heatmap
                rows={data.heatmap}
                onSelect={(weekday, hour, title) =>
                  setDrill({ title, report: "transactions", only: { weekday: String(weekday), hour: String(hour) } })
                }
              />
            </ChartCard>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="New and returning customers" note="New means their first scan ever was in that month">
              {customers.months.length ? (
                <>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={customers.months}>
                        <CartesianGrid {...GRID} />
                        <XAxis dataKey="from" tickFormatter={monthLabel} minTickGap={16} {...AXIS} />
                        <YAxis tickFormatter={shortCount} allowDecimals={false} {...AXIS} />
                        <Tooltip
                          contentStyle={TOOLTIP}
                          cursor={CURSOR}
                          labelFormatter={(from: string) => monthLabel(from)}
                          formatter={(value: number) => count(value)}
                        />
                        <Legend {...LEGEND} />
                        {(["newCustomers", "returning"] as const).map((key, i) => (
                          <Bar
                            key={key}
                            dataKey={key}
                            name={i ? "Returning" : "New"}
                            stackId="customers"
                            fill={SERIES[i]}
                            stroke="#fff"
                            maxBarSize={24}
                            cursor="pointer"
                            isAnimationActive={false}
                            onClick={({ payload }) =>
                              setDrill({
                                title: `Customers in ${monthLabel(payload.from)}`,
                                report: "customers",
                                filters: { from: payload.from, to: payload.to },
                              })
                            }
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <button
                    type="button"
                    onClick={list("Customer retention", "retention")}
                    className="mt-3 text-sm font-semibold text-[#065f46] hover:underline"
                  >
                    Latest retention: {percent(customers.months[customers.months.length - 1].retentionRate)} of the
                    month before came back. See every month
                  </button>
                </>
              ) : (
                <Empty />
              )}
            </ChartCard>
            <ChartCard
              title="Highest paid customers"
              actions={
                <button
                  type="button"
                  onClick={list("Customer scan history", "scans")}
                  className="text-xs font-semibold text-[#065f46] hover:underline"
                >
                  Complete scan history
                </button>
              }
            >
              <BarList
                bars={customers.top.map((row) => ({
                  key: row.id,
                  name: row.name ?? "No name",
                  value: row.paid,
                  label: rupees(row.paid),
                  note: `${count(row.scans)} QR ${row.scans === 1 ? "code" : "codes"}`,
                  onClick: list("Customers", "customers"),
                }))}
              />
            </ChartCard>
          </div>
        </Section>

        <Section title="Locations and products">
          <div className="grid gap-5 xl:grid-cols-3">
            <ChartCard title="Transactions on the map" className="xl:col-span-2">
              <IndiaScanMap
                height="440px"
                noun="transactions"
                cities={data.cities.flatMap(({ place, transactions: scans, lat, lon }) =>
                  place ? [{ location: place, scans, lat, lon }] : []
                )}
                onSelect={(city) => setDrill({ title: city, report: "transactions", filters: { city } })}
              />
            </ChartCard>
            <ChartCard
              title="Transactions by place"
              actions={
                <Tabs label="Place" value={placeKind} options={chosen(PLACES)} onChange={setPlaceKind} />
              }
            >
              <BarList
                bars={data[placeKind].map((row) => ({
                  key: row.place ?? "",
                  name: row.place ?? UNKNOWN_LOCATION,
                  value: row.transactions,
                  label: `${count(row.transactions)} (${percent(row.share)})`,
                  note: `${count(row.customers)} customers · ${rupees(row.paid)} paid`,
                  onClick: list(row.place ?? UNKNOWN_LOCATION, "transactions", {
                    filters: row.place ? { [PLACE_FILTER[placeKind]]: row.place } : { city: UNKNOWN_LOCATION },
                  }),
                }))}
              />
            </ChartCard>
          </div>
          <ChartCard title="Product performance" note="Scan rate: scanned codes out of all codes for the product">
            <BarList
              max={100}
              bars={data.products.map((row) => ({
                key: row.product ?? "",
                name: row.product ?? "No product",
                value: row.scanRate,
                label: `${percent(row.scanRate)} scanned`,
                note: `${count(row.scanned)} of ${count(row.generated)} codes · ${count(row.transactions)} transactions · ${rupees(row.paid)} paid`,
                onClick: row.product
                  ? list(row.product, "campaigns", { filters: { product: row.product } })
                  : list("Products", "products"),
              }))}
            />
          </ChartCard>
        </Section>

        <Section title="Campaigns" note="As they are now, for the selected campaigns">
          <Metrics
            items={[
              {
                label: "Campaigns",
                value: count(campaigns.length),
                note: `${count(active)} active`,
                onClick: list("Campaigns", "campaigns"),
              },
              {
                label: "Reward budget",
                value: rupees(finance.rewardValue),
                note: "Value of all QR codes",
                onClick: list("Reward distribution", "rewards"),
              },
              {
                label: "Budget used",
                value: rupees(finance.scannedValue),
                note: "Value of scanned codes",
                onClick: list("Campaign budgets", "campaigns"),
              },
              {
                label: "Budget remaining",
                value: rupees(finance.unusedRewards),
                note: finance.switchedOffRewards
                  ? `${rupees(finance.switchedOffRewards)} of it on codes that are switched off`
                  : "Unused rewards",
                onClick: list("Campaign budgets", "campaigns"),
              },
            ]}
          />
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard
              title={rank === "top" ? "Top campaigns" : "Least performing campaigns"}
              note="By scan rate"
              actions={<Tabs label="Order" value={rank} options={chosen(RANKS)} onChange={setRank} />}
            >
              <BarList
                max={100}
                bars={ranked.map((row) => ({
                  key: row.id,
                  name: campaignName(row),
                  value: row.scanRate,
                  label: percent(row.scanRate),
                  note: `${count(row.scanned)} of ${count(row.generated)} scanned · ${count(row.customers)} customers · ${rupees(row.spend)} spent`,
                  onClick: list(campaignName(row), "transactions", { filters: { campaign: row.id } }),
                }))}
              />
            </ChartCard>
            <ChartCard title="Budget used and remaining" note="The 10 largest budgets">
              {budgets.length ? (
                <div style={{ height: 70 + budgets.length * 36 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart layout="vertical" data={budgets}>
                      <XAxis type="number" tickFormatter={shortRupees} {...AXIS} />
                      <YAxis type="category" dataKey="label" width={90} interval={0} {...AXIS} />
                      <Tooltip contentStyle={TOOLTIP} cursor={CURSOR} formatter={(value: number) => rupees(value)} />
                      <Legend {...LEGEND} />
                      {(["used", "remaining"] as const).map((key, i) => (
                        <Bar
                          key={key}
                          dataKey={key}
                          name={i ? "Remaining" : "Used"}
                          stackId="budget"
                          fill={SERIES[i]}
                          stroke="#fff"
                          barSize={18}
                          cursor="pointer"
                          isAnimationActive={false}
                          onClick={({ payload }) =>
                            setDrill({
                              title: campaignName(payload),
                              report: "campaigns",
                              filters: { campaign: payload.id },
                            })
                          }
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty />
              )}
            </ChartCard>
          </div>
        </Section>

        <Section
          title="QR codes"
          note={`${count(qr.generated)} generated, ${percent(qr.scanRate)} scanned. As they are now, for the selected campaigns.${
            data.unlinkedQrs ? ` ${count(data.unlinkedQrs)} codes without a campaign are left out.` : ""
          }`}
        >
          <div className="grid gap-5 lg:grid-cols-3">
            <ChartCard title="QR code comparison">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparison} margin={{ left: -20, right: 0 }}>
                    <CartesianGrid {...GRID} />
                    <XAxis dataKey="name" interval={0} {...AXIS} />
                    <YAxis tickFormatter={shortCount} allowDecimals={false} {...AXIS} />
                    <Tooltip
                      contentStyle={TOOLTIP}
                      cursor={CURSOR}
                      formatter={(value: number) => [count(value), "QR codes"]}
                    />
                    <Bar
                      dataKey="value"
                      fill={SERIES[0]}
                      radius={[4, 4, 0, 0]}
                      barSize={24}
                      cursor="pointer"
                      isAnimationActive={false}
                      onClick={({ payload }) =>
                        setDrill({ title: `${payload.name} QR codes`, report: "qrs", only: payload.only })
                      }
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard title="Scanned and unscanned">
              {qr.generated ? (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={comparison.slice(2)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={54}
                        outerRadius={82}
                        cursor="pointer"
                        isAnimationActive={false}
                        onClick={({ payload }) =>
                          setDrill({ title: `${payload.name} QR codes`, report: "qrs", only: payload.payload.only })
                        }
                      >
                        {comparison.slice(2).map((row, i) => (
                          <Cell key={row.name} fill={SERIES[i]} stroke="#fff" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP} formatter={(value: number) => count(value)} />
                      <Legend
                        {...LEGEND}
                        formatter={(name: string, _, i) => (
                          <span className="text-gray-600">
                            {name}: {count(comparison[i + 2].value)}
                          </span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty />
              )}
            </ChartCard>
            <ChartCard
              title="Lifecycle"
              note="Every code is in exactly one state"
              actions={
                <button
                  type="button"
                  onClick={list("QR lifecycle by campaign", "lifecycle")}
                  className="text-xs font-semibold text-[#065f46] hover:underline"
                >
                  By campaign
                </button>
              }
            >
              <BarList
                bars={states.map((row) => ({
                  key: row.name,
                  name: row.name,
                  value: row.value,
                  label: count(row.value),
                  note: row.note,
                  onClick: list(`${row.name} QR codes`, "qrs", { only: { qrState: row.name } }),
                }))}
              />
            </ChartCard>
          </div>
        </Section>

        <Section title="Wallet and charges" note="Only movements that are on record. The balance is always the current one.">
          <Metrics
            items={[
              { label: "Platform fees", value: rupees(finance.platformFee), onClick: list("Platform charges and GST", "charges") },
              { label: "GST", value: rupees(finance.gst), onClick: list("Platform charges and GST", "charges") },
              {
                label: "Payout charges",
                value: rupees(finance.payoutCharges),
                note: "Less refunds",
                onClick: list("Wallet ledger", "ledger"),
              },
              { label: "Wallet balance now", value: rupees(finance.walletBalance), onClick: list("Wallet ledger", "ledger") },
              {
                label: "Wallet credits",
                value: rupees(finance.credits),
                note: "Top-ups and refunds",
                onClick: list("Wallet ledger", "ledger"),
              },
              {
                label: "Wallet debits",
                value: rupees(finance.debits),
                note: "Fees, payouts and charges",
                onClick: list("Wallet ledger", "ledger"),
              },
            ]}
          />
        </Section>

        <button
          type="button"
          onClick={list("Verified totals", "checks")}
          className={`flex items-center gap-2 text-sm font-medium ${failedChecks.length ? "text-red-700" : "text-gray-600"} hover:underline`}
        >
          {failedChecks.length ? <TriangleAlert size={16} /> : <CheckCircle2 size={16} className="text-[#059669]" />}
          {failedChecks.length
            ? `Totals that don't agree: ${failedChecks.map((check) => check.name).join("; ")}`
            : `All ${data.checks.length} checks of the totals agree`}
        </button>

        {isAdmin && <DownloadCentre filters={filters} interval={data.interval} />}
      </div>

      {drill && (
        <RecordsModal
          drill={drill}
          filters={filters}
          onApply={(own) => {
            setFilters((current) => ({ ...current, ...own }));
            setDrill(null);
          }}
          onClose={() => setDrill(null)}
        />
      )}
    </div>
  );
};

export default Reports;
