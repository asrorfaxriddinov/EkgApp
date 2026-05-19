import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { useErrorStore } from '../store/useErrorStore';

const ErrorModal = () => {
  const { errorMessage, hideError } = useErrorStore();

  return (
    <Modal
      transparent
      visible={!!errorMessage}
      animationType="fade"
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity onPress={hideError} style={styles.closeBtn}>
            <Text style={{color: '#fff', fontWeight: 'bold'}}>OK</Text>
          </TouchableOpacity>
        </View> 
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)', // Shaffof xira fon
    justifyContent: 'flex-start', // Yuqori qismda chiqishi uchun
    alignItems: 'center',
    paddingTop: 50,
  },
  modalContainer: {
    width: '90%',
    backgroundColor: 'rgba(40, 0, 0, 0.8)', // To'q qizg'ish shaffof fon
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ff4d4d',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: {
    color: '#ff4d4d',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  closeBtn: {
    marginLeft: 10,
    padding: 5,
  }
});

export default ErrorModal;