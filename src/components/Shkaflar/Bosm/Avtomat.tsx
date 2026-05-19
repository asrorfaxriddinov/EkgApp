import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Image, Dimensions } from 'react-native';
import { createAutoWS, parseQKMData, QKM_WS_URL } from '../../api';

const { width } = Dimensions.get('window');
const HALF = width / 2;
// Ekranning yarmi ichida 3 ta ustun bo'lishi uchun kenglikni hisoblash
const COLUMN_WIDTH = (HALF - 40) / 3; 

const avtomatImg = require('../../../../assets/avtomat.png');
const puskatelImg = require('../../../../assets/puskatel.png');

const Avtomat = () => {
  const [qkmList, setQkmList] = useState<any[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cleanup = createAutoWS(QKM_WS_URL, (raw) => {
      const allData = parseQKMData(raw);
      const filtered = allData.filter((item: any) => item.name.startsWith('BOBSH'));
      // Alifbo bo'yicha saralash
      const sorted = filtered.sort((a, b) => a.name.localeCompare(b.name));
      setQkmList(sorted);
      setLoading(false);
    }, (status) => setIsConnected(status));
    return () => cleanup();
  }, []);

  const formatName = (name: string) => {
    const parts = name.split('_');
    return parts.length >= 3 ? `${parts[1]}-${parts[2]}` : name;
  };

  const renderCard = (item: any, index: number) => {
    const isOff = item.value === false;
    const isAvtomat = item.name.includes('_Q_');

    // Stil va rang mantiqi
    let cardStyle: any[] = [s.card];
    let dotColor = '#00ff0d'; 

    if (isAvtomat) {
      if (isOff) {
        cardStyle.push(s.errorCard); // Avtomat o'chiq bo'lsa QIZIL
        dotColor = '#FF5252';
      } else {
        cardStyle.push(s.activeCard); // Avtomat yoniq bo'lsa YASHIL
      }
    } else {
      // Puskatel mantiqi
      if (!isOff) {
        cardStyle.push(s.activeCard); // Puskatel yoniq bo'lsa YASHIL
      } else {
        // Puskatel o'chiq bo'lsa oddiy fon va kulrang nuqta
        dotColor = '#555'; 
      }
    }

    return (
      <View key={item.id || index} style={cardStyle}>
        <View style={s.cardHeader}>
          <Text style={s.noText}>{index + 1}.</Text>
          <Text style={s.nameText} numberOfLines={1}>{formatName(item.name)}</Text>
        </View>
        <View style={s.cardBody}>
          <View style={s.infoArea}>
            <Text style={[s.typeText, isAvtomat ? s.blueText : s.purpleText]}>
              {isAvtomat ? 'AVT' : 'PUSK'}
            </Text>
            <View style={[s.statusDot, { backgroundColor: dotColor }]} />
          </View>
          <Image source={isAvtomat ? avtomatImg : puskatelImg} style={s.deviceImage} resizeMode="contain" />
        </View>
      </View>
    );
  };

  return (
    <View style={s.bosmPanel}>
      <View style={s.bosmHeader}>
        <View>
          <Text style={s.bosmTitle}>Bosim Shkafi</Text>
          <Text style={s.bosmSubtitle}>BOBSH Monitoringi</Text>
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
            {qkmList.map((item, index) => renderCard(item, index))}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

export default Avtomat;

const s = StyleSheet.create({
  bosmPanel: { width: HALF, flex: 1, paddingHorizontal: 4, paddingTop: 12 },
  bosmHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 10,
    paddingHorizontal: 5
  },
  bosmTitle: { color: '#FFF', fontSize: 13, fontWeight: 'bold' },
  bosmSubtitle: { color: '#aaa', fontSize: 9 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { color: '#FFF', fontSize: 8, fontWeight: 'bold' },

  cardGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap',
    justifyContent: 'center' // Kardlarni panel o'rtasiga joylash
  },
  card: { 
    width: COLUMN_WIDTH, 
    backgroundColor: '#111', 
    borderRadius: 6, 
    margin: 3, 
    padding: 6, 
    borderWidth: 1, 
    borderColor: '#333', 
    minHeight: 85 
  },
  activeCard: {
    backgroundColor: 'rgba(0, 255, 13, 0.1)',
    borderColor: '#00ff0d',
  },
  errorCard: { 
    borderColor: '#FF5252', 
    backgroundColor: 'rgba(255,82,82,0.12)' 
  },

  cardHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    borderBottomWidth: 0.5, 
    borderBottomColor: '#333', 
    paddingBottom: 3, 
    marginBottom: 5 
  },
  noText: { color: '#888', fontSize: 10, fontWeight: 'bold' },
  nameText: { color: '#FFF', fontSize: 10, fontWeight: 'bold', flex: 1, textAlign: 'right' },

  cardBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoArea: { flex: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
  deviceImage: { width: 30, height: 30 },
  
  typeText: { fontSize: 8, fontWeight: 'bold' },
  blueText: { color: '#2196F3' },
  purpleText: { color: '#9C27B0' },
});