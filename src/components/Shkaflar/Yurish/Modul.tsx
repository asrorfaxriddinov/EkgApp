import React, { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { 
  createAutoWS, 
  parseDiDoData, 
  filterByPrefix, 
  filterDO, 
  filterDI, 
  DIDO_WS_URL, 
  AI_WS_URL, 
  DiDoItem 
} from '../../api';

const { width } = Dimensions.get('window');
const PANEL_WIDTH = width / 2;
const MODULE_WIDTH = PANEL_WIDTH - 20; 

const MODULE_TYPES = ['DI', 'DO', 'AI'];

const cleanName = (raw: string): string =>
  raw
    .replace(/^[A-Z0-9]+_/, '')
    .replace(/_out_(DO|DI|AI)$/i, '')
    .replace(/_(DO|DI|AI)$/i, '')
    .replace(/_/g, ' ')
    .trim();

const LED = ({ active }: { active: boolean }) => (
  <View style={[s.led, active ? s.ledGreen : s.ledGray]}>
    {active && <View style={s.ledGlow} />}
  </View>
);

const Modul = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const [data, setData] = useState<{ [key: string]: DiDoItem[] }>({ DI: [], DO: [], AI: [] });

  useEffect(() => {
    const cleanup = createAutoWS(DIDO_WS_URL, (raw) => {
      const parsed = parseDiDoData(raw);
      const ybshAll = filterByPrefix(parsed, 'YBSH');
      setData(prev => ({ ...prev, DI: filterDI(ybshAll), DO: filterDO(ybshAll) }));
    }, () => {});
    return () => cleanup();
  }, []);

  useEffect(() => {
    const cleanup = createAutoWS(AI_WS_URL, (raw) => {
      const parsed = parseDiDoData(raw);
      const ybshAI = filterByPrefix(parsed, 'YBSH');
      setData(prev => ({ ...prev, AI: ybshAI }));
    }, () => {});
    return () => cleanup();
  }, []);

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
        <View key={left?.id || i} style={s.doRow}>
          {/* Chap Uyacha: Pin -> Matn -> LED/Value */}
          <View style={s.cell}>
            <Text style={s.doNum}>{i + 1}</Text>
            <Text style={s.doLabel} numberOfLines={1}>{cleanName(left.name)}</Text>
            {isAnalog ? (
              <Text style={s.analogValue}>{left.value ?? 0}</Text>
            ) : (
              <LED active={!!left.value} />
            )}
          </View>

          {/* O'ng Uyacha: Pin -> Matn -> LED/Value */}
          {right ? (
            <View style={s.cell}>
              <Text style={s.doNum}>{i + 2}</Text>
              <Text style={s.doLabel} numberOfLines={1}>{cleanName(right.name)}</Text>
              {isAnalog ? (
                <Text style={s.analogValue}>{right.value ?? 0}</Text>
              ) : (
                <LED active={!!right.value} />
              )}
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
            <TouchableOpacity key={i} onPress={() => scrollToModule(i)} style={[s.tab, activeIndex === i && s.tabActive]}>
              <Text style={[s.tabText, activeIndex === i && s.tabTextActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity onPress={() => scrollToModule(activeIndex + 1)} style={s.navBtn}>
          <Text style={s.navBtnText}>{"\u203A"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        snapToInterval={MODULE_WIDTH}
        snapToAlignment="start"
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / MODULE_WIDTH))}>
        {MODULE_TYPES.map(type => {
          const list = data[type] || [];
          const isAnalog = type === 'AI';
          return (
            <View key={type} style={{ width: MODULE_WIDTH, paddingHorizontal: 5 }}>
              <View style={s.header}>
                <Text style={s.headerTitle}>{type} <Text style={s.headerSub}>MODULE</Text></Text>
                <View style={s.badge}>
                  <Text style={s.badgeText}>{list.length}</Text>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 15 }}>
                {list.length === 0 ? (
                  <Text style={s.emptyText}>{isAnalog ? "Yuklanmoqda..." : "Kutilmoqda..."}</Text>
                ) : renderPairedRows(list, isAnalog)}
              </ScrollView>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default Modul;

const s = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#0a0a14', borderRightWidth: 1, borderColor: '#1e1e30' },
  navContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 8, 
    backgroundColor: '#111126',
    borderBottomWidth: 1,
    borderColor: '#222'
  },
  navBtn: { width: 32, height: 32, backgroundColor: '#1a1a38', borderRadius: 6, justifyContent: 'center', alignItems: 'center', borderWidth: 0.5, borderColor: '#333' },
  navBtnText: { color: '#00ff00', fontSize: 24, lineHeight: 28 },
  tabsWrapper: { flexDirection: 'row', gap: 6 },
  tab: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 4, backgroundColor: '#1a1a2e' },
  tabActive: { backgroundColor: '#00ff00' },
  tabText: { color: '#888', fontSize: 11, fontWeight: 'bold' },
  tabTextActive: { color: '#000' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginVertical: 12, paddingHorizontal: 8 },
  headerTitle: { color: '#fff', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  headerSub: { fontSize: 10, color: '#444' },
  badge: { backgroundColor: '#00ff0015', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, borderWidth: 1, borderColor: '#00ff0033' },
  badgeText: { color: '#00ff00', fontSize: 11, fontWeight: 'bold' },

  doRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  cell: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#15152b', 
    paddingVertical: 8,
    paddingHorizontal: 10, 
    borderRadius: 4, 
    marginHorizontal: 2,
    borderLeftWidth: 3,
    borderLeftColor: '#00ff0022',
    justifyContent: 'space-between' 
  },
  cellInvisible: { flex: 1, marginHorizontal: 2 },
  
  doNum: { color: '#444466', fontSize: 10, fontWeight: 'bold', width: 20 },
  doLabel: { 
    color: '#ccc', 
    fontSize: 12, 
    flex: 1, 
    marginLeft: 5, 
    marginRight: 10,
    textAlign: 'left' 
  },
  
  led: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#222', borderWidth: 1, borderColor: '#333' },
  ledGreen: { 
    backgroundColor: '#00ff00', 
    borderColor: '#afff00',
    shadowColor: '#00ff00',
    shadowRadius: 4,
    elevation: 5 
  },
  ledGray: { backgroundColor: '#222', borderColor: '#444' },
  ledGlow: { position: 'absolute', width: '100%', height: '100%', backgroundColor: '#ffffff44', borderRadius: 6 },
  
  analogValue: { 
    color: '#00ff00', 
    fontSize: 12, 
    fontWeight: 'bold', 
    fontFamily: 'monospace',
    textAlign: 'right',
    minWidth: 30
  },
  emptyText: { color: '#444', fontSize: 12, textAlign: 'center', marginTop: 40 }
});