import { useCallback, useEffect, useRef, useState } from "react";

export type Page<T> = { items: T[]; nextOffset: number | null };

type State<T> = {
  items: T[];
  nextOffset: number | null;
  status: "loading" | "ready" | "error";
  loadingMore: boolean;
  refreshing: boolean;
};

/**
 * A list read page by page from the backend. `key` names what is being listed (the search text, a filter): when it
 * changes the list starts again, and an answer for an older key is dropped.
 */
export function usePaged<T>(key: string, load: (offset: number) => Promise<Page<T>>) {
  const [state, setState] = useState<State<T>>({
    items: [],
    nextOffset: null,
    status: "loading",
    loadingMore: false,
    refreshing: false,
  });
  const request = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const start = useCallback((refreshing: boolean) => {
    const id = ++request.current;
    setState((s) => ({ ...s, status: refreshing ? s.status : "loading", refreshing }));
    loadRef
      .current(0)
      .then((page) => {
        if (id !== request.current) return;
        setState({ items: page.items, nextOffset: page.nextOffset, status: "ready", loadingMore: false, refreshing: false });
      })
      .catch(() => {
        if (id !== request.current) return;
        setState((s) => ({ ...s, status: "error", loadingMore: false, refreshing: false }));
      });
  }, []);

  useEffect(() => {
    start(false);
  }, [key, start]);

  const latest = useRef(state);
  latest.current = state;

  const loadMore = useCallback(() => {
    const s = latest.current;
    if (s.status !== "ready" || s.loadingMore || s.nextOffset === null) return;
    const id = request.current;
    latest.current = { ...s, loadingMore: true };
    setState(latest.current);
    loadRef
      .current(s.nextOffset)
      .then((page) => {
        if (id !== request.current) return;
        setState((now) => ({
          ...now,
          items: [...now.items, ...page.items],
          nextOffset: page.nextOffset,
          loadingMore: false,
        }));
      })
      .catch(() => {
        if (id !== request.current) return;
        // The rows already shown stay; reaching the end again retries.
        setState((now) => ({ ...now, loadingMore: false }));
      });
  }, []);

  return { ...state, retry: () => start(false), refresh: () => start(true), loadMore };
}

/** The typed text, handed on once the person pauses. */
export function useDebounced(value: string, delay = 350): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
