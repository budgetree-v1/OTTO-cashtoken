import type { ReactNode } from "react";
import { Download } from "lucide-react";

export const inputClass =
  "w-full px-4 py-2.5 border border-[#d1e7dd] rounded-xl bg-[#f8faf9] text-gray-800 placeholder:text-gray-400 text-sm focus:outline-none focus:border-[#065f46] focus:ring-2 focus:ring-[#bbf7d0] focus:bg-white transition-all";
export const filterClass = "dash-search-input w-full px-3 py-2 text-sm";

type FieldProps = {
  label: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
};

/** A labelled input. Required fields get a red asterisk. */
export const Field = ({ label, required, hint, error, children }: FieldProps) => (
  <label className="block">
    <span className="block text-xs font-semibold text-[#065f46] mb-1.5">
      {label}
      {required && <span className="text-red-600"> *</span>}
    </span>
    {children}
    {error ? (
      <span role="alert" className="block text-xs text-red-600 mt-1">
        {error}
      </span>
    ) : (
      hint && <span className="block text-xs text-gray-400 mt-1">{hint}</span>
    )}
  </label>
);

type FilterProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export const DateFilter = ({ label, value, onChange }: FilterProps) => (
  <label>
    <span className="block text-[11px] font-semibold text-gray-500 mb-1">{label}</span>
    <input
      type="date"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={filterClass}
    />
  </label>
);

export const SelectFilter = ({
  label,
  value,
  onChange,
  all,
  options,
}: FilterProps & { all: string; options: { value: string; label: string }[] }) => (
  <label>
    <span className="block text-[11px] font-semibold text-gray-500 mb-1">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className={filterClass}>
      <option value="">{all}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

export const ExcelButton = ({ busy, onClick }: { busy: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={busy}
    className="flex items-center justify-center gap-2 border border-[#86efac] text-[#065f46] bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shrink-0 disabled:opacity-50"
  >
    <Download size={16} />
    {busy ? "Exporting..." : "Download Excel"}
  </button>
);
