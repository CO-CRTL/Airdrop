/**
 * StockDetailScreen - Individual stock detail page
 * Shows: Price, Chart, Mint options (NMKR, SNEKX, TIAMONDS), Buy/Trade options
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../navigation/types';
import StockDataService, { StockQuote } from '../services/StockDataService';
import StocksService from '../services/StocksService';
import ComprehensiveSwapService from '../services/ComprehensiveSwapService';
import CoinPriceDisplay from '../components/CoinPriceDisplay';
import TradingViewChart from '../components/TradingViewChart';

type StockDetailRoute = RouteProp<RootStackParamList, 'StockDetail'>;

const StockDetailScreen: React.FC = () => {
  const route = useRoute<StockDetailRoute>();
  const navigation = useNavigation();
  const { symbol, stockData } = route.params || {};

  const [stockQuote, setStockQuote] = useState<StockQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedChartInterval, setSelectedChartInterval] = useState<'1d' | '5d' | '1mo' | '3mo' | '6mo' | '1y'>('1mo');
  
  const stockDataService = StockDataService.getInstance();
  const stocksService = StocksService.getInstance();
  const swapService = ComprehensiveSwapService.getInstance();

  useEffect(() => {
    loadStockData();
  }, [symbol]);

  const loadStockData = async () => {
    if (!symbol) return;
    
    try {
      setLoading(true);
      const quote = await stockDataService.getStockQuote(symbol);
      setStockQuote(quote);
    } catch (error) {
      console.error('Error loading stock data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMint = (providerId: string) => {
    const provider = stocksService.getProvider(providerId);
    if (provider?.url) {
      Linking.openURL(provider.url);
    }
  };

  const handleTrade = (providerId: string) => {
    const provider = swapService.getAllProviders().find(p => p.id === providerId);
    if (provider?.url) {
      Linking.openURL(provider.url);
    } else if (providerId === 'robinhood') {
      Linking.openURL('https://robinhood.com');
    } else if (providerId === 'tradingview') {
      Linking.openURL(`https://www.tradingview.com/symbols/${symbol}/`);
    } else if (providerId === 'yahoo_finance') {
      Linking.openURL(`https://finance.yahoo.com/quote/${symbol}`);
    }
  };

  const mintProviders = ['nmkr', 'snekx', 'tiamonds'];
  const tradeProviders = ['robinhood', 'tradingview', 'yahoo_finance', 'dexhunter', 'coinbase', 'binance'];

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#3154A5" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{symbol || 'Stock'}</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#3154A5" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{stockQuote?.name || symbol}</Text>
          <Text style={styles.headerSymbol}>{symbol}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      {/* Price Display */}
      {symbol && (
        <CoinPriceDisplay 
          symbol={symbol}
          showChart={true}
          onExchangeSelect={(exchangeId) => {
            console.log('Selected exchange:', exchangeId);
          }}
        />
      )}

      {/* Stock Quote Info */}
      {stockQuote && (
        <View style={styles.quoteCard}>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>Price</Text>
            <Text style={styles.quoteValue}>${stockQuote.price.toFixed(2)}</Text>
          </View>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>Change</Text>
            <Text style={[
              styles.quoteValue,
              { color: stockQuote.change >= 0 ? '#16A34A' : '#DC2626' }
            ]}>
              {stockQuote.change >= 0 ? '+' : ''}{stockQuote.change.toFixed(2)} 
              ({stockQuote.changePercent >= 0 ? '+' : ''}{stockQuote.changePercent.toFixed(2)}%)
            </Text>
          </View>
          <View style={styles.quoteRow}>
            <Text style={styles.quoteLabel}>Volume</Text>
            <Text style={styles.quoteValue}>
              {stockQuote.volume.toLocaleString()}
            </Text>
          </View>
          {stockQuote.marketCap && (
            <View style={styles.quoteRow}>
              <Text style={styles.quoteLabel}>Market Cap</Text>
              <Text style={styles.quoteValue}>
                ${(stockQuote.marketCap / 1e9).toFixed(2)}B
              </Text>
            </View>
          )}
        </View>
      )}

      {/* TradingView Chart */}
      {symbol && (
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.sectionTitle}>Price Chart</Text>
            <View style={styles.intervalSelector}>
              {(['1d', '5d', '1mo', '3mo', '6mo', '1y'] as const).map(interval => (
                <TouchableOpacity
                  key={interval}
                  style={[
                    styles.intervalButton,
                    selectedChartInterval === interval && styles.intervalButtonActive
                  ]}
                  onPress={() => setSelectedChartInterval(interval)}
                >
                  <Text style={[
                    styles.intervalButtonText,
                    selectedChartInterval === interval && styles.intervalButtonTextActive
                  ]}>
                    {interval}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <TradingViewChart
            symbol={symbol}
            interval="1"
            height={350}
            theme="light"
            allowFullscreen={true}
          />
        </View>
      )}

      {/* Mint Section */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Mint Token / NFT</Text>
        <Text style={styles.sectionDescription}>
          Create tokens or NFTs for this stock using Cardano minting platforms
        </Text>
        <View style={styles.providersGrid}>
          {mintProviders.map(providerId => {
            const provider = stocksService.getProvider(providerId);
            if (!provider) return null;
            
            return (
              <TouchableOpacity
                key={providerId}
                style={styles.providerButton}
                onPress={() => handleMint(providerId)}
              >
                <Ionicons name={provider.icon as any} size={24} color="#3154A5" />
                <Text style={styles.providerButtonText}>{provider.name}</Text>
                <Text style={styles.providerButtonSubtext}>{provider.fees}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Buy/Trade Section */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Buy / Trade</Text>
        <Text style={styles.sectionDescription}>
          Where to buy or trade this stock
        </Text>
        <View style={styles.providersGrid}>
          {tradeProviders.map(providerId => {
            let provider;
            if (['robinhood', 'tradingview', 'yahoo_finance'].includes(providerId)) {
              provider = stocksService.getProvider(providerId);
            } else {
              provider = swapService.getAllProviders().find(p => p.id === providerId);
            }
            
            if (!provider) return null;
            
            return (
              <TouchableOpacity
                key={providerId}
                style={styles.providerButton}
                onPress={() => handleTrade(providerId)}
              >
                <Ionicons 
                  name={provider.icon as any || 'swap-horizontal'} 
                  size={24} 
                  color="#3154A5" 
                />
                <Text style={styles.providerButtonText}>{provider.name}</Text>
                <Text style={styles.providerButtonSubtext}>
                  {provider.fees || 'Variable'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB'
  },
  headerInfo: {
    flex: 1,
    alignItems: 'center'
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827'
  },
  headerSymbol: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2
  },
  placeholder: {
    width: 32
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100
  },
  quoteCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  quoteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6'
  },
  quoteLabel: {
    fontSize: 14,
    color: '#6B7280'
  },
  quoteValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827'
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  intervalSelector: {
    flexDirection: 'row',
    gap: 6
  },
  intervalButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  intervalButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5'
  },
  intervalButtonText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600'
  },
  intervalButtonTextActive: {
    color: '#FFFFFF'
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8
  },
  sectionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16
  },
  providersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  providerButton: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  providerButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
    marginBottom: 4
  },
  providerButtonSubtext: {
    fontSize: 11,
    color: '#6B7280'
  }
});

export default StockDetailScreen;

