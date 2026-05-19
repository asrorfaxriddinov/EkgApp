import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator, Image, Dimensions } from 'react-native';
import { createAutoWS, parseQKMData, QKM_WS_URL } from '../../api';

const { width } = Dimensions.get('window');
// 8 ta ustun uchun kenglikni markazlashgan holda hisoblash
const COLUMN_WIDTH = (width - 30) / 8; 

const avtomatImg = require('../../../../assets/avtomat.png');
const puskatelImg = require('../../../../assets/puskatel.png');

const Yurish = () => {
  const [qkmList, setQkmList] = useState<any[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cleanup = createAutoWS(
      QKM_WS_URL, 
      (raw) => {
        const allData = parseQKMData(raw);
        
        // YBSH - Yurish shkafi filtr
        const filtered = allData.filter((item: any) => item.name.startsWith('YBSH'));

        // Saralash
        const sorted = filtered.sort((a, b) => a.name.localeCompare(b.name));

        setQkmList(sorted);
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

  const renderCard = (item: any, index: number) => {
    const isOff = item.value === false;
    const isAvtomat = item.name.includes('_Q_');

    // Rang mantiqi
    let cardStyle: any[] = [styles.card];
    let dotColor = '#00ff0d'; // Standart yashil

    if (isAvtomat) {
      if (isOff) {
        cardStyle.push(styles.errorCard); // Avtomat o'chiq bo'lsa QIZIL
        dotColor = '#FF5252';
      } else {
        cardStyle.push(styles.activeCard); // Avtomat yoniq bo'lsa YASHIL
      }
    } else {
      // Puskatel mantiqi
      if (!isOff) {
        cardStyle.push(styles.activeCard); // Puskatel yoniq bo'lsa YASHIL
      } else {
        // Puskatel o'chiq bo'lsa oddiy fon (qizil emas)
        dotColor = '#555'; 
      }
    }

    return (
      <View key={item.id || index} style={cardStyle}>
        <View style={styles.cardHeader}>
          <Text style={styles.noText}>{index + 1}.</Text>
          <Text style={styles.nameText}>{formatName(item.name)}</Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.infoArea}>
            <Text style={[styles.typeText, isAvtomat ? styles.blueText : styles.purpleText]}>
              {isAvtomat ? 'AVT' : 'PUSK'}
            </Text>
            <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
          </View>
          
          <Image 
            source={isAvtomat ? avtomatImg : puskatelImg} 
            style={styles.deviceImage} 
            resizeMode="contain"
          />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.innerWrapper}>
        <View style={styles.headerContainer}>
          <View>
            <Text style={styles.title}>Yurish Shkafi (YBSH)</Text>
            <Text style={styles.subtitle}>Ekskavator tizimi • 3-Ustunli Monitoring</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: isConnected ? '#2E7D32' : '#C62828' }]}>
            <Text style={styles.statusTextHeader}>{isConnected ? "ONLINE" : "OFFLINE"}</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 50 }} />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.gridContainer}>
            <View style={styles.flexWrapper}>
              {qkmList.map((item, index) => renderCard(item, index))}
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  innerWrapper: { flex: 1, paddingTop: 10 },
  
  headerContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 15,
    paddingHorizontal: 15
  },
  title: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  subtitle: { color: '#888', fontSize: 11 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusTextHeader: { color: 'white', fontSize: 10, fontWeight: 'bold' },

  gridContainer: { paddingBottom: 50 },
  
  flexWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center', // Markazlash
    width: '100%',
  },

  card: {
    width: COLUMN_WIDTH,
    backgroundColor: '#111', // O'chiq holat uchun to'q rang
    borderRadius: 8,
    margin: 5,
    padding: 8,
    borderWidth: 1,
    borderColor: '#333',
    minHeight: 100,
  },
  activeCard: {
    backgroundColor: 'rgba(0, 255, 13, 0.12)', // Yoniq bo'lsa yashil fon
    borderColor: '#00ff0d',
  },
  errorCard: { 
    borderColor: '#FF5252', 
    backgroundColor: 'rgba(255, 82, 82, 0.15)' // Faqat Avtomat o'chsa qizil
  },

  cardHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
    paddingBottom: 4
  },
  noText: { color: '#888', fontSize: 10, fontWeight: 'bold' },
  nameText: { color: '#FFF', fontSize: 11, fontWeight: 'bold' },

  cardBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoArea: { flex: 1 },
  statusDot: { width: 7, height: 7, borderRadius: 3.5, marginTop: 5 },
  deviceImage: { width: 35, height: 35 },
  
  typeText: { fontSize: 8, fontWeight: 'bold' },
  blueText: { color: '#2196F3' },
  purpleText: { color: '#9C27B0' },
});

export default Yurish;