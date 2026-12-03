import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api';

/**
 * Runs an async loader whenever `deps` change. Ignores stale responses
 * (so fast typing never shows results for an older query).
 */
export function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(0);
  const run = useCallback(loader, deps);

  const load = useCallback(async (silent = false) => {
    const id = ++latest.current;
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await run();
      if (id === latest.current) setState({ data, loading: false, error: null });
    } catch (err) {
      if (id === latest.current) setState((s) => ({ data: silent ? s.data : null, loading: false, error: { message: getErrorMessage(err), status: err.response?.status } }));
    }
  }, [run]);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: () => load(true), refetch: () => load(false) };
}
