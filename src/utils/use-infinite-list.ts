import { useCallback, useEffect, useRef, useState } from "react";

const PAGE_SIZE = 50;

export type Page<T, E> = { items: T[]; total: number; extra?: E };

export type List<T> = {
  items: T[];
  total: number;
  /** The first rows are on their way */
  isLoading: boolean;
  isLoadingMore: boolean;
  failed: boolean;
  loadMore: () => void;
};

/**
 * One list that grows as you scroll. It starts over when `load` changes, so
 * wrap `load` in useCallback with the search, filters and sorting it uses.
 */
export const useInfiniteList = <T, E = undefined>(
  load: (page: number, limit: number) => Promise<Page<T, E>>,
  idOf: (row: T) => string
) => {
  const [state, setState] = useState<{
    items: T[];
    total: number;
    extra?: E;
    pages: number;
    done: boolean;
  }>({ items: [], total: 0, pages: 0, done: false });
  const [status, setStatus] = useState<"loading" | "more" | "idle" | "failed">("loading");
  // Answers to an older search are thrown away
  const latest = useRef(0);
  const busy = useRef(false);
  const idRef = useRef(idOf);
  idRef.current = idOf;

  const fetchPages = useCallback(
    async (page: number, pageCount: number, silent = false) => {
      const request = ++latest.current;
      busy.current = true;
      if (!silent) setStatus(page === 1 ? "loading" : "more");
      try {
        // Refreshing asks for everything on screen at once
        const limit = PAGE_SIZE * pageCount;
        const result = await load(page, limit);
        if (request !== latest.current) return;
        setState((current) => {
          const rows = page === 1 ? result.items : [...current.items, ...result.items];
          return {
            // A record added meanwhile moves the rest down: show each only once
            items: [...new Map(rows.map((row) => [idRef.current(row), row])).values()],
            total: result.total,
            extra: result.extra,
            pages: page === 1 ? pageCount : page,
            done: result.items.length < limit,
          };
        });
        setStatus("idle");
      } catch (error) {
        if (request !== latest.current) return;
        console.error(error);
        setStatus("failed");
      } finally {
        if (request === latest.current) busy.current = false;
      }
    },
    [load]
  );

  useEffect(() => {
    fetchPages(1, 1);
    return () => {
      latest.current++;
    };
  }, [fetchPages]);

  const { items, total, extra, pages, done } = state;
  const loadMore = useCallback(() => {
    if (!busy.current && !done) fetchPages(pages + 1, 1);
  }, [fetchPages, pages, done]);
  /** Fetches the rows on screen again, without losing the scroll position. */
  const reload = useCallback(() => fetchPages(1, Math.max(1, pages), true), [fetchPages, pages]);

  return {
    items,
    total,
    extra,
    isLoading: status === "loading",
    isLoadingMore: status === "more",
    failed: status === "failed",
    loadMore,
    reload,
  };
};
