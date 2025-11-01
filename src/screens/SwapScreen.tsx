import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ComprehensiveSwapService, { SwapOption } from '../services/ComprehensiveSwapService';

interface SwapScreenProps {}

const SwapScreen: React.FC<SwapScreenProps> = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<'dex' | 'cex' | 'bridges'>('dex');

  const swapService = ComprehensiveSwapService;

  const dexProviders = swapService.getAllProviders().filter(p => 
    ['dexhunter', 'saturn_swap', 'strike_finance', 'snek_fun', 'ergo_dex', 'uniswap', 'hyperliquid', 'oneinch', 'jupiter', 'pancakeswap'].includes(p.id)
  );

  const cexProviders = swapService.getAllProviders().filter(p => 
    ['coinbase', 'binance', 'kraken', 'kucoin', 'gemini', 'bitget', 'bitfinex', 'crypto_com', 'bybit', 'okx', 'huobi', 'gate_io'].includes(p.id)
  );

  const bridgeProviders = swapService.getAllProviders().filter(p => 
    ['rosen_bridge', 'wanchain', 'coti', 'viperswap', 'mynt', 'indigo'].includes(p.id)
  );

  const getCurrentProviders = () => {
    switch (activeTab) {
      case 'dex': return dexProviders;
      case 'cex': return cexProviders;
      case 'bridges': return bridgeProviders;
      default: return [];
    }
  };

  const handleProviderSelect = (provider: any) => {
    if (!provider.available) return;

    // Show referral disclaimer if applicable
    if (provider.isReferral && provider.referralDisclaimer) {
      Alert.alert(
        'Referral Link',
        provider.referralDisclaimer + '\n\n' + 'This link supports Cardano Online. Click OK to continue.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Continue', 
            onPress: () => {
              if (provider.url) {
                Linking.openURL(provider.url);
              }
            }
          }
        ]
      );
      return;
    }

    switch (provider.type) {
      case 'embedded':
        // Open embedded interface (DEXHunter)
        if (provider.id === 'dexhunter') {
          // This would open the DEXHunter embedded interface
          console.log('Opening DEXHunter embedded interface');
        }
        break;
      case 'redirect':
      case 'referral':
        // Open in browser (or referral URL)
        if (provider.url) {
          Linking.openURL(provider.url);
        }
        break;
      case 'deep_link':
        // Open mobile app
        if (provider.url) {
          Linking.openURL(provider.url);
        }
        break;
      case 'oauth':
        // Handle OAuth flow
        console.log('Initiating OAuth for', provider.name);
        break;
    }
  };

  const renderProviderCard = (provider: any) => (
    <TouchableOpacity
      key={provider.id}
      style={[
        styles.providerCard,
        !provider.available && styles.providerCardDisabled
      ]}
      onPress={() => handleProviderSelect(provider)}
      disabled={!provider.available}
    >
      <View style={styles.providerHeader}>
        <View style={styles.providerIcon}>
          <Ionicons name={provider.icon as any} size={24} color="#3154A5" />
        </View>
        <View style={styles.providerInfo}>
          <Text style={styles.providerName}>{provider.name}</Text>
          <Text style={styles.providerDescription}>{provider.description}</Text>
        </View>
        <View style={styles.providerRating}>
          <Ionicons name="star" size={16} color="#fbbf24" />
          <Text style={styles.ratingText}>{provider.rating}</Text>
        </View>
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
          <Text style={styles.detailLabel}>Type:</Text>
          <Text style={styles.detailValue}>{provider.type.toUpperCase()}</Text>
        </View>
        {provider.isReferral && (
          <View style={styles.referralBadge}>
            <Ionicons name="link" size={12} color="#f59e0b" />
            <Text style={styles.referralText}>Referral Link</Text>
          </View>
        )}
      </View>

      <View style={styles.featuresContainer}>
        {provider.features.slice(0, 3).map((feature: string, index: number) => (
          <View key={index} style={styles.featureTag}>
            <Text style={styles.featureText}>{feature}</Text>
          </View>
        ))}
      </View>

      {!provider.available && (
        <View style={styles.unavailableOverlay}>
          <Text style={styles.unavailableText}>
            {Platform.OS === 'ios' ? 'iOS Not Available' : 'Mobile Not Available'}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#3154A5" />
        </TouchableOpacity>
        <Text style={styles.title}>Swap Tokens</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'dex' && styles.activeTab]}
          onPress={() => setActiveTab('dex')}
        >
          <Ionicons 
            name="swap-horizontal" 
            size={20} 
            color={activeTab === 'dex' ? '#3154A5' : '#6b7280'} 
          />
          <Text style={[
            styles.tabText, 
            activeTab === 'dex' && styles.activeTabText
          ]}>
            DEXs
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'cex' && styles.activeTab]}
          onPress={() => setActiveTab('cex')}
        >
          <Ionicons 
            name="business" 
            size={20} 
            color={activeTab === 'cex' ? '#3154A5' : '#6b7280'} 
          />
          <Text style={[
            styles.tabText, 
            activeTab === 'cex' && styles.activeTabText
          ]}>
            CEXs
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'bridges' && styles.activeTab]}
          onPress={() => setActiveTab('bridges')}
        >
          <Ionicons 
            name="git-branch" 
            size={20} 
            color={activeTab === 'bridges' ? '#3154A5' : '#6b7280'} 
          />
          <Text style={[
            styles.tabText, 
            activeTab === 'bridges' && styles.activeTabText
          ]}>
            Bridges
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content}>
        <View style={styles.providersContainer}>
          {getCurrentProviders().map(renderProviderCard)}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  placeholder: {
    width: 32,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  tabText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#3154A5',
  },
  content: {
    flex: 1,
  },
  providersContainer: {
    padding: 20,
  },
  providerCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
  },
  providerCardDisabled: {
    opacity: 0.6,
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
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  providerDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
  providerRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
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
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureTag: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  featureText: {
    fontSize: 10,
    color: '#6b7280',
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
  referralBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  referralText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#f59e0b',
    marginLeft: 4,
  },
});

export default SwapScreen;

