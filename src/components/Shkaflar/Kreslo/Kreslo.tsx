import React, { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { 
  createAutoWS, 
  parseDiDoData, 
  DIDO_WS_URL, 
  AI_WS_URL, 
  DiDoItem,
  // filterByModule - endi bizga aynan shu kerak bo'ladi
  filterByModule 
} from '../../api';

const { width } = Dimensions.get('window');
const PANEL_WIDTH = width / 2;
const MODULE_WIDTH = PANEL_WIDTH - 20; 

// Bizga kerakli prefix (Masalan: KKBSH)
const TARGET_PREFIX = 'KSH'; 

const MODULE_TYPES = ['DI', 'DO', 'AI'] as const;
type ModuleType = typeof MODULE_TYPES[number];

const cleanName = (raw: string): string => {
  if (!raw) return "";
  return raw
    .replace(/^[A-Z0-9]+_/, '') // Prefiksni olib tashlaydi
    .replace(/_out_(DO|DI|AI)$/i, '') 
    .replace(/_(DO|DI|AI)$/i, '') 
    .replace(/_/g, ' ') 
    .trim();
};

const LED = ({ active }: { active: boolean }) => (
  <View style={[s.led, active ? s.ledGreen : s.ledGray]}>
    {active && <View style={s.ledGlow} />}
  </View>
);

const Modul = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const [data, setData] = useState<{ [key in ModuleType]: DiDoItem[] }>({ 
    DI: [], 
    DO: [], 
    AI: [] 
  });
  
  const [wsError, setWsError] = useState<string | null>(null);
useEffect(() => {
    // 1. DI va DO ma'lumotlari
    const cleanupDIDO = createAutoWS(
      DIDO_WS_URL, 
      (raw) => {
        const parsed = parseDiDoData(raw);
        const diItems = filterByModule(parsed, `${TARGET_PREFIX}DI`);
        const doItems = filterByModule(parsed, `${TARGET_PREFIX}DO`);
        
        setData(prev => ({ 
          ...prev, 
          DI: diItems, 
          DO: doItems 
        }));
        setWsError(null);
      }, 
      // BU YERDA: Faqat xatolik bo'lsagina setWsError ishlasin
      (connected) => {
        if (!connected) setWsError("DIDO ulanishida xato");
      }
    );

    // 2. AI (Analog) ma'lumotlari
    const cleanupAI = createAutoWS(
      AI_WS_URL, 
      (raw) => {
        const parsed = parseDiDoData(raw);
        const aiItems = filterByModule(parsed, `${TARGET_PREFIX}AI`);
        setData(prev => ({ ...prev, AI: aiItems }));
      }, 
    );

    return () => {
      cleanupDIDO();
      cleanupAI();
    };
  }, []);
  // ... (scrollToModule va renderPairedRows o'zgarishsiz qoladi)
  const scrollToModule = (index: number) => {
    if (index < 0 || index >= MODULE_TYPES.length) return;
    scrollRef.current?.scrollTo({ x: index * MODULE_WIDTH, animated: true });
    setActiveIndex(index);
  };

  const renderPairedRows = (list: DiDoItem[], isAnalog: boolean) => {
    const rows = [];
    for (let i = 0; i < list.length; i += 2) {
      const left = list[i];
      const right = list[i + 1];
      rows.push(
        <View key={left.id || `row-${i}`} style={s.doRow}>
          <View style={s.cell}>
            <Text style={s.doNum}>{i + 1}</Text>
            <View style={s.cellContent}>
              <Text style={s.doLabel} numberOfLines={1}>{cleanName(left.name)}</Text>
              {isAnalog ? <Text style={s.analogValue}>{left.value ?? 0}</Text> : <LED active={Boolean(left.value)} />}
            </View>
          </View>
          {right ? (
            <View style={s.cell}>
              <Text style={s.doNum}>{i + 2}</Text>
              <View style={s.cellContent}>
                <Text style={s.doLabel} numberOfLines={1}>{cleanName(right.name)}</Text>
                {isAnalog ? <Text style={s.analogValue}>{right.value ?? 0}</Text> : <LED active={Boolean(right.value)} />}
              </View>
            </View>
          ) : <View style={s.cellInvisible} />}
        </View>
      );
    }
    return rows;
  };

  return (
    <View style={s.mainContainer}>
      <View style={s.navContainer}>
        <TouchableOpacity onPress={() => scrollToModule(activeIndex - 1)} style={s.navBtn}>
          <Text style={s.navBtnText}>{"\u2039"}</Text>
        </TouchableOpacity>
        <View style={s.tabsWrapper}>
          {MODULE_TYPES.map((label, i) => (
            <TouchableOpacity 
              key={label} 
              onPress={() => scrollToModule(i)} 
              style={[s.tab, activeIndex === i && s.tabActive]}
            >
              <Text style={[s.tabText, activeIndex === i && s.tabTextActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity onPress={() => scrollToModule(activeIndex + 1)} style={s.navBtn}>
          <Text style={s.navBtnText}>{"\u203A"}</Text>
        </TouchableOpacity>
      </View>

      {wsError && <View style={s.errorBar}><Text style={s.errorText}>{wsError}</Text></View>}

      <ScrollView
        ref={scrollRef}
        horizontal
        snapToInterval={MODULE_WIDTH}
        snapToAlignment="start"
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / MODULE_WIDTH);
          setActiveIndex(newIndex);
        }}
      >
        {MODULE_TYPES.map((type) => {
          const list = data[type] || [];
          return (
            <View key={type} style={{ width: MODULE_WIDTH, paddingHorizontal: 5 }}>
              <View style={s.header}>
                <Text style={s.headerTitle}>{type} <Text style={s.headerSub}>MODULE</Text></Text>
                <View style={s.badge}><Text style={s.badgeText}>{list.length}</Text></View>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 15 }}>
                {list.length === 0 ? (
                  <Text style={s.emptyText}>{wsError ? "Ulanish yo'q" : "Ma'lumot kutilmoqda..."}</Text>
                ) : renderPairedRows(list, type === 'AI')}
              </ScrollView>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default Modul;

// Styllar o'zgarishsiz qoladi...
const s = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#0a0a14' },
  navContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 6, backgroundColor: '#111126', borderBottomWidth: 1, borderColor: '#222' },
  navBtn: { width: 30, height: 30, backgroundColor: '#1a1a38', borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  navBtnText: { color: '#00ff00', fontSize: 20 },
  tabsWrapper: { flexDirection: 'row', gap: 5 },
  tab: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 5, backgroundColor: '#1a1a2e' },
  tabActive: { backgroundColor: '#00ff00' },
  tabText: { color: '#aeaeae', fontSize: 10, fontWeight: 'bold' },
  tabTextActive: { color: '#000' },
  errorBar: { backgroundColor: '#ff000022', padding: 4, alignItems: 'center' },
  errorText: { color: '#ff4444', fontSize: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10, paddingHorizontal: 5 },
  headerTitle: { color: '#fff', fontSize: 13, fontWeight: 'bold', letterSpacing: 0.5 },
  headerSub: { fontSize: 9, color: '#888' },
  badge: { backgroundColor: '#00ff0015', paddingHorizontal: 6, borderRadius: 8, borderWidth: 0.5, borderColor: '#00ff0044' },
  badgeText: { color: '#00ff00', fontSize: 9, fontWeight: 'bold' },
  doRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cell: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#15152b', padding: 8, borderRadius: 6, marginHorizontal: 2, borderWidth: 0.8, borderColor: '#252545' },
  cellInvisible: { flex: 1, marginHorizontal: 2 },
  cellContent: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  doNum: { color: '#555', fontSize: 8, fontWeight: 'bold', width: 14 },
  doLabel: { color: '#e2dcdc', fontSize: 9, flex: 1, marginRight: 4 },
  led: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#222' },
  ledGreen: { backgroundColor: '#00ff00', shadowColor: '#00ff00', shadowRadius: 3, elevation: 3 },
  ledGray: { backgroundColor: '#333' },
  ledGlow: { position: 'absolute', width: '100%', height: '100%', backgroundColor: '#ffffff22', borderRadius: 5 },
  analogValue: { color: '#00ff00', fontSize: 10, fontWeight: 'bold' },
  emptyText: { color: '#444', fontSize: 10, textAlign: 'center', marginTop: 30 }
});