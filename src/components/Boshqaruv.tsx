import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { WebView } from 'react-native-webview';

import DualJoystickZone from './Joistik';
import { sendChap, sendUng, sendDeveloper, sendToggle } from './api';

const JSON_DATA = [
  { id: '1',  name: 'YK_qutisini_uchirish_h', value: false },
  { id: '2',  name: 'Boshqarish_zanjiri',      value: false }, // ✅ FIX: bo'sh joy olib tashlandi
  { id: '3',  name: 'Isitgich',                value: false },
  { id: '4',  name: 'Svetafory',               value: false },
  { id: '5',  name: 'Svetaforq',               value: false },
  { id: '6',  name: 'Favqulotda_tuxtash_2',    value: false },
  { id: '7',  name: 'Kutarish',                value: false },
  { id: '8',  name: 'Burilish',                value: false },
  { id: '9',  name: 'Yoritish_1',              value: false },
  { id: '10', name: 'Kovsh_qopqoui',           value: false },
  { id: '11', name: 'Zinani_tushirish',         value: false },
  { id: '12', name: 'Bosim',                   value: false },
  { id: '13', name: 'Yurish',                  value: false },
  { id: '14', name: 'Yoritish_2',              value: false },
  { id: '15', name: 'Kabel_barabani',          value: false },
  { id: '16', name: 'Zinani_kutarish',          value: false },
  { id: '17', name: 'Jostik_signali_Ung',      value: false },
  { id: '18', name: 'Jostik_signali_Chap',     value: false },
  { id: '19', name: 'Favqulotda_tuxtash_1',    value: false },
  { id: '20', name: 'YK_qutisini_yoqish_h',   value: false },
  { id: '21', name: 'Xatoliklarni_sozlash',    value: false },
  { id: '22', name: 'Kuzov_ventilyatori',      value: false },
  { id: '23', name: 'Pastgi_ramani_moylash',   value: false },
  { id: '24', name: 'Kompressor',              value: false },
  { id: '25', name: 'Ishga_ruxsat',            value: false },
];

// ─── WebSocket nomi → lokal nom xaritasi ──────────────────────────────────────
// ⚠️ TODO: "???" bilan belgilangan nomlarni server logidan tekshirib tasdiqlang!
//    ws.onmessage da console.log qo'shib server nomlarini ko'ring.
const WS_NAME_MAP: Record<string, string> = {
  // KM (kontaktor) signallari
  'KM_Kutarish_on':              'Kutarish',
  'KM_Bosim_on':                 'Bosim',
  'KM_Burilish_on':              'Burilish',
  'KM_Yurish_on':                'Yurish',
  'KM_Kovush_Qopqogi_on':        'Kovsh_qopqoui',
  'KM_Kabel_Barabani_on':        'Kabel_barabani',

  // Chiqish (output) signallari
  'YK_Qutisini_yoqish_out':      'YK_qutisini_yoqish_h',
  'YK_Qutisini_uchirish_out':    'YK_qutisini_uchirish_h',
  'Xatoliklarni_Sozlash_out':    'Xatoliklarni_sozlash',
  'Boshqarish_Zanjiri_out':      'Boshqarish_zanjiri',   // ✅ FIX: bo'sh joy yo'q
  'Kuzov_ventilyatori_out':      'Kuzov_ventilyatori',
  'Isitgich_out':                'Isitgich',
  'Pastdagi_Ramani_moylash_out': 'Pastgi_ramani_moylash',
  'Svetafor_qizil_out':          'Svetaforq',
  'Svetafor_yashil_out':         'Svetafory',
  'Kompressor_out':              'Kompressor',
  'Yoritish_1_out':              'Yoritish_1',
  'Yoritish_2_out':              'Yoritish_2',
  'Zinani_Tushirish_out':        'Zinani_tushirish',
  'Zinani_Kutarish_out':         'Zinani_kutarish',

  // ✅ FIX: Quyidagi mappinglar ETISHMAYOTGAN edi — qo'shildi
  // ⚠️ Server yuborayotgan aniq nomni console.log orqali tasdiqlang!
  'Ishga_Ruxsat_out':            'Ishga_ruxsat',        // ??? server nomini tekshiring
  'Favqulotda_Tuxtash_1_out':    'Favqulotda_tuxtash_1', // ??? server nomini tekshiring
  'Favqulotda_Tuxtash_2_out':    'Favqulotda_tuxtash_2', // ??? server nomini tekshiring
  'Jostik_Ung_out':              'Jostik_signali_Ung',   // ??? server nomini tekshiring
  'Jostik_Chap_out':             'Jostik_signali_Chap',  // ??? server nomini tekshiring
};

const SERVER_URL = `http://192.168.5.168:8080/`;
const RIGHT_SLOTS = JSON_DATA.slice(0, 13);
const LEFT_SLOTS  = JSON_DATA.slice(13);

