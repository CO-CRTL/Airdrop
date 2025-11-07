/**
 * NFT Mint Panel - Dispenser Mint Page
 * 
 * Displays Ada Anvil and WayUp for NFT minting via dispenser
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import StocksService, { StockProvider } from '../../services/StocksService';

interface NFTMintPanelProps {
  walletAddress?: string;
}

const NFTMintPanel: React.FC<NFTMintPanelProps> = ({ walletAddress }) => {
  const [dispenserProviders, setDispenserProviders] = useState<StockProvider[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDispenserProviders();
  }, []);

  const loadDispenserProviders = () => {
    try {
      const stocksService = StocksService;
      const providers = stocksService.getDispenserProviders();
      setDispenserProviders(providers);
    } catch (error) {
      console.error('Error loading dispenser providers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProviderClick = async (provider: StockProvider) => {
    if (!provider.available || !provider.url) return;

    try {
      await Linking.openURL(provider.url);
    } catch (error) {
      console.error('Error opening provider URL:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3154A5" />
        <Text style={styles.loadingText}>Loading minting platforms...</Text>
      </View>
    );
  }

  if (dispenserProviders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="cube-outline" size={48} color="#D1D5DB" />
        <Text style={styles.emptyText}>No minting platforms available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="diamond" size={24} color="#3154A5" />
        <Text style={styles.title}>NFT Minting via Dispenser</Text>
      </View>

      <Text style={styles.description}>
        Mint NFTs using Ada Anvil and WayUp platforms integrated with the dispenser system.
      </Text>

      <ScrollView style={styles.providersList} showsVerticalScrollIndicator={false}>
        {dispenserProviders.map((provider) => (
          <TouchableOpacity
            key={provider.id}
            style={styles.providerCard}
            onPress={() => handleProviderClick(provider)}
            disabled={!provider.available}
          >
            <View style={styles.providerHeader}>
              <View style={styles.providerIcon}>
                <Ionicons name={provider.icon as any} size={32} color="#3154A5" />
              </View>
              <View style={styles.providerInfo}>
                <Text style={styles.providerName}>{provider.name}</Text>
                <Text style={styles.providerDescription}>{provider.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#6b7280" />
            </View>

            <View style={styles.providerDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Fees:</Text>
                <Text style={styles.detailValue}>{provider.fees}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Default:</Text>
                <Text style={styles.detailValue}>{provider.defaultToken}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Rating:</Text>
                <View style={styles.ratingContainer}>
                  <Ionicons name="star" size={16} color="#fbbf24" />
                  <Text style={styles.ratingText}>{provider.rating}</Text>
                </View>
              </View>
            </View>

            <View style={styles.featuresContainer}>
              {provider.features.slice(0, 3).map((feature, index) => (
                <View key={index} style={styles.featureTag}>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            {!provider.available && (
              <View style={styles.unavailableOverlay}>
                <Text style={styles.unavailableText}>Unavailable</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  description: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  providersList: {
    maxHeight: 400,
  },
  providerCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    position: 'relative',
  },
  providerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  providerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e0e7ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  providerDescription: {
    fontSize: 12,
    color: '#6b7280',
  },
  providerDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 4,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureTag: {
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  featureText: {
    fontSize: 10,
    color: '#4338ca',
    fontWeight: '500',
  },
  unavailableOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  unavailableText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
});

export default NFTMintPanel;

