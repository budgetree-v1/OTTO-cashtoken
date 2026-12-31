import { useCallback, useMemo, useState } from "react";
import { REPORTS } from "../../apis/all-api";
import Modal from "../../components/modal";
import ScrollTable, { type Column } from "../../components/scroll-table";
import { inputClass } from "../../components/form";
import { api, cleanParams } from "../../utils/api";
import { dateTime, NA, rupees } from "../../utils/format";
import { useInfiniteList } from "../../utils/use-infinite-list";
import { count, type Drill, type Filters, percent } from "./shared";

type Cell = string | number | null;
type Row = { id: string; cells: Cell[] };
type Format = "text" | "number" | "count" | "amount" | "percent" | "date";
type Answer = {
  title: string;
  note?: string;
  columns: { header: string; format: Format }[];
  total: number;
  items: Row[];
};

const show = (cell: Cell, format: Format) => {
  if (cell === null || cell === "") return NA;
  if (format === "date") return dateTime(String(cell));
  if (typeof cell !== "number") return cell;
  if (format === "amount") return rupees(cell);
  return format === "percent" ? percent(cell) : count(cell);
};

type Props = {
  drill: Drill;
  /** The page's own filters */
  filters: Filters;
  onApply: (filters: Partial<Filters>) => void;
  onClose: () => void;
};

/** The records behind a figure. The server masks what this person may not see. */
const RecordsModal = ({ drill, filters, onApply, onClose }: Props) => {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(
    async (page: number, limit: number) => {
      const answer = await api<{ data: Answer }>("GET", REPORTS.RECORDS, {
        params: {
          ...cleanParams({ ...filters, ...drill.filters, ...drill.only, search }),
          report: drill.report,
          page,
          limit,
        },
      });
      const { items, total, ...extra } = answer.data;
      return { items, total, extra };
    },
    [drill, filters, search]
  );
  const list = useInfiniteList<Row, Omit<Answer, "items" | "total">>(load, (row) => row.id);

  const columns = useMemo<Column<Row>[]>(
    () =>
      (list.extra?.columns ?? []).map(({ header, format }, i) => ({
        header: header.replace(/ \((INR|IST|%)\)/, ""),
        cell: (row) => show(row.cells[i], format),
        className: format === "text" ? "min-w-[110px]" : "whitespace-nowrap",
      })),
    [list.extra]
  );

  const { filters: own } = drill;
  return (
    <Modal title={drill.title} subtitle={list.extra?.title} width="max-w-6xl" onClose={onClose}>
      <form
        className="flex flex-wrap items-center gap-3 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(text);
        }}
      >
        <input
          type="search"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (!event.target.value) setSearch("");
          }}
          maxLength={100}
          placeholder="Search these records and press Enter"
          aria-label="Search these records"
          className={`${inputClass} flex-1 min-w-[220px]`}
        />
        {own && (
          <button
            type="button"
            onClick={() => onApply(own)}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#86efac] text-[#065f46] bg-emerald-50 hover:bg-emerald-100"
          >
            Filter the whole report by this
          </button>
        )}
      </form>
      {list.extra?.note && <p className="text-xs text-gray-500 pb-3">{list.extra.note}</p>}
      <ScrollTable list={list} columns={columns} rowKey={(row) => row.id} noun="records" height="max-h-[50vh]" />
    </Modal>
  );
};

export default RecordsModal;
