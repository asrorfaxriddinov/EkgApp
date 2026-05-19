import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import Avtomat from './Avtomat';
import Modul from './Modul';

const Bosm = () => {
  return (
    <SafeAreaView style={s.root}>
      <View style={s.splitContainer}>
        {/* Chap tomon: Avtomat va Puskatellar */}
        <Avtomat />
        
        {/* O'rtadagi chiziq */}
        <View style={s.separator} />
        
        {/* O'ng tomon: DI/DO/AI/AO Modullari */}
        <Modul />
      </View>
    </SafeAreaView>
  );
};

export default Bosm;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  splitContainer: { flex: 1, flexDirection: 'row' },
  separator: { width: 1, backgroundColor: '#333' },
});