/**
 * Price Tier Card Component
 * Displays Cheap, Cheaper, or Cheapest price option
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { PriceTier } from '../../services/PriceComparisonService';
import EDIDiagramCard from '../edi/EDIDiagramCard';
import DecentralizationCompass from '../compass/DecentralizationCompass';

interface PriceTierCardProps {
  tier: PriceTier;
  onSelect: () => void;
  showEDI?: boolean;
  showCompass?: boolean;
}

const PriceTierCard: React.FC<PriceTierCardProps> = ({ 
  tier, 
  onSelect,
  showEDI = true,
  showCompass = true
}) => {
  const getTierColor = (tier: PriceTier['tier']) => {
    switch (tier) {
      case 'cheapest':
        return '#FFD700'; // Gold
      case 'cheaper':
        return '#C0C0C0'; // Silver
      case 'cheap':
        return '#CD7F32'; // Bronze
    }
  };

  const getTierIcon = (tier: PriceTier['tier']) => {
    switch (tier) {
      case 'cheapest':
        return 'trophy';
      case 'cheaper':
        return 'medal';
      case 'cheap':
        return 'star';
    }
  };

  const getSpeedIcon = (speed: PriceTier['speed']) => {
    switch (speed) {
      case 'fastest':
        return 'flash';
      case 'fast':
        return 'rocket';
      case 'medium':
        return 'time';
      case 'slow':
        return 'hourglass';
    }
  };

  const tierColor = getTierColor(tier.tier);
  const tierIcon = getTierIcon(tier.tier);

  return (
    <TouchableOpacity 
      style={[styles.container, { borderColor: tierColor }]}
      onPress={onSelect}
      activeOpacity={0.7}
    >
      {/* Tier badge */}
      <View style={[styles.tierBadge, { backgroundColor: tierColor }]}>
        <Ionicons name={tierIcon as any} size={16} color="#000000" />
        <Text style={styles.tierBadgeText}>{tier.tier.toUpperCase()}</Text>
      </View>

      {/* Provider info */}
      <View style={styles.providerRow}>
        <Text style={styles.providerName}>{tier.providerName}</Text>
        {tier.isOAuthConnected && (
          <View style={styles.connectedBadge}>
            <Ionicons name="checkmark-circle" size={14} color="#10B981" />
            <Text style={styles.connectedText}>Connected</Text>
          </View>
        )}
      </View>

      {/* Price display */}
      <View style={styles.priceRow}>
        <Text style={styles.price}>
          ${tier.totalCost.toFixed(2)}
        </Text>
        <Text style={styles.currency}>{tier.currency}</Text>
      </View>

      {/* Breakdown */}
      <View style={styles.breakdown}>
        <Text style={styles.breakdownText}>
          Price: ${tier.price.toFixed(2)}
        </Text>
        <Text style={styles.breakdownText}>
          Fees: {tier.fees}%
        </Text>
      </View>

      {/* Speed indicator */}
      <View style={styles.speedRow}>
        <Ionicons 
          name={getSpeedIcon(tier.speed) as any} 
          size={14} 
          color="#6B7280" 
        />
        <Text style={styles.speedText}>{tier.speed}</Text>
        {tier.isOnChain && (
          <View style={styles.onChainBadge}>
            <Ionicons name="link" size={12} color="#10B981" />
            <Text style={styles.onChainText}>On-chain</Text>
          </View>
        )}
      </View>

      {/* EDI and Compass */}
      {(showEDI || showCompass) && tier.edi && (
        <View style={styles.decentralizationRow}>
          {showCompass && (
            <DecentralizationCompass edi={tier.edi} size="small" showScore={false} />
          )}
          {showEDI && (
            <View style={styles.ediContainer}>
              <EDIDiagramCard edi={tier.edi} compact showInfoIcons={false} />
            </View>
          )}
        </View>
      )}

      {/* Select button */}
      <TouchableOpacity 
        style={[styles.selectButton, { backgroundColor: tierColor }]}
        onPress={onSelect}
      >
        <Text style={styles.selectButtonText}>Select This Option</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  tierBadgeText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 4,
  },
  providerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  connectedText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  price: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
  },
  currency: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  breakdown: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  breakdownText: {
    fontSize: 12,
    color: '#6B7280',
  },
  speedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  speedText: {
    fontSize: 12,
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  onChainBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  onChainText: {
    fontSize: 10,
    color: '#10B981',
    fontWeight: '500',
  },
  decentralizationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  ediContainer: {
    flex: 1,
  },
  selectButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  selectButtonText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default PriceTierCard;