export default function Boshqaruv({ navigation }: any) {
  const webViewRef = useRef<WebView>(null);
  const [devActive, setDevActive] = useState<'eks' | 'rejim' | null>(null);
  const [wsConnected, setWsConnected] = useState(false); // ✅ FIX: ulanish holati
  const [ishgaRuxsat, setIshgaRuxsat] = useState(false);

  const [buttonStates, setButtonStates] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    JSON_DATA.forEach(item => (initial[item.name] = item.value));
    return initial;
  });

  // ==================== WebSocket (auto-reconnect) ====================
  // ✅ FIX: uzilsa 3 soniyada qayta ulanadi
  useEffect(() => {
    let ws: WebSocket;
    let destroyed = false;
    let retryTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      if (destroyed) return;

      ws = new WebSocket('ws://192.168.0.44:1011/ekg10/jostik_plc_ws');

      ws.onopen = () => {
        console.log('✅ WebSocket ulandi');
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          // ─── DEBUG: server nomlarini ko'rish uchun vaqtincha ───
          // Barcha server nomlarini aniqlash uchun quyidagi qatorni
          // bir marta yoqib, logdan nomlarni oling, keyin o'chiring:
          // console.log('📡 Server nomlari:', data.j?.map((i: any) => i.name));
          // ────────────────────────────────────────────────────────

          if (data.j && Array.isArray(data.j)) {
            setButtonStates(prev => {
              const updated = { ...prev };
              data.j.forEach((item: any) => {
                const localName = WS_NAME_MAP[item.name];
                if (localName !== undefined) {
                  updated[localName] = !!item.value;
                }
                // ✅ FIX: mapping topilmagan nomlarni log qilish
                // (Ishga_ruxsat kabi noma'lum nomlarni aniqlash uchun)
                else {
                  // console.warn('⚠️ Mapping yo\'q:', item.name, '=', item.value);
                }
              });
              return updated;
            });
          }
        } catch (e) {
          console.error('WebSocket parse xatosi:', e);
        }
      };

      ws.onerror = (e) => {
        console.error('WebSocket error:', e);
        ws.close();
      };

      ws.onclose = () => {
        console.log('WebSocket yopildi. 3s dan keyin qayta ulanadi...');
        setWsConnected(false);
        // ✅ FIX: auto-reconnect
        if (!destroyed) {
          retryTimer = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      destroyed = true;
      clearTimeout(retryTimer);
      ws?.close();
    };
  }, []);

  // ==================== Impulsli Toggle ====================
