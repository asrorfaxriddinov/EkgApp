// src/api.ts
export const API_BASE      = 'http://192.168.0.44:1011/ekg10';
export const BSH_WS_URL    = 'ws://192.168.0.44:1011/ekg10/bsh_ws';
export const ENGINE_WS_URL = 'ws://192.168.0.44:1011/ekg10/engine_ws';
export const QKM_WS_URL    = 'ws://192.168.0.44:1011/ekg10/kmq_ws';
export const DIDO_WS_URL   = 'ws://192.168.0.44:1011/ekg10/dido_ws';
export const AI_WS_URL   = 'ws://192.168.0.44:1011/ekg10/ai_ws';
// ─── Types ────────────────────────────────────────────────────────────────────

export type BshData    = Record<string, string>;
export type EngineData = Record<string, string>;

export type QKMItem = {
  id: string;
  name: string;
  value: boolean;
};

// DI / DO item turi
// n: 'KSHDO' | 'KSHDI' | 'BOBSHDI' | 'BOBSHDO' | 'YBSHDI' | 'YBSHDO' | ...
export type DiDoItem = {
  id: string;
  n: string;   // modul nomi: BOBSHDO, BOBSHDI, YBSHDO, ...
  name: string; // signal nomi: BOBSH_Asosiy_kontaktor_KM1_out_DO
  value: boolean;
};

// ─── WebSocket parsers ────────────────────────────────────────────────────────

export function parseBshData(raw: string): BshData {
  try {
    const json = JSON.parse(raw);
    const result: BshData = {};
    for (const item of json.bsh as { name: string; value: string }[]) {
      result[item.name] = item.value;
    }
    return result;
  } catch {
    return {};
  }
}

export function parseEngineData(raw: string): EngineData {
  try {
    const json = JSON.parse(raw);
    const result: EngineData = {};
    for (const item of json.e as { name: string; value: string }[]) {
      result[item.name] = item.value;
    }
    return result;
  } catch {
    return {};
  }
}

export function parseQKMData(raw: string): QKMItem[] {
  try {
    const json = JSON.parse(raw);
    return json.q || [];
  } catch {
    return [];
  }
}

// dido_ws parser — { "a": [ { id, n, name, value }, ... ] }
export function parseDiDoData(raw: string): DiDoItem[] {
  try {
    const json = JSON.parse(raw);
    return (json.a as DiDoItem[]) || [];
  } catch {
    return [];
  }
}

// Qulay filter yordamchilari
export const filterByModule = (items: DiDoItem[], module: string): DiDoItem[] =>
  items.filter(item => item.n === module);

export const filterDO = (items: DiDoItem[]): DiDoItem[] =>
  items.filter(item => item.n.endsWith('DO'));

export const filterDI = (items: DiDoItem[]): DiDoItem[] =>
  items.filter(item => item.n.endsWith('DI'));

// Prefix bo'yicha filter: 'BOBSH', 'YBSH', 'BUBSH', 'KBSH', ...
export const filterByPrefix = (items: DiDoItem[], prefix: string): DiDoItem[] =>
  items.filter(item => item.name.toUpperCase().startsWith(prefix.toUpperCase()));

// ─── WebSocket connector (auto-reconnect) ────────────────────────────────────

export function createAutoWS(
  url: string,
  onMessage: (raw: string) => void,
  onStatusChange?: (connected: boolean) => void,
): () => void {
  let ws: WebSocket | null = null;
  let destroyed = false;
  let retryTimer: ReturnType<typeof setTimeout>;

  const connect = () => {
    if (destroyed) return;
    try {
      ws = new WebSocket(url);
    } catch {
      if (!destroyed) retryTimer = setTimeout(connect, 3000);
      return;
    }

    ws.onopen    = () => onStatusChange?.(true);
    ws.onmessage = (e) => onMessage(e.data);
    ws.onclose   = () => {
      onStatusChange?.(false);
      if (!destroyed) retryTimer = setTimeout(connect, 3000);
    };
    ws.onerror   = () => ws?.close();
  };

  connect();
  return () => {
    destroyed = true;
    clearTimeout(retryTimer);
    ws?.close();
  };
}

// ─── Safe number parse ────────────────────────────────────────────────────────

export const n = (v: string | undefined): number => {
  const p = parseFloat(v ?? '0');
  return isNaN(p) ? 0 : Math.abs(p);
};

// ─── HTTP API ─────────────────────────────────────────────────────────────────

export const sendChap = async (v: number) => {
  try {
    await fetch(`${API_BASE}/ekgwc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Ekgwc: v, Name: 'Ekgwc' }),
    });
  } catch (e: any) { console.error('EKGWC error:', e?.message); }
};

export const sendUng = async (v: number) => {
  try {
    await fetch(`${API_BASE}/ekgwu`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Ekgwu: v, Name: 'Ekgwu' }),
    });
  } catch (e: any) { console.error('EKGWU error:', e?.message); }
};

export const sendDeveloper = async (Developer: boolean, Name: string) => {
  try {
    await fetch(`${API_BASE}/writedeveloper`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Developer, Name }),
    });
  } catch (e: any) { console.error('DEVELOPER error:', e?.message); }
};

export const sendToggle = async (name: string, value: boolean) => {
  const body = { name, value };

  console.log('📤 SERVER GA SO\'ROV:');
  console.log('   URL   :', `${API_BASE}/jostikp`);
  console.log('   METHOD: PUT');
  console.log('   BODY  :', JSON.stringify(body));

  try {
    const res = await fetch(`${API_BASE}/jostikp`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const status = res.status;
    const text = await res.text();

    console.log('📥 SERVER JAVOBI:');
    console.log('   STATUS:', status);
    console.log('   JAVOB :', text);

  } catch (e: any) {
    console.error('❌ XATO:', e?.message);
  }
};