import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  ActivityIndicator, Image, Dimensions, TouchableOpacity
} from 'react-native';
import {
  createAutoWS,
  parseQKMData,
  parseDiDoData,
  filterByPrefix,
  filterDO,
  filterDI,
  QKM_WS_URL,
  DIDO_WS_URL,
  AI_WS_URL,
  DiDoItem,
} from '../src/components/api';

const { width } = Dimensions.get('window');
const HALF         = width / 2;
const COLUMN_WIDTH = (HALF * 0.9) / 3.1;
const MODULE_WIDTH = HALF - 16;

const avtomatImg  = require('../../../assets/avtomat.png');
const puskatelImg = require('../../../assets/puskatel.png');

const MODULE_TYPES = ['DI', 'DO', 'AI', 'AO'];

const cleanName = (raw: string): string =>
  raw
    .replace(/^[A-Z0-9]+_/, '')
    .replace(/_out_(DO|DI|AI|AO)$/i, '')
    .replace(/_(DO|DI|AI|AO)$/i, '')
    .replace(/_/g, ' ')
    .trim();

const LED = ({ active }: { active: boolean }) => (
  <View style={[s.led, active ? s.ledGreen : s.ledGray]} />
);

const DoModule = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  // Har bir modul turi uchun alohida ma'lumot saqlash
  const [data, setData] = useState<{ [key: string]: DiDoItem[] }>({
    DI: [],
    DO: [],
    AI: [],
    AO: [],
  });

  // 1. DI va DO ma'lumotlari uchun WebSocket
  useEffect(() => {
    const cleanup = createAutoWS(
      DIDO_WS_URL,
      (raw) => {
        const parsed = parseDiDoData(raw);
        const bobshAll = filterByPrefix(parsed, 'BOBSH');
        setData(prev => ({
          ...prev,
          DI: filterDI(bobshAll),
          DO: filterDO(bobshAll),
        }));
      },
      () => {}
    );
    return () => cleanup();
  }, []);

  // 2. AI ma'lumotlari uchun WebSocket
  useEffect(() => {
    const cleanup = createAutoWS(
      AI_WS_URL,
      (raw) => {
        const parsed = parseDiDoData(raw);
        const bobshAI = filterByPrefix(parsed, 'BOBSH');
        setData(prev => ({
          ...prev,
          AI: bobshAI, // AI uchun alohida filtr bo'lmasa, hammasini olamiz
        }));
      },
      () => {}
    );
    return () => cleanup();
  }, []);

  const scrollToModule = (index: number) => {
    if (index < 0 || index >= MODULE_TYPES.length) return;
    scrollRef.current?.scrollTo({ x: index * MODULE_WIDTH, animated: true });
    setActiveIndex(index);
  };

  const handleScrollEnd = (event: any) => {
    const x = event.nativeEvent.contentOffset.x;
    setActiveIndex(Math.round(x / MODULE_WIDTH));
  };

  const renderPairedRows = (list: DiDoItem[], isAnalog: boolean) => {
    const rows = [];
    for (let i = 0; i < list.length; i += 2) {
      const left  = list[i];
      const right = list[i + 1];
      rows.push(
        <View key={left.id || i} style={s.doRow}>
          {/* Chap ustun */}
          <View style={s.doLeft}>
            <Text style={s.doLabelL} numberOfLines={1}>{cleanName(left.name)}</Text>
            {isAnalog ? (
              <Text style={s.analogValue}>{left.value ?? 0}</Text>
            ) : (
              <LED active={!!left.value} />
            )}
            <Text style={s.doNum}>{i + 1}</Text>
          </View>

          {/* O'ng ustun */}
          {right ? (
            <View style={s.doRight}>
              <Text style={s.doNum}>{i + 2}</Text>
              {isAnalog ? (
                <Text style={s.analogValue}>{right.value ?? 0}</Text>
              ) : (
                <LED active={!!right.value} />
              )}
              <Text style={s.doLabelR} numberOfLines={1}>{cleanName(right.name)}</Text>
            </View>
          ) : (
            <View style={s.doRight} />
          )}
        </View>
      );
    }
    return rows;
  };

  const renderPage = (type: string) => {
    const list = data[type] || [];
    const isAnalog = type === 'AI' || type === 'AO';

    return (
      <View key={type} style={{ width: MODULE_WIDTH }}>
        <View style={s.doTitleRow}>
          <Text style={s.doTitle}>{type}{'\n'}MODULE</Text>
          {list.length > 0 && (
            <Text style={s.doCount}>{list.length} ta signal</Text>
          )}
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          {list.length === 0 ? (
            <Text style={s.emptyText}>
              {isAnalog ? `${type} ma'lumotlari yo'q` : 'Yuklanmoqda…'}
            </Text>
          ) : (
            renderPairedRows(list, isAnalog)
          )}
        </ScrollView>
      </View>
    );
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
              <View style={[s.dot, activeIndex === i && s.dotActive]}>
                {activeIndex === i && <Text style={s.dotLabel}>{label}</Text>}
              </View>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity onPress={() => scrollToModule(activeIndex + 1)} style={s.navBtn}>
          <Text style={s.navBtnText}>{'>'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled={false}
        snapToInterval={MODULE_WIDTH}
        snapToAlignment="center"
        decelerationRate="fast"
        disableIntervalMomentum={true}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}>
        {MODULE_TYPES.map(renderPage)}
      </ScrollView>
    </View>
  );
};

