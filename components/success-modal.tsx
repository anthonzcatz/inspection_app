import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';

interface SuccessModalProps {
  visible: boolean;
  message: string;
  loading?: boolean;
}

export function SuccessModal({ visible, message, loading = false }: SuccessModalProps) {
  if (!visible) return null;
  
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => {}}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.successModal}>
          <View style={styles.successIconContainer}>
            <Ionicons name="checkmark-circle" size={40} color="#34C759" />
          </View>
          <Text style={styles.successTitle}>Logout Successful!</Text>
          <Text style={styles.successMessage}>{message}</Text>
          {loading && (
            <>
              <ActivityIndicator size="small" color="#007AFF" style={styles.modalLoader} />
              <Text style={styles.redirectText}>Redirecting to login...</Text>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    marginHorizontal: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  successIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
    textAlign: 'center',
  },
  successMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  modalLoader: {
    marginTop: 10,
    marginBottom: 10,
  },
  redirectText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
});
