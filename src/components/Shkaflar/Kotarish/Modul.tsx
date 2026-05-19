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
const MODULE_WIDTH = (width / 2) - 16;

const MODULE_TYPES = ['DI', 'DO', 'AI'];

const cleanName = (raw: string): string =>
  raw
    .replace(/^[A-Z0-9]+_/, '')
    .replace(/_out_(DO|DI|AI|AO)$/i, '')
    .replace(/_(DO|DI|AI|AO)$/i, '')
    .replace(/_/g, ' ')
    .trim();

// Pin tartiblari
const DI_LEFT_PINS  = [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18];
const DI_RIGHT_PINS = [21, 22, 23, 24, 25, 26, 27, 28, 31, 32, 33, 34, 35, 36, 37, 38];
const DI_LEFT_ORDER  = [11, 19, 20, 26, 21,  0,  1,  2,  3,  4,  5,  6,  7,  8,  9, 10];
const DI_RIGHT_ORDER = [18, 12, 13, 14, 15, 16, 17, 24, 25, 22, 23, 27, 28, 29, 30, 31];

const DO_LEFT_PINS  = [1, 2, 3, 4, 5, 6, 7, 8, 12, 13, 14, 15, 16, 17, 18, 19];
const DO_RIGHT_PINS = [22, 23, 24, 25, 26, 27, 28, 29, 32, 33, 34, 35, 36, 37, 38, 39];
const DO_LEFT_ORDER  = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const DO_RIGHT_ORDER = [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31];

const LED = ({ active }: { active: boolean }) => (
  <View style={[s.led, active ? s.ledGreen : s.ledGray]} />
);