const toggleButton = useCallback(async (name: string) => {
  
  // ✅ Faqat "Ishga_ruxsat" uchun alohida logika
  if (name === 'Ishga_ruxsat') {
    const newValue = !ishgaRuxsat;
    setIshgaRuxsat(newValue);
    await sendToggle(name, newValue);
    // ← false qaytarib yubormaydi, shunday qoladi
    return;
  }

  // Qolgan 24 ta tugma avvalgidek — impuls
  await sendToggle(name, true);
  setTimeout(async () => {
    await sendToggle(name, false);
  }, 100);

}, [ishgaRuxsat]); // ← ishgaRuxsat ni dependency ga qo'shing

  // ==================== Toggle Grid ====================
  const ToggleGrid = ({ slots, title }: { slots: any[]; title: string }) => {
    const rows: any[][] = [];
    for (let i = 0; i < slots.length; i += 2) {
      rows.push(slots.slice(i, i + 2));
    }

    return (
      <View style={gst.wrapper}>
        <View style={gst.header}>
          <Text style={gst.headerTitle}>{title}</Text>
        </View>
        <View style={gst.grid}>
          {rows.map((row, rowIndex) => (
            <View key={rowIndex} style={gst.row}>
              {row.map((item: any) => {
                const isOn = buttonStates[item.name];
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[gst.btn, isOn ? gst.btnOn : gst.btnOff]}
                    onPress={() => toggleButton(item.name)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[gst.btnLabel, isOn && gst.btnLabelOn]}
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              {row.length === 1 && <View style={gst.emptyBtn} />}
            </View>
          ))}
        </View>
      </View>
    );
  };

  const handleDev = async (key: 'eks' | 'rejim') => {
    setDevActive(key);
    await sendDeveloper(true,  key);
    await sendDeveloper(false, key === 'eks' ? 'rejim' : 'eks');
  };

  const centerCard = (
    <View style={st.centerCard}>
      <View style={{ alignItems: 'center' }}>
        <Text style={[st.devBtnText, { color: '#FFF' }]}>Rejim</Text>
      </View>
      <TouchableOpacity
        onPress={() => handleDev('eks')}
        style={[st.devBtn, devActive === 'eks' && st.devBtnActive]}
      >
        <Text style={[st.devBtnText, devActive === 'eks' && st.devBtnTextActive]}>EKS</Text>
        <View style={[st.devDot, { backgroundColor: devActive === 'eks' ? '#08CB00' : '#333' }]} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => handleDev('rejim')}
        style={[st.devBtn, devActive === 'rejim' && st.devBtnActive]}
      >
        <Text style={[st.devBtnText, devActive === 'rejim' && st.devBtnTextActive]}>Xod</Text>
        <View style={[st.devDot, { backgroundColor: devActive === 'rejim' ? '#08CB00' : '#333' }]} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={st.root}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Orqaga</Text>
      </TouchableOpacity>

      {/* ✅ FIX: ulanish holatini ko'rsatish */}
      <View style={[st.statusBar, { backgroundColor: wsConnected ? '#08CB00' : '#CC3300' }]}>
        <Text style={st.statusText}>
          {wsConnected ? 'Tizim: Online' : 'Tizim: Offline — qayta ulanmoqda...'}
        </Text>
      </View>

      <View style={st.body}>
        <View style={st.col}>
          <ToggleGrid slots={LEFT_SLOTS} title="Chap Panel" />
        </View>
        <View style={st.center}>
          <WebView
            ref={webViewRef}
            source={{ uri: SERVER_URL }}
            style={st.webview}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            originWhitelist={['*']}
          />
          <TouchableOpacity
            style={st.reloadBtn}
            onPress={() => webViewRef.current?.reload()}
          >
            <Text>🔄</Text>
          </TouchableOpacity>
        </View>
        <View style={st.col}>
          <ToggleGrid slots={RIGHT_SLOTS} title="O'ng Panel" />
        </View>
      </View>

      <View style={st.joystickBar}>
        <DualJoystickZone
          leftCfg={{
            upLabel:    devActive === 'rejim' ? '1-yurish+' : 'Bosm+',
            upVal:      2,
            downLabel:  devActive === 'rejim' ? '1-yurish-' : 'Bosm-',
            downVal:    1,
            leftLabel:  'Kabel Barabani-',
            leftVal:    3,
            rightLabel: 'Kabel Barabani+',
            rightVal:   4,
            sendFn:     sendChap,
          }}
          rightCfg={{
            upLabel:    devActive === 'rejim' ? '2-yurish-' : 'Pastga',
            upVal:      1,
            downLabel:  devActive === 'rejim' ? '2-yurish+' : 'Tepaga',
            downVal:    2,
            leftLabel:  'Chapga burish',
            leftVal:    3,
            rightLabel: 'O`ngga burish',
            rightVal:   4,
            sendFn:     sendUng,
          }}
          centerContent={centerCard}
        />
      </View>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const gst = StyleSheet.create({
  wrapper: {
    flex: 1,
    margin: 3,
    backgroundColor: '#0D2040',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2255AA',
  },
  header: {
    padding: 8,
    backgroundColor: '#0A1A35',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#2255AA',
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#88BBEE' },
  grid: { flex: 1, padding: 6, gap: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  btn: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    minHeight: 32,
  },
  btnOff:       { backgroundColor: '#0A1E3C', borderColor: '#1E4888' },
  btnOn:        { backgroundColor: '#063018', borderColor: '#08CB00' },
  btnLabel:     { color: '#6699CC', fontSize: 13.5, textAlign: 'center', fontWeight: '500' },
  btnLabelOn:   { color: '#FFFFFF' },
  emptyBtn:     { flex: 1 },
});

const st = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#080E1A',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
  },
  statusBar: {
    height: 40,
    margin: 5,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusText:   { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  body:         { flex: 1, flexDirection: 'row' },
  col:          { flex: 2 },
  center:       { flex: 5, marginHorizontal: 2 },
  webview:      { flex: 1, borderRadius: 10 },
  reloadBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 8,
    backgroundColor: '#00000088',
    borderRadius: 5,
  },
  joystickBar: {
    height: 280,
    flexDirection: 'row',
    backgroundColor: '#050A15',
    borderTopWidth: 2,
    borderColor: '#1A3A6A',
  },
  centerCard: {
    width: 100,
    zIndex: 30,
    justifyContent: 'center',
    gap: 15,
    paddingHorizontal: 5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#1A3A6A',
    backgroundColor: '#050A15',
  },
  devBtn: {
    height: 60,
    backgroundColor: '#0A1E3C',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E4888',
    alignItems: 'center',
    justifyContent: 'center',
  },
  devBtnActive:     { backgroundColor: '#063018', borderColor: '#08CB00' },
  devBtnText:       { color: '#88BBEE', fontSize: 12, fontWeight: 'bold' },
  devBtnTextActive: { color: '#FFF' },
  devDot:           { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
});

const styles = StyleSheet.create({
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 55 : 25,
    left: 15,
    backgroundColor: '#1E4888',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    zIndex: 100,
  },
  backText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
});