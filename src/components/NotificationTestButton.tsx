import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NotificationService from '../services/NotificationService';

const NotificationTestButton: React.FC = () => {
  const testAirdropNotification = async () => {
    await NotificationService.sendAirdropDispensedNotification(1500, 3);
  };

  const testConnectedNotification = async () => {
    await NotificationService.sendConnectedNotification();
  };

  const testActiveNotification = async () => {
    await NotificationService.sendActiveNotification();
  };

  const testPriceNotification = async () => {
    await NotificationService.sendCoinPriceNotification("CO", 125);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Test Notifications</Text>
      
      <TouchableOpacity style={styles.button} onPress={testAirdropNotification}>
        <Ionicons name="gift" size={20} color="#FFFFFF" />
        <Text style={styles.buttonText}>Test Airdrop (1,500 ADA)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={testConnectedNotification}>
        <Ionicons name="checkmark" size={20} color="#FFFFFF" />
        <Text style={styles.buttonText}>Test Connected (+10 CO)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={testActiveNotification}>
        <Ionicons name="flash" size={20} color="#FFFFFF" />
        <Text style={styles.buttonText}>Test Active (+10 CO Rewards)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={testPriceNotification}>
        <Ionicons name="trending-up" size={20} color="#FFFFFF" />
        <Text style={styles.buttonText}>Test Price Alert (CO +125%)</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    margin: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default NotificationTestButton;
