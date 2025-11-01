/**
 * ExchangePriceHoverTooltip - Shows all exchange prices on hover with live updates
 * Displays prices from all exchanges/DEXs with arbitrage opportunities highlighted
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import MultiExchangePriceService, { MultiPriceResult } from '../services/MultiExchangePriceService';
import ProModeService from '../services/ProModeService';

interface ExchangePriceHoverTooltipProps {
  symbol: string;
  visible: boolean;
  position?: { x: number; y: number };
  onSelectExchange?: (exchangeId: string) => void;
}

const ExchangePriceHoverTooltip: React.FC<ExchangePriceHoverTooltipProps> = ({
  symbol,
  visible,
  position = { x: 0, y: 0 },
  onSelectExchange
}) => {
  const [priceData, setPriceData] = useState<MultiPriceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isProMode, setIsProMode] = useState(false);
  const priceService = MultiExchangePriceService.getInstance();
  const proModeService = ProModeService.getInstance();

  useEffect(() => {
    // Check Pro mode status
    const checkProMode = async () => {
      try {
        // Try to get user ID from AsyncStorage or context
        // If no user, Pro mode is false
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        const userId = await AsyncStorage.getItem('currentUserId');
        
        if (userId) {
          const proStatus = await proModeService.checkProModeStatus(userId);
          setIsProMode(proStatus.isPro);
        } else {
          setIsProMode(false);
        }
      } catch (error) {
        console.error('Error checking Pro mode:', error);
        setIsProMode(false);
      }
    };
    checkProMode();
  }, []);

  useEffect(() => {
    if (!visible || !symbol) return;

    setLoading(true);
    
    // Subscribe to live price updates
    const unsubscribe = priceService.subscribeToPriceUpdates(symbol, (result) => {
      setPriceData(result);
      setLoading(false);
    }, 3000); // Update every 3 seconds for hover

    // Initial fetch
    priceService.getMultiExchangePrices(symbol, true).then(result => {
      setPriceData(result);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [visible, symbol]);

  if (!visible || !symbol) return null;

  if (loading && !priceData) {
    return (
      <View style={[styles.container, { left: position.x, top: position.y }]}>
        <ActivityIndicator size="small" color="#3154A5" />
      </View>
    );
  }

  if (!priceData || priceData.prices.length === 0) {
    return (
      <View style={[styles.container, { left: position.x, top: position.y }]}>
        <Text style={styles.errorText}>No price data available</Text>
      </View>
    );
  }

  const formatPrice = (price: number): string => {
    if (price < 0.01) return `$${price.toFixed(6)}`;
    if (price < 1) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(2)}`;
  };

  const formatChange = (percent?: number): string => {
    if (percent === undefined || percent === null) return '—';
    const sign = percent >= 0 ? '+' : '';
    return `${sign}${percent.toFixed(2)}%`;
  };

  const getChangeColor = (percent?: number): string => {
    if (percent === undefined || percent === null) return '#6B7280';
    return percent >= 0 ? '#16A34A' : '#DC2626';
  };

  const getExchangeIcon = (type: string): string => {
    switch (type) {
      case 'aggregator': return '📊';
      case 'cex': return '🏦';
      case 'dex': return '🔄';
      default: return '💰';
    }
  };

  return (
    <View style={[styles.container, { left: position.x, top: position.y }]}>
      <View style={styles.header}>
        <Text style={styles.headerText}>{symbol} Prices</Text>
        <Text style={styles.subHeaderText}>
          {priceData.prices.length} exchanges
        </Text>
      </View>

      {priceData.arbitrageOpportunity && (
        <View style={styles.arbitrageBadge}>
          <Text style={styles.arbitrageText}>
            ⚡ Arbitrage: {priceData.arbitrageOpportunity.profitPercent.toFixed(2)}% profit
          </Text>
          <Text style={styles.arbitrageDetail}>
            Buy: {priceData.arbitrageOpportunity.buyExchange} • 
            Sell: {priceData.arbitrageOpportunity.sellExchange}
          </Text>
        </View>
      )}

      <ScrollView style={styles.scrollView} nestedScrollEnabled>
        {priceData.prices.map((price, index) => {
          const isHighest = index === 0; // Highest price first in sorted array
          const isLowest = index === priceData.prices.length - 1;
          const showHighLow = isProMode && (isHighest || isLowest);

          return (
            <View
              key={price.exchangeId}
              style={[
                styles.priceRow,
                price.exchangeId === priceData.selectedPrice?.exchangeId && styles.selectedRow,
                isHighest && styles.topPrice // Highlight highest price
              ]}
              onTouchEnd={() => onSelectExchange?.(price.exchangeId)}
            >
              <View style={styles.exchangeInfo}>
                <Text style={styles.exchangeIcon}>
                  {getExchangeIcon(price.type)}
                </Text>
                <View style={styles.exchangeDetails}>
                  <View style={styles.exchangeNameRow}>
                    <Text style={styles.exchangeName}>{price.exchangeName}</Text>
                    {showHighLow && (
                      <>
                        {isHighest && (
                          <Text style={styles.highBadge}>(High)</Text>
                        )}
                        {isLowest && (
                          <Text style={styles.lowBadge}>(Low)</Text>
                        )}
                      </>
                    )}
                  </View>
                  <Text style={styles.exchangeType}>{price.type.toUpperCase()}</Text>
                </View>
              </View>

              <View style={styles.priceInfo}>
                <Text style={styles.priceValue}>{formatPrice(price.price)}</Text>
                {price.priceChangePercent24h !== undefined && (
                  <Text style={[styles.priceChange, { color: getChangeColor(price.priceChangePercent24h) }]}>
                    {formatChange(price.priceChangePercent24h)}
                  </Text>
                )}
              </View>

              {price.status === 'error' && (
                <Text style={styles.errorIndicator}>⚠️</Text>
              )}
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Avg: {formatPrice(priceData.averagePrice)} • 
          Range: {formatPrice(priceData.minPrice)} - {formatPrice(priceData.maxPrice)}
        </Text>
        <Text style={styles.footerHint}>Tap to select as primary display</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    minWidth: 320,
    maxWidth: 400,
    maxHeight: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  header: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB'
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4
  },
  subHeaderText: {
    fontSize: 12,
    color: '#6B7280'
  },
  arbitrageBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FCD34D'
  },
  arbitrageText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 4
  },
  arbitrageDetail: {
    fontSize: 11,
    color: '#78350F'
  },
  scrollView: {
    maxHeight: 300
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
    backgroundColor: '#F9FAFB'
  },
  selectedRow: {
    backgroundColor: '#DBEAFE',
    borderWidth: 2,
    borderColor: '#3154A5'
  },
  topPrice: {
    backgroundColor: '#ECFDF5',
    borderLeftWidth: 3,
    borderLeftColor: '#16A34A'
  },
  exchangeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  exchangeIcon: {
    fontSize: 20,
    marginRight: 10
  },
  exchangeDetails: {
    flex: 1
  },
  exchangeNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2
  },
  exchangeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827'
  },
  highBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16A34A',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden'
  },
  lowBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden'
  },
  exchangeType: {
    fontSize: 10,
    color: '#6B7280',
    textTransform: 'uppercase'
  },
  priceInfo: {
    alignItems: 'flex-end',
    marginRight: 8
  },
  priceValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4
  },
  priceChange: {
    fontSize: 12,
    fontWeight: '500'
  },
  errorIndicator: {
    fontSize: 16,
    marginLeft: 8
  },
  footer: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB'
  },
  footerText: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4
  },
  footerHint: {
    fontSize: 10,
    color: '#9CA3AF',
    fontStyle: 'italic'
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
    padding: 12
  }
});

export default ExchangePriceHoverTooltip;

