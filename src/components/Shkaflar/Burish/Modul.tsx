import React, { useState, useRef, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { createAutoWS, parseDiDoData, filterByPrefix, filterDO, filterDI, DIDO_WS_URL, AI_WS_URL, DiDoItem } from '../../api';

const { width } = Dimensions.get('window');
// Panel ekranning yarmi bo'lgani uchun MODULE_WIDTH ni aniq hisoblaymiz
const PANEL_WIDTH = width / 2;
const MODULE_WIDTH = PANEL_WIDTH - 20; 

const MODULE_TYPES = ['DI', 'DO', 'AI'];

const cleanName = (raw: string): string =>
  raw.replace(/^[A-Z0-9]+_/, '').replace(/_out_(DO|DI|AI)$/i, '').replace(/_(DO|DI|AI)$/i, '').replace(/_/g, ' ').trim();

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
      const bubshAll = filterByPrefix(parsed, 'BUBSH');
      setData(prev => ({ ...prev, DI: filterDI(bubshAll), DO: filterDO(bubshAll) }));
    }, () => {});
    return () => cleanup();
  }, []);

  useEffect(() => {
    const cleanup = createAutoWS(AI_WS_URL, (raw) => {
      const parsed = parseDiDoData(raw);
      const bubshAI = filterByPrefix(parsed, 'BUBSH');
      setData(prev => ({ ...prev, AI: bubshAI }));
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
        <View key={left.id || i} style={s.doRow}>
          {/* Chap Blok */}
          <View style={s.cell}>
            <Text style={s.doNum}>{i + 1}</Text>
            <View style={s.cellContent}>
              <Text style={s.doLabel} numberOfLines={1}>{cleanName(left.name)}</Text>
              {isAnalog ? <Text style={s.analogValue}>{left.value ?? 0}</Text> : <LED active={!!left.value} />}
            </View>
          </View>
          {/* O'ng Blok */}
          {right ? (
            <View style={s.cell}>
              <Text style={s.doNum}>{i + 2}</Text>
              <View style={s.cellContent}>
                <Text style={s.doLabel} numberOfLines={1}>{cleanName(right.name)}</Text>
                {isAnalog ? <Text style={s.analogValue}>{right.value ?? 0}</Text> : <LED active={!!right.value} />}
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
      {/* Navigatsiya Paneli */}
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
                {list.length > 0 && (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{list.length}</Text>
                  </View>
                )}
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 15 }}>
                {list.length === 0 ? (
                  <Text style={s.emptyText}>{isAnalog ? "Signal yo'q" : "Kutilmoqda..."}</Text>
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
  mainContainer: { flex: 1, backgroundColor: '#0a0a14', borderWidth: 1, borderColor: '#1e1e30' },
  navContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 6, 
    backgroundColor: '#111126',
    borderBottomWidth: 1,
    borderColor: '#222'
  },
  navBtn: { width: 30, height: 30, backgroundColor: '#1a1a38', borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  navBtnText: { color: '#00ff00', fontSize: 20 },
  tabsWrapper: { flexDirection: 'row', gap: 5 },
  tab: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, backgroundColor: '#1a1a2e' },
  tabActive: { backgroundColor: '#00ff00' },
  tabText: { color: '#e7e0e0', fontSize: 10, fontWeight: 'bold' },
  tabTextActive: { color: '#000' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10, paddingHorizontal: 5 },
  headerTitle: { color: '#fff', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  headerSub: { fontSize: 10, color: '#f2eded' },
  badge: { backgroundColor: '#ffffff22', paddingHorizontal: 6, borderRadius: 8 },
  badgeText: { color: '#00ff00', fontSize: 10, fontWeight: 'bold' },

  doRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  cell: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#15152b', 
    padding: 5, 
    borderRadius: 5, 
    marginHorizontal: 2,
    borderWidth: 0.5,
    borderColor: '#2a2a4a'
  },
  cellInvisible: { flex: 1, marginHorizontal: 2 },
    cellContent: { 
    flex: 1, 
    flexDirection: 'row',     // Yonma-yon joylashish
    alignItems: 'center', 
    justifyContent: 'space-between', // Matn chapda, LED o'ngda
    marginLeft: 6 
  },
  doNum: { color: '#f7f7f7', fontSize: 14, fontWeight: 'bold', width: 18 },
  doLabel: { color: '#aaa', fontSize: 16, marginBottom: 1 },
  
  led: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#222' },
  ledGreen: { backgroundColor: '#00ff00', shadowColor: '#00ff00', shadowRadius: 4, elevation: 3 },
  ledGray: { backgroundColor: '#333' },
  ledGlow: { position: 'absolute', width: '100%', height: '100%', backgroundColor: '#ffffff44', borderRadius: 5 },
  
  analogValue: { color: '#00ff00', fontSize: 11, fontWeight: 'bold' },
  emptyText: { color: '#444', fontSize: 11, textAlign: 'center', marginTop: 20 }
});