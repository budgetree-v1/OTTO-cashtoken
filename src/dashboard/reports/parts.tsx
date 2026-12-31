import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { count } from "./shared";

type CardProps = {
  title: string;
  note?: string;
  /** Controls at the right of the title */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

export const ChartCard = ({ title, note, actions, className = "", children }: CardProps) => (
  <section className={`dash-chart-card p-5 sm:p-6 min-w-0 ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
      <div>
        <h3 className="text-base font-bold text-gray-900">{title}</h3>
        {note && <p className="text-xs text-gray-500 mt-0.5">{note}</p>}
      </div>
      {actions}
    </div>
    {children}
  </section>
);

export const Section = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <div className="space-y-4">
    <div>
      <h2 className="text-lg font-bold text-[#064e3b]">{title}</h2>
      {note && <p className="text-xs text-gray-500 mt-0.5">{note}</p>}
    </div>
    {children}
  </div>
);

export type Metric = { label: string; value: string; note?: string; onClick: () => void };

export const Metrics = ({ items }: { items: Metric[] }) => (
  <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
    {items.map((item) => (
      <button
        key={item.label}
        type="button"
        onClick={item.onClick}
        title="Show the records"
        className="dash-stat-card group p-4 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-[#059669]"
      >
        <span className="flex items-center justify-between gap-2 text-xs font-medium text-gray-500">
          {item.label}
          <ChevronRight size={14} className="shrink-0 text-gray-300 group-hover:text-[#059669]" />
        </span>
        <span className="block text-lg sm:text-xl font-bold text-[#064e3b] mt-1 break-words">{item.value}</span>
        {item.note && <span className="block text-xs text-gray-500 mt-0.5">{item.note}</span>}
      </button>
    ))}
  </div>
);

type TabsProps<K extends string> = {
  label: string;
  value: K;
  options: { value: K; label: string }[];
  onChange: (value: K) => void;
};

export const Tabs = <K extends string>({ label, value, options, onChange }: TabsProps<K>) => (
  <div role="group" aria-label={label} className="flex flex-wrap rounded-lg border border-[#d1e7dd] p-0.5 bg-[#f8faf9]">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
          option.value === value ? "bg-[#065f46] text-white" : "text-gray-600 hover:text-[#065f46]"
        }`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

export const Empty = () => (
  <p className="py-14 text-center text-sm text-gray-500">Nothing matches these filters</p>
);

export type Bar = {
  key: string;
  name: string;
  value: number;
  label: string;
  note?: string;
  onClick: () => void;
};

/** Ranked bars with their values written out. */
export const BarList = ({ bars, max }: { bars: Bar[]; max?: number }) => {
  const top = max ?? Math.max(...bars.map((bar) => bar.value), 0);
  if (!bars.length) return <Empty />;
  return (
    <ul className="space-y-1 max-h-[420px] overflow-y-auto">
      {bars.map((bar) => (
        <li key={bar.key}>
          <button
            type="button"
            onClick={bar.onClick}
            title="Show the records"
            className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-[#f0f7f4] focus-visible:outline-2 focus-visible:outline-[#059669]"
          >
            <span className="flex justify-between gap-3 text-sm">
              <span className="truncate text-gray-700">{bar.name}</span>
              <span className="shrink-0 font-semibold text-gray-900">{bar.label}</span>
            </span>
            <span className="block h-2 mt-1 rounded bg-[#eef3f0] overflow-hidden">
              <span
                className="block h-full rounded-r bg-[#059669]"
                style={{ width: `${top > 0 ? (bar.value / top) * 100 : 0}%` }}
              />
            </span>
            {bar.note && <span className="block text-xs text-gray-500 mt-1">{bar.note}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hourLabel = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}`;
// One hue, light to dark
const SHADES = ["#d3efe3", "#9adbbf", "#55bd93", "#1c9169", "#065f46"];

type HeatmapProps = {
  rows: number[][];
  onSelect: (weekday: number, hour: number, title: string) => void;
};

export const Heatmap = ({ rows, onSelect }: HeatmapProps) => {
  const max = Math.max(...rows.flat());
  if (!max) return <Empty />;
  const step = Math.max(1, Math.ceil(max / SHADES.length));
  const shade = (value: number) => SHADES[Math.min(SHADES.length, Math.ceil(value / step)) - 1];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-0.5 text-xs text-gray-500">
        <thead>
          <tr>
            <th className="w-10" />
            {rows[0].map((_, hour) => (
              <th key={hour} scope="col" className="font-normal text-left whitespace-nowrap overflow-visible">
                {hour % 3 === 0 ? hourLabel(hour) : <span className="sr-only">{hourLabel(hour)}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, weekday) => (
            <tr key={DAYS[weekday]}>
              <th scope="row" className="font-medium text-left">
                {DAYS[weekday]}
              </th>
              {row.map((value, hour) => {
                const title = `${DAYS[weekday]}, ${hourLabel(hour)} to ${hourLabel((hour + 1) % 24)}`;
                const label = `${title}: ${count(value)} transactions`;
                return (
                  <td key={hour} className="p-0">
                    <button
                      type="button"
                      disabled={!value}
                      title={label}
                      aria-label={label}
                      onClick={() => onSelect(weekday, hour, title)}
                      className="block w-full h-7 rounded enabled:hover:ring-2 ring-[#064e3b] focus-visible:outline-2 focus-visible:outline-[#064e3b]"
                      style={{ background: value ? shade(value) : "#f3f6f4" }}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-600">
        {SHADES.slice(0, Math.ceil(max / step)).map((color, i) => {
          const from = i * step + 1;
          const to = Math.min((i + 1) * step, max);
          return (
            <span key={color} className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded" style={{ background: color }} />
              {from >= to ? count(to) : `${count(from)}–${count(to)}`}
            </span>
          );
        })}
      </div>
    </div>
  );
};
