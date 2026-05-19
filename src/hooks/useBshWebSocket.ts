import { useEffect, useRef } from 'react';
import { useErrorStore } from '../store/useErrorStore';
import errorCodes from '../components/errorCodes.json';

const WS_URL = 'ws://192.168.0.44:1011/ekg10/bsh_ws';

interface WsItem {
  id: string;
  name: string;
  value: string;
}

const extractMotorName = (name: string): string => {
  const parts = name.split('_');
  return parts.slice(0, -2).join(' ');
};

const getErrorMessage = (code: string): string | null => {
  if (!code || code === '0') return null;
  const msg = (errorCodes as Record<string, string>)[code];
  return msg ?? `Noma'lum xatolik (kod: ${code})`;
};

const normalizeItems = (raw: unknown): WsItem[] => {
  if (!raw || typeof raw !== 'object') return [];
  if (Array.isArray(raw)) return raw as WsItem[];
  const obj = raw as Record<string, unknown>;
  if (Array.isArray(obj.bsh))   return obj.bsh   as WsItem[];
  if (Array.isArray(obj.items)) return obj.items as WsItem[];
  if (Array.isArray(obj.data))  return obj.data  as WsItem[];
  if (typeof obj.name === 'string' && typeof obj.value === 'string') {
    return [obj as unknown as WsItem];
  }
  return [];
};

export const useBshWebSocket = () => {
  const { addError } = useErrorStore();
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const connect = () => {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => console.log('[BSH WS] Ulanildi:', WS_URL);

      ws.onmessage = (event) => {
        try {
          const raw = JSON.parse(event.data as string);
          const items = normalizeItems(raw);
          items.forEach((item) => {
            if (!item.name?.includes('_kod_avariya')) return;
            const errorMsg = getErrorMessage(item.value);
            if (!errorMsg) return;
            const motorName = extractMotorName(item.name);
            addError(`${motorName} xatolik: ${errorMsg}`);
          });
        } catch (e) {
          console.error('[BSH WS] JSON parse xatosi:', e);
        }
      };

      ws.onerror = (err) => console.error('[BSH WS] Xatolik:', err);
      ws.onclose = () => {
        console.warn('[BSH WS] Uzildi, 3s dan keyin qayta ulanish...');
        setTimeout(connect, 3000);
      };
    };

    connect();
    return () => wsRef.current?.close();
  }, [addError]);
};