import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import CoinList from '../market/CoinList';
import TapToolsService from '../../services/TapToolsService';
import DispenserTokensService from '../../services/DispenserTokensService';
import type { TapToolsAsset } from '../../services/TapToolsService';

type MarketTab = 'all' | 'co';

const MarketSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MarketTab>('all');
  const [allCNAs, setAllCNAs] = useState<TapToolsAsset[]>([]);
  const [coTokens, setCOTokens] = useState<TapToolsAsset[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMarketData();
  }, []);

  const loadMarketData = async () => {
    setLoading(true);
    try {
      // Load all CNAs from TapTools
      const tapToolsService = TapToolsService.getInstance();
      const cnas = await tapToolsService.getTopCardanoAssets(20);
      setAllCNAs(cnas);

      // Load CO tokens from dispenser
      const dispenserService = DispenserTokensService.getInstance();
      const dispenserData = await dispenserService.getTopDispenserTokens('1D');
      
      // Convert dispenser tokens to TapToolsAsset format
      const coAssets: TapToolsAsset[] = dispenserData.tokens.slice(0, 10).map(token => ({
        id: token.id,
        policyId: '',
        unit: token.id,
        name: token.name,
        symbol: token.symbol,
        image: token.tokenImage,
        price: token.adaValue,
        priceChange24h: token.change24h || 0,
        marketCap: 0,
        volume24h: token.totalDispensed,
      }));
      setCOTokens(coAssets);
    } catch (error) {
      console.error('Error loading market data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePressCoin = (asset: TapToolsAsset) => {
    console.log('Coin pressed:', asset.name);
    // TODO: Navigate to coin detail screen
  };

  const currentData = activeTab === 'all' ? allCNAs : coTokens;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Market</Text>
        <TouchableOpacity onPress={loadMarketData}>
          <Text style={styles.refreshButton}>Refresh</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'all' && styles.activeTab]}
          onPress={() => setActiveTab('all')}
        >
          <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>
            ALL CNAs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'co' && styles.activeTab]}
          onPress={() => setActiveTab('co')}
        >
          <Text style={[styles.tabText, activeTab === 'co' && styles.activeTabText]}>
            CO
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3154A5" />
            <Text style={styles.loadingText}>Loading market data...</Text>
          </View>
        ) : currentData.length > 0 ? (
          <ScrollView showsVerticalScrollIndicator={false}>
            <CoinList assets={currentData} onPressCoin={handlePressCoin} />
          </ScrollView>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No market data available</Text>
            <TouchableOpacity onPress={loadMarketData} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  refreshButton: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 8 as any,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
  },
  retryButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#3154A5',
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});

export default MarketSection;
