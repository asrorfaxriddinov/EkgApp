// src/components/home.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  BSH_WS_URL,
  ENGINE_WS_URL,
  BshData,
  EngineData,
  createAutoWS,
  n,
  parseBshData,
  parseEngineData,
} from './api';

// ─── Theme ───────────────────────────────────────────────────────────────────
const C = {
  bg:      '#080E1A',
  cardBg:  '#111B2D',
  motorBg: '#0A1525',
  accent:  '#08CB00',
  info:    '#88BBEE',
  border:  '#1E2D45',
  gaugeBg: '#050A14',
  label:   '#445566',
  error:   '#FF1111',
  warning: '#FFBB00',
};

// ─── Status Helper ───────────────────────────────────────────────────────────
const getStatus = (val: string | number) => {
  const s = String(val);
  if (s === '817' || s === '0') return { txt: 'STOP', col: C.label };
  if (s === '823') return { txt: 'START', col: C.accent };
  if (s === '888') return { txt: 'AVARIYA', col: C.error };
  if (s === '819') return { txt: 'TAYYOR', col: C.info };
  return { txt: 'Noma’lum', col: C.label };
};

// ─── Gauge color by range ─────────────────────
function gaugeColor(pct: number): string {
  if (pct <= 32) return 'rgb(85,255,86)';
  if (pct <= 54) return 'rgb(0,255,0)';
  if (pct <= 76) return 'rgb(255,255,0)';
  if (pct <= 87) return 'rgb(255,17,17)';
  return 'rgb(255,0,0)';
}

const GaugeBar = ({ value }: { value: number }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const pct  = Math.min(Math.max(Math.round(value), 0), 100);

  useEffect(() => {
    Animated.timing(anim, { toValue: pct, duration: 800, useNativeDriver: false }).start();
  }, [pct]);

  const color = gaugeColor(pct);

  return (
    <View style={g.wrap}>
      <View style={g.bg}>
        <Animated.View style={[g.fill, { height: anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), backgroundColor: color }]} />
      </View>
      <Text style={[g.lbl, { color }]}>{pct}%</Text>
    </View>
  );
};

const g = StyleSheet.create({
  wrap: { width: 34, alignItems: 'center' },
  bg:   { width: 8, height: 65, backgroundColor: C.gaugeBg, borderRadius: 4, overflow: 'hidden', justifyContent: 'flex-end' },
  fill: { width: '100%' },
  lbl:  { fontSize: 8, marginTop: 2, fontWeight: 'bold' },
});

// ─── MotorRow ─────────────────────────────────────────────────────────────────

type MotorProps = {
  tag:    string;
  tok:    number;
  u:      number;
  uyg:    number;
  temp:   number;
  foiz:   number;
  status: string | number;
};

const MotorRow = ({ tag, tok, u, uyg, temp, foiz, status }: MotorProps) => {
  const st = getStatus(status);
  
  return (
    <View style={s.motorRow}>
      <View style={s.motorTag}>
        <Text style={s.motorTagTxt}>{tag}</Text>
      </View>

      <View style={s.motorInfo}>
        <View style={s.di}><Text style={s.lbl}>I tok:</Text><Text style={s.val}>{tok.toFixed(1)} A</Text></View>
        <View style={s.di}><Text style={s.lbl}>U kuch:</Text><Text style={s.val}>{u.toFixed(1)} V</Text></View>
        <View style={s.di}><Text style={s.lbl}>I uyg':</Text><Text style={s.val}>{uyg.toFixed(1)} A</Text></View>
        <View style={s.di}><Text style={s.lbl}>Temp:</Text><Text style={[s.val, { color: temp > 80 ? C.error : '#FFF' }]}>{temp.toFixed(1)}°C</Text></View>

        <View style={[s.statusBadge, { borderColor: st.col }]}>
          <Text style={[s.statusTxt, { color: st.col }]}>{st.txt}</Text>
        </View>
      </View>

      <GaugeBar value={foiz} />
    </View>
  );
};

// ─── Home ────────────────────────────────────────────────────────────────────

