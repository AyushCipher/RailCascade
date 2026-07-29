import { useEffect, useState } from "react";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Generic GET-and-cache-in-state hook for the RailCascade API.
 * Centralized request building/error handling lands in api/client.ts;
 * this hook is the shared plumbing every page uses to call it.
 */
export function useApi<T>(path: string | null, params?: Record<string, unknown>): UseApiState<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: path !== null,
    error: null,
  });

  useEffect(() => {
    if (!path) return;
    let cancelled = false;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    axios
      .get<T>(`${API_BASE_URL}${path}`, { params })
      .then((res) => {
        if (!cancelled) setState({ data: res.data, loading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled) {
          const message = axios.isAxiosError(err)
            ? err.message
            : "Failed to load data";
          setState({ data: null, loading: false, error: message });
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, JSON.stringify(params)]);

  return state;
}

export { API_BASE_URL };
