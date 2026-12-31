import { type ReactNode, useEffect, useRef } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { List } from "../utils/use-infinite-list";
import PremiumLoader from "./premium-loader";

export type Sort<K extends string = string> = { by: K; dir: "asc" | "desc" };

export type Column<T, K extends string = string> = {
  header: string;
  /** Set when the list can be sorted by this column */
  sort?: K;
  cell: (row: T, index: number) => ReactNode;
  className?: string;
};

type Props<T, K extends string> = {
  list: List<T>;
  columns: Column<T, K>[];
  rowKey: (row: T) => string;
  /** Plural, like "transactions" */
  noun: string;
  empty?: ReactNode;
  sort?: Sort<K>;
  onSort?: (sort: Sort<K>) => void;
  /** Tailwind max-height class */
  height?: string;
};

/** A single scrolling table with a fixed header that loads more as you go. */
const ScrollTable = <T, K extends string = string>({
  list,
  columns,
  rowKey,
  noun,
  empty,
  sort,
  onSort,
  height = "max-h-[70vh]",
}: Props<T, K>) => {
  const { items, total, isLoading, isLoadingMore, failed, loadMore } = list;
  const boxRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const shown = items.length.toLocaleString("en-IN");

  useEffect(() => {
    if (isLoading || isLoadingMore || failed || items.length >= total) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), {
      root: boxRef.current,
      rootMargin: "0px 0px 600px 0px",
    });
    observer.observe(endRef.current!);
    return () => observer.disconnect();
  }, [isLoading, isLoadingMore, failed, items.length, total, loadMore]);

  // A new search or sorting starts at the top
  useEffect(() => {
    if (isLoading) boxRef.current?.scrollTo({ top: 0 });
  }, [isLoading]);

  const sortBy = (key: K) =>
    onSort?.({ by: key, dir: sort?.by === key && sort.dir === "asc" ? "desc" : "asc" });

  return (
    <div className="relative">
      {isLoading && (
        <PremiumLoader variant="full" message={`Loading ${noun}`} submessage="One moment..." size="md" />
      )}
      <div ref={boxRef} tabIndex={0} aria-label={noun} className={`relative overflow-auto min-h-[240px] ${height}`}>
        <table className="min-w-full">
          <thead className="bg-[#f0f7f4] sticky top-0 z-10">
            <tr>
              {columns.map(({ header, sort: key }) => {
                const active = key && sort?.by === key;
                const Arrow = sort?.dir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={header}
                    aria-sort={active ? (sort?.dir === "asc" ? "ascending" : "descending") : undefined}
                    className="px-4 py-3.5 text-left text-[10px] font-semibold text-[#065f46] uppercase tracking-wider whitespace-nowrap border-b border-[#e5ebe8]"
                  >
                    {key ? (
                      <button
                        type="button"
                        onClick={() => sortBy(key)}
                        title={`Sort by ${header}`}
                        className="inline-flex items-center gap-1 uppercase tracking-wider hover:underline"
                      >
                        {header}
                        {active && <Arrow size={12} />}
                      </button>
                    ) : (
                      header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef2f0]">
            {items.map((row, index) => (
              <tr key={rowKey(row)} className="hover:bg-[#f8faf9] even:bg-[#fafcfb] text-sm text-gray-600">
                {columns.map((column) => (
                  <td key={column.header} className={`px-4 py-3 ${column.className ?? ""}`}>
                    {column.cell(row, index)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!isLoading && !failed && items.length === 0 && (
          <div className="py-20 text-center text-sm text-gray-500">{empty ?? `No ${noun} found`}</div>
        )}
        <div ref={endRef} />
      </div>
      <div
        aria-live="polite"
        className="py-3 px-6 bg-[#f8faf9] border-t border-[#e5ebe8] text-xs text-gray-500 text-center"
      >
        {failed ? (
          <>
            {items.length ? `Not every row could be loaded (${shown} shown). ` : `The ${noun} could not be loaded. `}
            <button type="button" onClick={loadMore} className="font-semibold text-[#065f46] hover:underline">
              Try again
            </button>
          </>
        ) : isLoadingMore ? (
          "Loading more..."
        ) : (
          `Showing ${shown} of ${total.toLocaleString("en-IN")} ${noun}`
        )}
      </div>
    </div>
  );
};

export default ScrollTable;
