/**
 * Iagon Section Component
 * Dedicated section for Iagon on Developer page
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import IagonAuthService from '../../services/IagonAuthService';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface IagonSectionProps {
  onCOPress?: () => void;
}

const IagonSection: React.FC<IagonSectionProps> = ({ onCOPress }) => {
  const { theme } = useTheme();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    checkIagonConnection();
  }, []);

  const checkIagonConnection = async () => {
    try {
      const iagonKey = await AsyncStorage.getItem('ai_key_iagon');
      const iagonConnected = await AsyncStorage.getItem('oauth_iagon_connected');
      setIsConnected(!!(iagonKey || iagonConnected === 'true'));
    } catch (error) {
      console.error('Error checking Iagon connection:', error);
    }
  };

  const handleConnectIagon = async () => {
    Alert.alert(
      'Connect to Iagon',
      'Connect your Iagon account to access decentralized cloud services.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Connect',
          onPress: async () => {
            // Navigate to Iagon connection screen
            // This would typically open OAuth flow
            Alert.alert('Coming Soon', 'Iagon connection will be available soon');
          },
        },
      ]
    );
  };

  const handleOpenDashboard = () => {
    Linking.openURL('https://www.iagon.com').catch(() => {
      Alert.alert('Error', 'Could not open Iagon website');
    });
  };

  const handleOpenStorage = () => {
    Alert.alert('Iagon Storage', 'Decentralized storage features coming soon');
  };

  const handleOpenCompute = () => {
    Alert.alert('Iagon Compute', 'Cloud compute features coming soon');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: '#4A90E2' + '20' }]}>
          <Ionicons name="cloud" size={24} color="#4A90E2" />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Iagon</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Decentralized Cloud
          </Text>
        </View>
        {isConnected && (
          <View style={styles.connectedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={styles.connectedText}>Connected</Text>
          </View>
        )}
      </View>

      {!isConnected && (
        <TouchableOpacity
          style={[styles.connectButton, { backgroundColor: '#4A90E2' }]}
          onPress={handleConnectIagon}
        >
          <Ionicons name="link-outline" size={18} color="#fff" />
          <Text style={styles.connectButtonText}>Connect to Iagon</Text>
        </TouchableOpacity>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
          onPress={handleOpenDashboard}
        >
          <Ionicons name="grid-outline" size={20} color="#4A90E2" />
          <Text style={[styles.actionText, { color: theme.colors.text }]}>Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
          onPress={handleOpenStorage}
        >
          <Ionicons name="cloud-outline" size={20} color="#4A90E2" />
          <Text style={[styles.actionText, { color: theme.colors.text }]}>Storage</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
          onPress={handleOpenCompute}
        >
          <Ionicons name="server-outline" size={20} color="#4A90E2" />
          <Text style={[styles.actionText, { color: theme.colors.text }]}>Compute</Text>
        </TouchableOpacity>
      </View>

      {/* CO Section - Displayed under Iagon */}
      {onCOPress && (
        <View style={[styles.coSection, { backgroundColor: theme.colors.surface }]}>
          <TouchableOpacity onPress={onCOPress} style={styles.coButton}>
            <Ionicons name="logo-bitcoin" size={18} color="#F59E0B" />
            <Text style={[styles.coText, { color: theme.colors.text }]}>CO</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  connectedText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginBottom: 16,
  },
  connectButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  coSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  coButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  coText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default IagonSection;


