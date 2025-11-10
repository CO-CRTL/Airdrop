/**
 * Price Comparison Display Component
 * Shows Cheap, Cheaper, Cheapest tiers with all options
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { PriceComparison } from '../../services/PriceComparisonService';
import PriceTierCard from './PriceTierCard';
import OnChainPriceBadge from './OnChainPriceBadge';

interface PriceComparisonDisplayProps {
  comparison: PriceComparison;
  onSelectTier: (tier: PriceComparison['tiers']['cheapest'] | PriceComparison['tiers']['cheaper'] | PriceComparison['tiers']['cheap']) => void;
  onSelectGold?: () => void;
}

const PriceComparisonDisplay: React.FC<PriceComparisonDisplayProps> = ({
  comparison,
  onSelectTier,
  onSelectGold
}) => {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Price Comparison</Text>
        <Text style={styles.subtitle}>Cheap • Cheaper • Cheapest</Text>
        {comparison.savings && (
          <View style={styles.savingsBadge}>
            <Ionicons name="trending-down" size={16} color="#10B981" />
            <Text style={styles.savingsText}>
              Save up to {comparison.savings.cheapestVsMostExpensive.toFixed(1)}%
            </Text>
          </View>
        )}
      </View>

      {/* Cheapest tier */}
      {comparison.tiers.cheapest && (
        <View style={styles.tierSection}>
          <PriceTierCard
            tier={comparison.tiers.cheapest}
            onSelect={() => onSelectTier(comparison.tiers.cheapest)}
            showEDI={true}
            showCompass={true}
          />
        </View>
      )}

      {/* Cheaper tier */}
      {comparison.tiers.cheaper && (
        <View style={styles.tierSection}>
          <PriceTierCard
            tier={comparison.tiers.cheaper}
            onSelect={() => onSelectTier(comparison.tiers.cheaper)}
            showEDI={true}
            showCompass={true}
          />
        </View>
      )}

      {/* Cheap tier */}
      {comparison.tiers.cheap && (
        <View style={styles.tierSection}>
          <PriceTierCard
            tier={comparison.tiers.cheap}
            onSelect={() => onSelectTier(comparison.tiers.cheap)}
            showEDI={true}
            showCompass={true}
          />
        </View>
      )}

      {/* On-chain options */}
      {comparison.onChainOptions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>On-Chain Options</Text>
          {comparison.onChainOptions.map((option, index) => (
            <View key={index} style={styles.onChainOption}>
              <OnChainPriceBadge
                onChainPrice={option.totalCost}
                exchangePrice={comparison.tiers.cheapest?.totalCost || 0}
                savings={comparison.tiers.cheapest 
                  ? ((comparison.tiers.cheapest.totalCost - option.totalCost) / comparison.tiers.cheapest.totalCost) * 100
                  : 0}
              />
              <PriceTierCard
                tier={option}
                onSelect={() => onSelectTier(option)}
                showEDI={false}
                showCompass={false}
              />
            </View>
          ))}
        </View>
      )}

      {/* Gold option */}
      {comparison.goldOption && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gold (XAUT) Option</Text>
          <View style={styles.goldCard}>
            <View style={styles.goldHeader}>
              <Ionicons name="medal" size={24} color="#FFD700" />
              <Text style={styles.goldProvider}>{comparison.goldOption.providerName}</Text>
              {comparison.goldOption.verified && (
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              )}
            </View>
            <Text style={styles.goldPrice}>
              ${comparison.goldOption.price.toFixed(2)} per XAUT
            </Text>
            <Text style={styles.goldCustodian}>
              Custodian: {comparison.goldOption.custodian}
            </Text>
            {onSelectGold && (
              <TouchableOpacity 
                style={styles.goldButton}
                onPress={onSelectGold}
              >
                <Text style={styles.goldButtonText}>Purchase Gold</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Connected OAuth options */}
      {comparison.connectedOAuthOptions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Connected Accounts</Text>
          {comparison.connectedOAuthOptions.map((option, index) => (
            <PriceTierCard
              key={index}
              tier={option}
              onSelect={() => onSelectTier(option)}
              showEDI={true}
              showCompass={true}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  savingsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  savingsText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  tierSection: {
    padding: 16,
  },
  section: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  onChainOption: {
    marginBottom: 12,
  },
  goldCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  goldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  goldProvider: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  goldPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  goldCustodian: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  goldButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  goldButtonText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default PriceComparisonDisplay;

