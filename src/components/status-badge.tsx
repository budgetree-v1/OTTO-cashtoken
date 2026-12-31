import { NA } from "../utils/format";

const GOOD = "bg-emerald-50 text-[#065f46] border-[#86efac]";
const BAD = "bg-red-50 text-red-700 border-red-200";
const WAITING = "bg-amber-50 text-amber-700 border-amber-200";

const styles: Record<string, string> = {
  SUCCESS: GOOD,
  PAID: GOOD,
  APPROVED: GOOD,
  DONE: GOOD,
  PENDING: WAITING,
  PROCESSING: WAITING,
  REJECTED: BAD,
  FAILED: BAD,
};

const StatusBadge = ({ status }: { status: string | null }) =>
  status ? (
    <span
      className={`inline-block px-2 py-1 text-[10px] font-bold rounded-lg border whitespace-nowrap ${
        styles[status] ?? "bg-gray-50 text-gray-600 border-gray-200"
      }`}
    >
      {status}
    </span>
  ) : (
    NA
  );

export default StatusBadge;
