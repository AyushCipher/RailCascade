import { useEffect, useRef, useState } from "react";

const WS_BASE_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8000";
const MAX_EVENTS = 50;
const RECONNECT_DELAY_MS = 2000;

interface UseWebSocketState<T> {
  events: T[];
  connected: boolean;
}

/** Connects to a RailCascade WebSocket stream and keeps a rolling buffer of events. */
export function useWebSocket<T>(path: string): UseWebSocketState<T> {
  const [events, setEvents] = useState<T[]>([]);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    function connect() {
      const ws = new WebSocket(`${WS_BASE_URL}${path}`);
      socketRef.current = ws;

      ws.onopen = () => {
        if (!cancelled) setConnected(true);
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        try {
          const parsed = JSON.parse(event.data) as T;
          setEvents((prev) => [parsed, ...prev].slice(0, MAX_EVENTS));
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setConnected(false);
        reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socketRef.current?.close();
    };
  }, [path]);

  return { events, connected };
}
