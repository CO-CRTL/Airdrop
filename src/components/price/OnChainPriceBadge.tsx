/**
 * On-Chain Price Badge Component
 * Shows when on-chain option is cheaper than exchange
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface OnChainPriceBadgeProps {
  onChainPrice: number;
  exchangePrice: number;
  savings: number; // Percentage savings
}

const OnChainPriceBadge: React.FC<OnChainPriceBadgeProps> = ({ 
  onChainPrice, 
  exchangePrice, 
  savings 
}) => {
  const isCheaper = onChainPrice < exchangePrice;
  
  if (!isCheaper || savings <= 0) {
    return null;
  }
  
  return (
    <View style={styles.badge}>
      <Ionicons name="link" size={16} color="#10B981" />
      <Text style={styles.badgeText}>
        On-chain is {savings.toFixed(2)}% cheaper
      </Text>
      <Ionicons name="arrow-down" size={14} color="#10B981" />
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
});

export default OnChainPriceBadge;


