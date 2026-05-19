import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Animated,
} from 'react-native';
import { useErrorStore } from './src/store/useErrorStore';
import { useBshWebSocket } from './src/hooks/useBshWebSocket';

import Home from './src/components/home';
import Boshqaruv from './src/components/Boshqaruv';
import Shkaflar from './src/components/Shkaflar';
import Kotarish from './src/components/Shkaflar/Kotarish/Kotarish';
import Kovush from './src/components/Shkaflar/Kovush/Kovush';
import Bosm from './src/components/Shkaflar/Bosm/Bosm';
import Burish from './src/components/Shkaflar/Burish/Burish';
import Yurish from './src/components/Shkaflar/Yurish/Yurish';
import Kreslo from './src/components/Shkaflar/Kreslo/Kreslo';
import Yordamchi from './src/components/Shkaflar/Yordamchi/Yordamchi';

const Stack = createNativeStackNavigator();

const Screens = () => (
  <Stack.Navigator
    initialRouteName="Home"
    screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
  >
    <Stack.Screen name="Home" component={Home} />
    <Stack.Screen name="Boshqaruv" component={Boshqaruv} />
    <Stack.Screen name="Shkaflar" component={Shkaflar} />
    <Stack.Screen name="Kotarish" component={Kotarish} />
    <Stack.Screen name="Kovush" component={Kovush} />
    <Stack.Screen name="Bosm" component={Bosm} />
    <Stack.Screen name="Burish" component={Burish} />
    <Stack.Screen name="Yurish" component={Yurish} />
    <Stack.Screen name="Kreslo" component={Kreslo} />
    <Stack.Screen name="Yordamchi" component={Yordamchi} />
  </Stack.Navigator>
);

export default function App() {
  const { errors, clearErrors } = useErrorStore();
  useBshWebSocket();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Har 1.5s da keyingi erroga o'tish (faqat collapsed va 1dan ko'p error bo'lsa)
  useEffect(() => {
    if (errors.length === 0) {
      setCurrentIndex(0);
      setExpanded(false);
      return;
    }
    if (expanded || errors.length <= 1) return;

    const interval = setInterval(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }).start(() => {
        setCurrentIndex((prev) => (prev + 1) % errors.length);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }).start();
      });
    }, 3500);

    return () => clearInterval(interval);
  }, [errors.length, expanded]);

  // Index out of range bo'lib qolmasin
  useEffect(() => {
    if (errors.length > 0 && currentIndex >= errors.length) {
      setCurrentIndex(0);
    }
  }, [errors.length]);

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer>
        <Screens />
      </NavigationContainer>

      {errors.length > 0 && (
        <SafeAreaView style={styles.absoluteContainer} pointerEvents="box-none">
          <View style={styles.alertContainer}>

            {/* CHAP: matn qismi */}
            <View style={styles.textBox}>
              <View style={styles.titleRow}>
                <Text style={styles.errorTitle}>⚠ TIZIM OGOHLANTIRISHI</Text>
                {errors.length > 1 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{errors.length}</Text>
                  </View>
                )}
              </View>

              {/* Collapsed: bitta error fade bilan almashadi */}
              {!expanded && (
                <Animated.Text style={[styles.errorText, { opacity: fadeAnim }]}>
                  {errors[currentIndex] ?? ''}
                </Animated.Text>
              )}

              {/* Expanded: barchasi ro'yxat */}
              {expanded && (
                <ScrollView style={styles.expandedList} nestedScrollEnabled>
                  {errors.map((err, i) => (
                    <Text key={i} style={styles.expandedItem}>
                      {i + 1}. {err}
                    </Text>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* O'NG: tugmalar */}
            <View style={styles.btnGroup}>
              {/* ▼ / ▲ — expand/collapse */}
              <TouchableOpacity
                onPress={() => setExpanded((prev) => !prev)}
                style={styles.expandBtn}
              >
                <Text style={styles.expandIcon}>{expanded ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {/* ✕ — hammasini yopish */}
              <TouchableOpacity onPress={clearErrors} style={styles.closeCircle}>
                <Text style={styles.xIcon}>✕</Text>
              </TouchableOpacity>
            </View>

          </View>
        </SafeAreaView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  absoluteContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: 'box-none',
    zIndex: 999,
  },
  alertContainer: {
    marginHorizontal: 15,
    marginTop: 40,
    backgroundColor: 'rgba(20, 0, 0, 0.93)',
    borderRadius: 10,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.7)',
    elevation: 10,
    shadowColor: '#FF3B30',
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  textBox: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  errorTitle: {
    color: '#FF3B30',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  badge: {
    marginLeft: 8,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  expandedList: {
    maxHeight: 200,
    marginTop: 4,
  },
  expandedItem: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '400',
    marginBottom: 6,
    lineHeight: 17,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,59,48,0.25)',
    paddingBottom: 5,
  },
  btnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
    gap: 8,
  },
  expandBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 59, 48, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.5)',
  },
  expandIcon: {
    color: '#FF3B30',
    fontSize: 13,
    fontWeight: 'bold',
  },
  closeCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  xIcon: {
    color: '#FF3B30',
    fontSize: 15,
    fontWeight: 'bold',
  },
});