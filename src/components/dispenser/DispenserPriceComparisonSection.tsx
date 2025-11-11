/**
 * Dispenser Price Comparison Section
 * Shows price comparisons for dispenser tokens (Cheap, Cheaper, Cheapest)
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PriceComparisonService, { PriceComparison } from '../../services/PriceComparisonService';
import DispenserTokensService, { DispenserToken } from '../../services/DispenserTokensService';
import PriceComparisonDisplay from '../price/PriceComparisonDisplay';

interface DispenserPriceComparisonSectionProps {
  userId: string;
  walletAddress: string;
}

const DispenserPriceComparisonSection: React.FC<DispenserPriceComparisonSectionProps> = ({
  userId,
  walletAddress
}) => {
  const [tokens, setTokens] = useState<DispenserToken[]>([]);
  const [selectedToken, setSelectedToken] = useState<DispenserToken | null>(null);
  const [priceComparison, setPriceComparison] = useState<PriceComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingComparison, setLoadingComparison] = useState(false);

  useEffect(() => {
    loadTokens();
  }, []);

  const loadTokens = async () => {
    try {
      setLoading(true);
      const service = DispenserTokensService.getInstance();
      const topTokens = await service.getTopDispenserTokens(10);
      setTokens(topTokens.tokens);
    } catch (error) {
      console.error('Error loading dispenser tokens:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTokenPress = async (token: DispenserToken) => {
    setSelectedToken(token);
    setLoadingComparison(true);
    
    try {
      const priceService = PriceComparisonService.getInstance();
      const comparison = await priceService.getPriceTiers(
        token.id,
        'crypto',
        userId,
        token.symbol
      );
      setPriceComparison(comparison);
    } catch (error) {
      console.error('Error loading price comparison:', error);
    } finally {
      setLoadingComparison(false);
    }
  };

  const handleSelectTier = (tier: PriceComparison['tiers']['cheapest'] | PriceComparison['tiers']['cheaper'] | PriceComparison['tiers']['cheap']) => {
    if (tier?.link) {
      // Open provider link
      Linking.openURL(tier.link).catch(err => console.error('Error opening link:', err));
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#3154A5" />
      </View>
    );
  }

  if (tokens.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="pricetag" size={20} color="#3154A5" />
          <Text style={styles.title}>Price Comparison</Text>
        </View>
        <Text style={styles.subtitle}>Cheap • Cheaper • Cheapest</Text>
      </View>

      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.tokenScroll}
        contentContainerStyle={styles.tokenScrollContent}
      >
        {tokens.map(token => (
          <TouchableOpacity
            key={token.id}
            style={styles.tokenCard}
            onPress={() => handleTokenPress(token)}
            activeOpacity={0.7}
          >
            <Text style={styles.tokenSymbol}>{token.symbol}</Text>
            <Text style={styles.tokenName} numberOfLines={1}>
              {token.name}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Price Comparison Modal */}
      {selectedToken && (
        <Modal
          visible={true}
          transparent
          animationType="slide"
          onRequestClose={() => {
            setSelectedToken(null);
            setPriceComparison(null);
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {selectedToken.name} ({selectedToken.symbol})
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedToken(null);
                    setPriceComparison(null);
                  }}
                >
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {loadingComparison ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#3154A5" />
                  <Text style={styles.loadingText}>Loading price comparison...</Text>
                </View>
              ) : priceComparison ? (
                <PriceComparisonDisplay
                  comparison={priceComparison}
                  onSelectTier={handleSelectTier}
                />
              ) : (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>No price data available</Text>
                </View>
              )}
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 28,
  },
  tokenScroll: {
    marginHorizontal: -16,
  },
  tokenScrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  tokenCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    minWidth: 100,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tokenSymbol: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  tokenName: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
  },
});

export default DispenserPriceComparisonSection;