const Modul = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const [data, setData] = useState<{ [key: string]: DiDoItem[] }>({ DI: [], DO: [], AI: [] });

  useEffect(() => {
    const cleanup = createAutoWS(DIDO_WS_URL, (raw) => {
      const parsed = parseDiDoData(raw);
      const kbshAll = filterByPrefix(parsed, 'KBSH');
      setData(prev => ({ ...prev, DI: filterDI(kbshAll), DO: filterDO(kbshAll) }));
    }, () => {});
    return () => cleanup();
  }, []);

  useEffect(() => {
    const cleanup = createAutoWS(AI_WS_URL, (raw) => {
      const parsed = parseDiDoData(raw);
      const kbshAI = filterByPrefix(parsed, 'KBSH');
      setData(prev => ({ ...prev, AI: kbshAI }));
    }, () => {});
    return () => cleanup();
  }, []);

  const scrollToModule = (index: number) => {
    if (index < 0 || index >= MODULE_TYPES.length) return;
    scrollRef.current?.scrollTo({ x: index * MODULE_WIDTH, animated: true });
    setActiveIndex(index);
  };

  const renderSpecialRows = (list: DiDoItem[], type: 'DI' | 'DO') => {
    const leftPins = type === 'DI' ? DI_LEFT_PINS : DO_LEFT_PINS;
    const rightPins = type === 'DI' ? DI_RIGHT_PINS : DO_RIGHT_PINS;
    const leftOrder = type === 'DI' ? DI_LEFT_ORDER : DO_LEFT_ORDER;
    const rightOrder = type === 'DI' ? DI_RIGHT_ORDER : DO_RIGHT_ORDER;

    return leftPins.map((leftPin, rowIdx) => {
      const left = list[leftOrder[rowIdx]];
      const right = list[rightOrder[rowIdx]];

      return (
        <View key={`${type}-${rowIdx}`} style={s.doRow}>
          {/* Chap Uyacha: Pin -> Matn -> LED */}
          <View style={s.cellLeft}>
            <Text style={s.doNum}>{leftPin}</Text>
            <Text style={s.doLabel} numberOfLines={1}>{left ? cleanName(left.name) : '---'}</Text>
            <LED active={!!left?.value} />
          </View>
          {/* O'ng Uyacha: Pin -> Matn -> LED */}
          <View style={s.cellRight}>
            <Text style={s.doNum}>{rightPins[rowIdx]}</Text>
            <Text style={s.doLabel} numberOfLines={1}>{right ? cleanName(right.name) : '---'}</Text>
            <LED active={!!right?.value} />
          </View>
        </View>
      );
    });
  };

  const renderAIRows = (list: DiDoItem[]) => {
    const rows = [];
    for (let i = 0; i < list.length; i += 2) {
      const left = list[i];
      const right = list[i + 1];
      rows.push(
        <View key={left?.id || i} style={s.doRow}>
          <View style={s.cellLeft}>
            <Text style={s.doNum}>{i + 1}</Text>
            <Text style={s.doLabel} numberOfLines={1}>{left ? cleanName(left.name) : '---'}</Text>
            <Text style={s.analogValue}>{left?.value ?? 0}</Text>
          </View>
          <View style={s.cellRight}>
            <Text style={s.doNum}>{i + 2}</Text>
            <Text style={s.doLabel} numberOfLines={1}>{right ? cleanName(right.name) : '---'}</Text>
            <Text style={s.analogValue}>{right?.value ?? 0}</Text>
          </View>
        </View>
      );
    }
    return rows;
  };

  return (
    <View style={s.doPanel}>
      <View style={s.navContainer}>
        <TouchableOpacity onPress={() => scrollToModule(activeIndex - 1)} style={s.navBtn}>
          <Text style={s.navBtnText}>{'<'}</Text>
        </TouchableOpacity>
        <View style={s.indicatorWrapper}>
          {MODULE_TYPES.map((label, i) => (
            <TouchableOpacity key={i} onPress={() => scrollToModule(i)}>
              <View style={[s.tab, activeIndex === i && s.tabActive]}>
                <Text style={[s.tabLabel, activeIndex === i && s.tabLabelActive]}>{label}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity onPress={() => scrollToModule(activeIndex + 1)} style={s.navBtn}>
          <Text style={s.navBtnText}>{'>'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef} horizontal snapToInterval={MODULE_WIDTH} snapToAlignment="center"
        decelerationRate="fast" showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / MODULE_WIDTH))}
      >
        {MODULE_TYPES.map((type) => {
          const list = data[type] || [];
          return (
            <View key={type} style={{ width: MODULE_WIDTH }}>
              <View style={s.doTitleRow}>
                <Text style={s.doTitle}>{type} MODULE</Text>
                <View style={s.badge}>
                  <Text style={s.badgeText}>{list.length}</Text>
                </View>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                {list.length === 0 ? (
                  <Text style={s.emptyText}>Yuklanmoqda...</Text>
                ) : (type === 'DI' || type === 'DO') ? (
                  renderSpecialRows(list, type)
                ) : (
                  renderAIRows(list)
                )}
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
  doPanel: { flex: 1, backgroundColor: '#0d0d1a', paddingVertical: 10 },
  navContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15, paddingHorizontal: 15 },
  navBtn: { padding: 8, backgroundColor: '#1a1a2e', borderRadius: 6, minWidth: 40, alignItems: 'center', borderWidth: 1, borderColor: '#333' },
  navBtnText: { color: '#00ff00', fontSize: 20, fontWeight: 'bold' },
  
  // Tablar dizayni
  indicatorWrapper: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  tab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4, backgroundColor: '#1a1a2e', borderWidth: 1, borderColor: '#333' },
  tabActive: { backgroundColor: '#00ff00', borderColor: '#00ff00' },
  tabLabel: { color: '#666', fontSize: 12, fontWeight: 'bold' },
  tabLabelActive: { color: '#000' },
  
  doTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#1a1a2e', paddingBottom: 5 },
  doTitle: { color: '#FFF', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  badge: { backgroundColor: '#00ff0015', paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: '#00ff0033' },
  badgeText: { color: '#00ff00', fontSize: 12, fontWeight: 'bold' },
  
  doRow: { flexDirection: 'row', marginVertical: 3, height: 32, paddingHorizontal: 4 },
  
  // Katakchalar (Uyachalar)
  cellLeft: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#15152b',
    paddingHorizontal: 8,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    marginRight: 2,
    borderLeftWidth: 3,
    borderLeftColor: '#00ff0022',
    justifyContent: 'space-between' 
  },
  cellRight: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#15152b',
    paddingHorizontal: 8,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    marginLeft: 2,
    borderRightWidth: 3,
    borderRightColor: '#00ff0022',
    justifyContent: 'space-between'
  },

  // Pin raqami (Chapda)
  doNum: { color: '#444466', fontSize: 11, fontWeight: 'bold', width: 22 },
  
  // Matn (O'rtada)
  doLabel: { color: '#ccc', fontSize: 12, flex: 1, paddingHorizontal: 8, textAlign: 'left' },
  
  // LED (O'ngda)
  led: { width: 12, height: 12, borderRadius: 6, borderWidth: 1 },
  ledGreen: { 
    backgroundColor: '#00ff00', 
    borderColor: '#afff00',
    shadowColor: '#00ff00',
    shadowRadius: 4,
    elevation: 5 
  },
  ledGray: { backgroundColor: '#222', borderColor: '#444' },
  
  // Analog qiymat (O'ngda)
  analogValue: { color: '#00ff00', fontSize: 12, fontWeight: 'bold', minWidth: 35, textAlign: 'right', fontFamily: 'monospace' },
  emptyText: { color: '#444', fontSize: 14, textAlign: 'center', marginTop: 30 }
});