export default function Home({ navigation }: any) {
  const { width }  = useWindowDimensions();
  const numCols    = width > 900 ? 3 : 2;
  const cardWidth  = (width - 60) / numCols;

  const [bsh, setBsh]     = useState<BshData>({});
  const [eng, setEng]     = useState<EngineData>({});
  const [bshOk, setBshOk] = useState(false);
  const [engOk, setEngOk] = useState(false);

  useEffect(() => {
    const stopBsh = createAutoWS(BSH_WS_URL, (r) => setBsh(parseBshData(r)), setBshOk);
    const stopEng = createAutoWS(ENGINE_WS_URL, (r) => setEng(parseEngineData(r)), setEngOk);
    return () => { stopBsh(); stopEng(); };
  }, []);

  const bv = (k: string) => n(bsh[k]);
  
  const motor = (prefix: string, mx: string, engKey: string): MotorProps => ({
    tag:  mx,
    tok:  n(eng[engKey]),
    u:    bv(`${prefix}_${mx}_V`),
    uyg:  bv(`${prefix}_${mx}_A`),
    temp: bv(`${prefix}_${mx}_Motor_temperatura`),
    foiz: bv(`${prefix}_${mx}_Drive_current_foiz`) || bv(`${prefix}_${mx}Drive_current_foiz`),
    status: bsh[`${prefix}_${mx}_status_word`] || '0',
  });

  const cards = [
    { title: "KO'TARISH", motors: [motor('KBSH', 'M1', 'KBSH_Mator_toki_1'), motor('KBSH', 'M5', 'KBSH_Mator_toki_2')] },
    { title: "BURISH",    motors: [motor('BUBSH', 'M1', 'BUBSH_Mator_toki_1'), motor('BUBSH', 'M5', 'BUBSH_Mator_toki_2')] },
    { title: "YURISH",    motors: [motor('YBSH', 'M1', 'YBSH_Mator_toki_1'), motor('YBSH', 'M5', 'YBSH_Mator_toki_2')] },
    { title: "BOSIM",     motors: [motor('BOBSH', 'M1', 'BOBSH_Mator_toki_1')] },
    { title: "BARABAN",   motors: [motor('KKBSH', 'M5', 'Baraban_Mator_toki_1')] },
    { title: "KOVUSH",    motors: [motor('KKBSH', 'M1', 'Kovsh_Mator_toki_1')] },
  ];

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>EKG-10</Text>
        <View style={s.connRow}>
          <View style={[s.dot, { backgroundColor: bshOk ? C.accent : C.error }]} /><Text style={s.connTxt}>BSH</Text>
          <View style={{ width: 15 }} />
          <View style={[s.dot, { backgroundColor: engOk ? C.accent : C.error }]} /><Text style={s.connTxt}>ENGINE</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.grid}>
          {cards.map((card) => (
            <View key={card.title} style={[s.card, { width: cardWidth }]}>
              <Text style={s.cardTitle}>{card.title}</Text>
              {card.motors.map((m, idx) => (
                <MotorRow key={idx} {...m} />
              ))}
            </View>
          ))}
        </View>

        <TouchableOpacity style={s.btn} onPress={() => navigation.navigate('Boshqaruv')}>
          <Text style={s.btnTxt}>📡 Masofaviy boshqaruv</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.btn, { backgroundColor: C.cardBg, marginTop: 10 }]} onPress={() => navigation.navigate('Shkaflar')}>
          <Text style={[s.btnTxt, { color: C.info }]}>Shkaflar holati</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingTop: 40 },
  header:    { alignItems: 'center', marginBottom: 15 },
  title:     { fontSize: 36, fontWeight: 'bold', color: C.accent, letterSpacing: 2 },
  connRow:   { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  dot:       { width: 7, height: 7, borderRadius: 4, marginRight: 5 },
  connTxt:   { color: C.info, fontSize: 11, fontWeight: '600' },
  scroll:    { paddingHorizontal: 15, paddingBottom: 30 },
  grid:      { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card:      { backgroundColor: C.cardBg, borderRadius: 10, padding: 8, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  cardTitle: { color: C.info, fontSize: 12, fontWeight: 'bold', marginBottom: 8, textAlign: 'center', opacity: 0.8 },
  motorRow:  { backgroundColor: C.motorBg, borderRadius: 6, padding: 6, marginBottom: 6, flexDirection: 'row', alignItems: 'center' },
  motorTag:  { width: 24, height: 24, borderRadius: 12, backgroundColor: '#08CB0020', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  motorTagTxt: { color: C.accent, fontSize: 10, fontWeight: 'bold' },
  motorInfo: { flex: 1 },
  di:        { flexDirection: 'row', justifyContent: 'space-between', paddingRight: 10, marginBottom: 1 },
  lbl:       { color: C.label, fontSize: 10 },
  val:       { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  statusBadge: { 
    marginTop: 4, 
    borderWidth: 1, 
    borderRadius: 4, 
    paddingVertical: 1, 
    alignItems: 'center',
    marginRight: 10
  },
  statusTxt: { fontSize: 9, fontWeight: 'bold' },
  btn:    { backgroundColor: C.accent, paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  btnTxt: { color: '#000', fontSize: 16, fontWeight: 'bold' },
});