// BosmPanel o'zgarishsiz qoladi... (oldingi kodingizdagi kabi)
const BosmPanel = () => {
  const [qkmList, setQkmList]         = useState<any[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    const cleanup = createAutoWS(
      QKM_WS_URL,
      (raw) => {
        const allData = parseQKMData(raw);
        setQkmList(allData.filter((item: any) => item.name.startsWith('BOBSH')));
        setLoading(false);
      },
      (status) => setIsConnected(status)
    );
    return () => cleanup();
  }, []);

  const formatName = (name: string) => {
    const parts = name.split('_');
    return parts.length >= 3 ? `${parts[1]}-${parts[2]}` : name;
  };

  return (
    <View style={s.bosmPanel}>
      <View style={s.bosmHeader}>
        <View>
          <Text style={s.bosmTitle}>Bosim Shkafi</Text>
          <Text style={s.bosmSubtitle}>BOBSH monitoringi</Text>
        </View>
        <View style={[s.badge, { backgroundColor: isConnected ? '#2E7D32' : '#C62828' }]}>
          <Text style={s.badgeText}>{isConnected ? 'ONLINE' : 'OFFLINE'}</Text>
        </View>
      </View>
      {loading ? (
        <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 30 }} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
          <View style={s.cardGrid}>
            {qkmList.map((item, index) => {
              const isOff     = item.value === false;
              const isAvtomat = item.name.includes('_Q_');
              return (
                <View key={item.id || index} style={[s.card, isOff && s.errorCard]}>
                  <View style={s.cardHeader}>
                    <Text style={s.noText}>{index + 1}.</Text>
                    <Text style={s.nameText} numberOfLines={1}>{formatName(item.name)}</Text>
                  </View>
                  <View style={s.cardBody}>
                    <View style={s.infoArea}>
                      <Text style={[s.typeText, isAvtomat ? s.blueText : s.purpleText]}>
                        {isAvtomat ? 'AVT' : 'PUSK'}
                      </Text>
                      <View style={[s.statusDot, { backgroundColor: isOff ? '#FF5252' : '#66BB6A' }]} />
                    </View>
                    <Image source={isAvtomat ? avtomatImg : puskatelImg} style={s.deviceImage} resizeMode="contain" />
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const CombinedScreen = () => (
  <SafeAreaView style={s.root}>
    <View style={s.splitContainer}>
      <BosmPanel />
      <View style={s.separator} />
      <DoModule />
    </View>
  </SafeAreaView>
);

export default CombinedScreen;

const s = StyleSheet.create({
  root:           { flex: 1, backgroundColor: '#000' },
  splitContainer: { flex: 1, flexDirection: 'row' },
  separator:      { width: 1, backgroundColor: '#333' },

  bosmPanel:    { width: HALF, flex: 1, paddingHorizontal: 6, paddingTop: 12 },
  bosmHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  bosmTitle:    { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
  bosmSubtitle: { color: '#f1e6e6', fontSize: 10 },
  badge:        { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText:    { color: '#FFF', fontSize: 9, fontWeight: 'bold' },
  cardGrid:     { flexDirection: 'row', flexWrap: 'wrap' },
  card:         { width: COLUMN_WIDTH, backgroundColor: '#0A0A0A', borderRadius: 8, margin: 2, padding: 7, borderWidth: 1, borderColor: '#00b509', minHeight: 90 },
  errorCard:    { borderColor: '#FF5252', backgroundColor: 'rgba(255,82,82,0.08)' },
  cardHeader:   { flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#1A1A1A', paddingBottom: 4, marginBottom: 6 },
  noText:       { color: '#e3e3e3', fontSize: 15, fontWeight: 'bold' },
  nameText:     { color: '#FFF', fontSize: 18, fontWeight: 'bold', flex: 1, textAlign: 'right' },
  cardBody:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  infoArea:     { flex: 1 },
  statusDot:    { width: 7, height: 7, borderRadius: 4, marginTop: 4 },
  deviceImage:  { width: 50, height: 50 },
  typeText:     { fontSize: 14, fontWeight: 'bold' },
  blueText:     { color: '#2196F3' },
  purpleText:   { color: '#9C27B0' },

  doPanel:          { width: HALF, flex: 1, backgroundColor: '#0d0d1a', borderWidth: 1, borderColor: '#333', padding: 8 },
  navContainer:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  navBtn:           { padding: 5, backgroundColor: '#1a1a2e', borderRadius: 4, minWidth: 40, alignItems: 'center' },
  navBtnText:       { color: '#00ff00', fontSize: 22, fontWeight: 'bold' },
  indicatorWrapper: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot:              { width: 6, height: 6, borderRadius: 3, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' },
  dotActive:        { backgroundColor: '#00ff00', width: 40, height: 18, borderRadius: 9 },
  dotLabel:         { color: '#000', fontSize: 10, fontWeight: 'bold' },
  doTitleRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingHorizontal: 2 },
  doTitle:          { color: '#FFF', fontSize: 16, fontWeight: 'bold', letterSpacing: 2 },
  doCount:          { color: '#00ff00', fontSize: 11 },
  emptyText:        { color: '#555', fontSize: 12, textAlign: 'center', marginTop: 30 },
  doRow:            { flexDirection: 'row', alignItems: 'center', marginVertical: 3 },
  doLeft:           { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  doRight:          { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 4 },
  doLabelL:         { color: '#ccc', fontSize: 11, textAlign: 'right', flex: 1 },
  doLabelR:         { color: '#ccc', fontSize: 11, textAlign: 'left', flex: 1 },
  doNum:            { color: '#FFF', fontSize: 13, fontWeight: 'bold', width: 22, textAlign: 'center' },
  led:              { width: 14, height: 14, borderRadius: 7, borderWidth: 1 },
  ledGreen:         { backgroundColor: '#00cc00', borderColor: '#005500' },
  ledGray:          { backgroundColor: '#444', borderColor: '#333' },
  analogValue:      { color: '#00ff00', fontSize: 12, fontWeight: 'bold', minWidth: 30, textAlign: 'center' },
});