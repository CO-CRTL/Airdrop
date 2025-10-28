import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DexHunterSwapModal from './DexHunterSwapModal';
import CoinbaseSwapModal from './CoinbaseSwapModal';
import ReferralRedirectModal from '../ReferralRedirectModal';
import TokenRoutingService from '../../services/TokenRoutingService';
import ReferralRedirectService from '../../services/ReferralRedirectService';

interface EnhancedSwapInterfaceProps {
  isVisible: boolean;
  onClose: () => void;
  onSwapComplete?: (transaction: any) => void;
}

interface SwapOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: 'coinbase' | 'dexhunter' | 'bridge';
  supportedTokens: string[];
  fees: string;
  timeEstimate: string;
  riskLevel: 'low' | 'medium' | 'high';
}

const EnhancedSwapInterface: React.FC<EnhancedSwapInterfaceProps> = ({
  isVisible,
  onClose,
  onSwapComplete,
}) => {
  const [selectedOption, setSelectedOption] = useState<SwapOption | null>(null);
  const [showDexHunterModal, setShowDexHunterModal] = useState(false);
  const [showCoinbaseModal, setShowCoinbaseModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);

  const referralService = ReferralRedirectService.getInstance();

  const swapOptions: SwapOption[] = [
    {
      id: 'dexhunter',
      title: 'DexHunter (Cardano Native)',
      description: 'Swap Cardano native tokens directly on-chain',
      icon: 'swap-horizontal',
      type: 'dexhunter',
      supportedTokens: ['CO', 'PY', 'SNEK', 'ADA', 'MELD', 'SUNDAE'],
      fees: '0.3% + network fees',
      timeEstimate: '2-5 minutes',
      riskLevel: 'low'
    },
    {
      id: 'coinbase',
      title: 'Coinbase (Fiat Gateway)',
      description: 'Buy crypto with fiat currency (USD, EUR, etc.)',
      icon: 'card',
      type: 'coinbase',
      supportedTokens: ['BTC', 'ETH', 'ADA', 'SOL', 'MATIC'],
      fees: '1.49% + spread',
      timeEstimate: '1-3 days',
      riskLevel: 'low'
    },
    {
      id: 'bridge',
      title: 'Cross-Chain Bridge',
      description: 'Bridge tokens from other blockchains to Cardano',
      icon: 'git-branch',
      type: 'bridge',
      supportedTokens: ['BTC', 'ETH', 'USDC', 'USDT'],
      fees: 'Variable',
      timeEstimate: '10-30 minutes',
      riskLevel: 'medium'
    }
  ];

  const handleOptionSelect = (option: SwapOption) => {
    setSelectedOption(option);
    
    switch (option.type) {
      case 'dexhunter':
        setShowDexHunterModal(true);
        break;
      case 'coinbase':
        // Use referral redirect instead of modal
        setShowReferralModal(true);
        break;
      case 'bridge':
        Alert.alert(
          'Cross-Chain Bridge',
          'Bridge functionality will be available soon. For now, use Coinbase to buy ADA and transfer to your Cardano wallet.',
          [{ text: 'OK' }]
        );
        break;
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low': return '#10B981';
      case 'medium': return '#F59E0B';
      case 'high': return '#EF4444';
      default: return '#6B7280';
    }
  };

  return (
    <Modal visible={isVisible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Choose Swap Method</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <View style={styles.optionsContainer}>
          {swapOptions.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={styles.optionCard}
              onPress={() => handleOptionSelect(option)}
            >
              <View style={styles.optionHeader}>
                <View style={styles.optionIcon}>
                  <Ionicons name={option.icon as any} size={24} color="#3154A5" />
                </View>
                <View style={styles.optionInfo}>
                  <Text style={styles.optionTitle}>{option.title}</Text>
                  <Text style={styles.optionDescription}>{option.description}</Text>
                </View>
                <View style={[styles.riskBadge, { backgroundColor: getRiskColor(option.riskLevel) }]}>
                  <Text style={styles.riskText}>{option.riskLevel.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.optionDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>{option.timeEstimate}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="cash-outline" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>{option.fees}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="list-outline" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {option.supportedTokens.slice(0, 3).join(', ')}
                    {option.supportedTokens.length > 3 && '...'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            💡 <Text style={styles.footerBold}>Tip:</Text> Use DexHunter for Cardano native tokens, 
            Coinbase for fiat purchases, and bridges for cross-chain transfers.
          </Text>
        </View>
      </View>

      {/* DexHunter Modal */}
      <DexHunterSwapModal
        isVisible={showDexHunterModal}
        onClose={() => setShowDexHunterModal(false)}
        onSwapComplete={(transaction) => {
          setShowDexHunterModal(false);
          onSwapComplete?.(transaction);
        }}
      />

      {/* Coinbase Modal */}
      <CoinbaseSwapModal
        isVisible={showCoinbaseModal}
        onClose={() => setShowCoinbaseModal(false)}
        onSwapComplete={(transaction) => {
          setShowCoinbaseModal(false);
          onSwapComplete?.(transaction);
        }}
      />

      {/* Referral Redirect Modal */}
      <ReferralRedirectModal
        visible={showReferralModal}
        onClose={() => setShowReferralModal(false)}
        categoryId="exchanges"
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  closeButton: {
    padding: 8,
  },
  optionsContainer: {
    flex: 1,
    padding: 20,
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  riskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  riskText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  optionDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
  },
  footer: {
    padding: 20,
    backgroundColor: '#F3F4F6',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  footerBold: {
    fontWeight: '600',
    color: '#1F2937',
  },
});

export default EnhancedSwapInterface;
