import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator, Image, Dimensions } from 'react-native';
import { createAutoWS, parseQKMData, QKM_WS_URL } from '../../api';

const { width } = Dimensions.get('window');
// 4 ta ustun uchun har bir kartaning kengligini hisoblash
const COLUMN_WIDTH = (width * 0.5) / 3.1; 

const avtomatImg = require('../../../../assets/avtomat.png');
const puskatelImg = require('../../../../assets/puskatel.png');

const Kovush = () => {
  const [qkmList, setQkmList] = useState<any[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

 useEffect(() => {
    const cleanup = createAutoWS(
      QKM_WS_URL, 
      (raw) => {
        const allData = parseQKMData(raw);
        
        // 1. KKBSH - Kovush va kabel barabani uchun filtr
        const filtered = allData.filter((item: any) => item.name.startsWith('KKBSH'));

        // 2. Saralash (Nomiga qarab tartiblash)
        // WebSocket ma'lumotlari yangilanganda kardlar ekranda sakrab o'zgarmaydi
        const sorted = filtered.sort((a, b) => {
          if (a.name < b.name) return -1;
          if (a.name > b.name) return 1;
          return 0;
        });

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

    return (
      <View key={item.id || index} style={[styles.card, isOff && styles.errorCard]}>
        {/* Yuqori qism: № va Nomi */}
        <View style={styles.cardHeader}>
          <Text style={styles.noText}>{index + 1}.</Text>
          <Text style={styles.nameText}>{formatName(item.name)}</Text>
        </View>

        {/* Pastki qism: Ma'lumot va Rasm */}
        <View style={styles.cardBody}>
          <View style={styles.infoArea}>
            <Text style={[styles.typeText, isAvtomat ? styles.blueText : styles.purpleText]}>
              {isAvtomat ? 'AVT' : 'PUSK'}
            </Text>
            {/* Holat indikatori (nuqta ko'rinishida) */}
            <View style={[styles.statusDot, { backgroundColor: isOff ? '#FF5252' : '#00ff0d' }]} />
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
        
        {/* Sarlavha */}
        <View style={styles.headerContainer}>
          <View>
            <Text style={styles.title}>Kovush va Baraban (KKBSH)</Text>
            <Text style={styles.subtitle}>Ekskavator tizimi • 4-Ustunli Monitoring</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: isConnected ? '#2E7D32' : '#C62828' }]}>
            <Text style={styles.statusTextHeader}>{isConnected ? "ONLINE" : "OFFLINE"}</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 50 }} />
        ) : (
          <ScrollView 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.gridContainer}
          >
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
  innerWrapper: { 
    flex: 1, 
    paddingHorizontal: width * 0.03, 
    paddingTop: 15 
  },
  
  headerContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20,
    paddingHorizontal: 10
  },
  title: { color: '#FFF', fontSize: 22, fontWeight: 'bold' },
  subtitle: { color: '#555', fontSize: 12 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusTextHeader: { color: 'white', fontSize: 10, fontWeight: 'bold' },

  gridContainer: { paddingBottom: 100 },
  
  flexWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },

  card: {
    width: COLUMN_WIDTH,
    backgroundColor: '#2bff00',
    borderRadius: 10,
    margin: width * 0.008, 
    padding: 10,
    borderWidth: 1,
    borderColor: '#1A1A1A',
    minHeight: 110,
  },
  errorCard: { 
    borderColor: '#FF5252', 
    backgroundColor: 'rgba(255, 82, 82, 0.08)' 
  },

  cardHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between',
    alignItems: 'center', 
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1A1A',
    paddingBottom: 5
  },
 noText: { color: '#ffffff', fontSize: 12, marginRight: 5, fontWeight: 'bold' },
  nameText: { color: '#FFF', fontSize: 13, fontWeight: 'bold' },

  cardBody: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-end' 
  },
  infoArea: { flex: 1, justifyContent: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  
  deviceImage: { width: 40, height: 40 },
  
  typeText: { fontSize: 9, fontWeight: 'bold', letterSpacing: 0.5 },
  blueText: { color: '#2196F3' },
  purpleText: { color: '#9C27B0' },
  
  emptyText: { color: '#444', textAlign: 'center', marginTop: 50 }
});

export default Kovush;