import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Animated, Dimensions } from "react-native";
import { createAutoWS, parseQKMData, QKM_WS_URL } from './api'; 

const { width } = Dimensions.get('window');

export default function Shkaflar({ navigation }: any) {
  const [allData, setAllData] = useState<any[]>([]);
  const blinkAnim = useRef(new Animated.Value(0.3)).current;

  // 1. Animatsiya (Undov belgisi uchun)
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(blinkAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(blinkAnim, { toValue: 0.3, duration: 600, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // 2. WebSocket orqali ma'lumotlarni olish
  useEffect(() => {
    const cleanup = createAutoWS(
      QKM_WS_URL,
      (raw) => {
        const data = parseQKMData(raw);
        setAllData(data);
      }
    );
    return () => cleanup();
  }, []);

  // 3. ASOSIY LOGIKA: Xatolikni aniqlash
  const hasError = (prefix: string) => {
    return allData.some(item => 
      item.name.startsWith(prefix) && // Shkaf prefixi (masalan: KKBSH)
      item.name.includes('_Q_') &&    // FAQAT AVTOMATLAR (_Q_)
      item.value === false            // VA HOLATI FALSE BO'LSA
      // _KM_ (Puskatellar) bu yerda avtomatik ravishda filtrdan o'tmaydi
    );
  };

  // 4. Shkaflar ro'yxati (Aniq prefixlar bilan)
  const shkaflar = [
    { id: 1, name: "Ko'tarish", screen: 'Kotarish', prefix: 'KYBSH', image: require('../../assets/shkaf1.png') },
    { id: 2, name: "Bosim", screen: 'Bosm', prefix: 'BOBSH', image: require('../../assets/shkaf1.png') },
    { id: 3, name: "Burish", screen: 'Burish', prefix: 'BYBSH', image: require('../../assets/shkaf2.png') },
    { id: 4, name: "Yurish", screen: 'Yurish', prefix: 'YBSH', image: require('../../assets/shkaf2.png') },
    { id: 5, name: "Kovush va baraban", screen: 'Kovush', prefix: 'KKBSH', image: require('../../assets/shkaf2.png') },
    { id: 6, name: "Yuqori kabina va Kreslo", screen: 'Kreslo', prefix: 'KSH', image: require('../../assets/shkaf2.png') },
    { id: 7, name: " Yordamchi qurulmalar", screen: 'Yordamchi', prefix: 'KBSH', image: require('../../assets/shkaf2.png') },
  ];

  const firstRow = shkaflar.slice(0, 3);
  const secondRow = shkaflar.slice(3, 7);

  const renderShkaf = (shkaf: any, cardWidth: any) => {
    const errorActive = hasError(shkaf.prefix);

    return (
      <TouchableOpacity 
        key={shkaf.id} 
        style={[styles.shkafCard, { width: cardWidth }, errorActive && styles.errorBorder]}
        onPress={() => navigation.navigate(shkaf.screen)}
        activeOpacity={0.8}
      >
        <View style={[styles.titleBar, errorActive && styles.titleBarError]}>
          <Text style={styles.shkafTitle} numberOfLines={2}>{shkaf.name}</Text>
        </View>

        <View style={styles.imageWrapper}>
          <Image source={shkaf.image} style={styles.shkafImage} resizeMode="contain" />
          
          {errorActive && (
            <Animated.View style={[styles.warningBadge, { opacity: blinkAnim }]}>
              <Text style={styles.warningText}>!</Text>
            </Animated.View>
          )}
        </View>
        
        <View style={[styles.bottomStatus, { backgroundColor: errorActive ? '#FF3B3B' : '#4CAF50' }]} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>EKG-10</Text>
          <Text style={styles.headerSubtitle}>BOSHQARUV SHKAFLARI MONITORINGI</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.row}>
          {firstRow.map(item => renderShkaf(item, '32%'))}
        </View>

        <View style={styles.row}>
          {secondRow.map(item => renderShkaf(item, '23.8%'))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B1220" },
  header: { 
    backgroundColor: "#1F2937", 
    padding: 20, 
    alignItems: 'center', 
    borderBottomWidth: 2, 
    borderBottomColor: "#374151" 
  },
  headerTitle: { fontSize: 28, fontWeight: "bold", color: "#F5F5F0", letterSpacing: 2 },
  headerSubtitle: { fontSize: 12, color: "#9CA3AF", marginTop: 5, fontWeight: '600' },
  scrollContent: { padding: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  shkafCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#374151',
    elevation: 8,
  },
  errorBorder: { borderColor: '#EF4444' },
  titleBar: { 
    backgroundColor: '#374151', 
    padding: 10, 
    minHeight: 60, 
    justifyContent: 'center',
    alignItems: 'center'
  },
  titleBarError: { backgroundColor: '#7F1D1D' },
  shkafTitle: { color: '#F5F5F0', fontSize: 11, fontWeight: 'bold', textAlign: 'center' },
  imageWrapper: { 
    height: 180, 
    backgroundColor: '#000', 
    justifyContent: 'center', 
    alignItems: 'center',
    position: 'relative' 
  },
  shkafImage: { width: '85%', height: '80%' },
  warningBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#EF4444',
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  warningText: { color: '#FFF', fontSize: 28, fontWeight: 'bold' },
  bottomStatus: { height: 5, width: '100%' },
});