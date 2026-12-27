import { useCallback, useEffect, useState } from "react";

import { ApiError } from "@/lib/api.gen";

type State<T> = { status: "loading" | "error" | "missing" } | { status: "ready"; data: T };

/** One item read from the backend, with the states a detail screen shows. */
export function useDetail<T>(id: string | undefined, load: (id: string) => Promise<T>) {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) {
      setState({ status: "missing" });
      return;
    }
    let live = true;
    setState({ status: "loading" });
    load(id)
      .then((data) => {
        if (live) setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (!live) return;
        const gone = error instanceof ApiError && (error.status === 404 || error.status === 400);
        setState({ status: gone ? "missing" : "error" });
      });
    return () => {
      live = false;
    };
    // `load` is a module-level operation; the id and the retry count decide when to read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { state, retry };
}
