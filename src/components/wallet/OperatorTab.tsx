/**
 * Operator Tab Component
 * Shows IAGON SPO backup options with Cardano pricing
 * "Backup your wallet with Iagon for qp!"
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import SelfHostingService from '../../services/SelfHostingService';
import IagonMultiChainService from '../../services/IagonMultiChainService';

interface OperatorTabProps {
  walletAddress?: string;
}

const OperatorTab: React.FC<OperatorTabProps> = ({ walletAddress }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [spoConfig, setSpoConfig] = useState<any>(null);
  const [iagonPrice, setIagonPrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSPOConfig();
    loadIagonPrice();
  }, [user?.userId]);

  const loadSPOConfig = async () => {
    if (!user?.userId) return;
    try {
      const hostingService = SelfHostingService.getInstance();
      const config = await hostingService.getSPOConfig(user?.userId || '');
      setSpoConfig(config);
    } catch (error) {
      console.error('Error loading SPO config:', error);
    }
  };

  const loadIagonPrice = async () => {
    try {
      // Get IAG price from IAGON service
      const iagonService = IagonMultiChainService.getInstance();
      // This would fetch actual price - placeholder for now
      setIagonPrice(0.05); // Example price in USD
    } catch (error) {
      console.error('Error loading IAGON price:', error);
    }
  };

  const handleBackupWithIagon = async () => {
    if (!user?.userId || !walletAddress) {
      Alert.alert('Error', 'Wallet address required');
      return;
    }

    setLoading(true);
    try {
      const hostingService = SelfHostingService.getInstance();
      
      // Create default IAGON SPO config on Cardano
      const result = await hostingService.createSPOConfig({
        userId: user.userId,
        name: 'IAGON SPO Backup',
        chain: 'cardano',
        walletAddress: walletAddress,
        iagonNodes: 1, // 1+ solution + IAGON
        iagonBacked: true, // For QP validation
        enableCrossChainTrading: true,
      });

      if (result.success && result.spoConfig) {
        setSpoConfig(result.spoConfig);
        Alert.alert(
          'Success!',
          'Your wallet is now backed up with IAGON SPO on Cardano. You can now earn QP!',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to backup with IAGON');
      }
    } catch (error) {
      console.error('Error backing up with IAGON:', error);
      Alert.alert('Error', 'Failed to backup with IAGON');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="server" size={32} color={theme.colors.primary} />
        <Text style={[styles.title, { color: theme.colors.text }]}>Operator</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          IAGON SPO on Cardano
        </Text>
      </View>

      {/* IAGON Backup Section */}
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.backupHeader}>
          <Ionicons name="cloud" size={24} color={theme.colors.primary} />
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
            Backup your wallet with Iagon for QP!
          </Text>
        </View>
        
        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
          1+ Solution + IAGON = Decentralized wallet with QP earning
        </Text>

        {iagonPrice && (
          <View style={styles.priceContainer}>
            <Text style={[styles.priceLabel, { color: theme.colors.textSecondary }]}>
              IAG Price:
            </Text>
            <Text style={[styles.price, { color: theme.colors.primary }]}>
              ${iagonPrice.toFixed(4)} USD
            </Text>
          </View>
        )}

        {spoConfig ? (
          <View style={styles.statusContainer}>
            <Ionicons 
              name={spoConfig.status === 'active' ? 'checkmark-circle' : 'time'} 
              size={20} 
              color={spoConfig.status === 'active' ? '#10B981' : '#F59E0B'} 
            />
            <Text style={[styles.statusText, { color: theme.colors.text }]}>
              Status: {spoConfig.status === 'active' ? 'Active' : 'Syncing...'}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.backupButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleBackupWithIagon}
            disabled={loading}
          >
            {loading ? (
              <Text style={styles.buttonText}>Setting up...</Text>
            ) : (
              <>
                <Ionicons name="cloud-upload" size={20} color="#fff" />
                <Text style={styles.buttonText}>Backup with IAGON</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Default layout: IAGON SPO on Cardano. Earn QP by backing up your wallet with IAGON.
            You can power both IAGON and SPOs in the operator tab.
          </Text>
        </View>
      </View>

      {/* Architecture Info */}
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Wallet-Chain+Blockchain Architecture
        </Text>
        <View style={styles.architectureList}>
          <View style={styles.architectureItem}>
            <Ionicons name="wallet" size={20} color={theme.colors.primary} />
            <Text style={[styles.architectureText, { color: theme.colors.text }]}>
              Wallet Node (De-pin Network)
            </Text>
          </View>
          <View style={styles.architectureItem}>
            <Ionicons name="link" size={20} color={theme.colors.primary} />
            <Text style={[styles.architectureText, { color: theme.colors.text }]}>
              Layer 0 (IAGON) - Validates & spreads to other chains
            </Text>
          </View>
          <View style={styles.architectureItem}>
            <Ionicons name="cube" size={20} color={theme.colors.primary} />
            <Text style={[styles.architectureText, { color: theme.colors.text }]}>
              Blockchain (Operators) - Any decentralized chain
            </Text>
          </View>
          <View style={styles.architectureItem}>
            <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
            <Text style={[styles.architectureText, { color: theme.colors.text }]}>
              Both sides validate information on Layer 0
            </Text>
          </View>
        </View>
      </View>

      {/* Decentralization Levels */}
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Decentralization Levels
        </Text>
        <View style={styles.decentralizationList}>
          <View style={styles.decentralizationItem}>
            <Text style={[styles.decentralizationLabel, { color: theme.colors.text }]}>
              1+ Solution + IAGON
            </Text>
            <Text style={[styles.decentralizationValue, { color: theme.colors.textSecondary }]}>
              Decentralized Wallet
            </Text>
          </View>
          <View style={styles.decentralizationItem}>
            <Text style={[styles.decentralizationLabel, { color: theme.colors.text }]}>
              5+ Solutions
            </Text>
            <Text style={[styles.decentralizationValue, { color: theme.colors.textSecondary }]}>
              Side Chain (Higher EDI)
            </Text>
          </View>
          <View style={styles.decentralizationItem}>
            <Text style={[styles.decentralizationLabel, { color: theme.colors.text }]}>
              EDI Calculation
            </Text>
            <Text style={[styles.decentralizationValue, { color: theme.colors.textSecondary }]}>
              Wallet+Nodes=Chain EDI (combined/total)
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  card: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  description: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  priceLabel: {
    fontSize: 14,
  },
  price: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  statusText: {
    fontSize: 14,
  },
  backupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 8,
    gap: 8,
    marginBottom: 16,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    borderRadius: 8,
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  architectureList: {
    gap: 12,
  },
  architectureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  architectureText: {
    fontSize: 14,
    flex: 1,
  },
  decentralizationList: {
    gap: 12,
  },
  decentralizationItem: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  decentralizationLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  decentralizationValue: {
    fontSize: 13,
  },
});

export default OperatorTab;


