/**
 * CoinPriceDisplay - Main component integrating multi-exchange prices with hover and TradingView
 * Shows selected exchange price, with hover tooltip for all exchanges
 * Includes TradingView chart selection via OAuth
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import MultiExchangePriceService, { MultiPriceResult } from '../services/MultiExchangePriceService';
import ExchangePriceHoverTooltip from './ExchangePriceHoverTooltip';
import TradingViewChart from './TradingViewChart';

interface CoinPriceDisplayProps {
  symbol: string;
  showChart?: boolean;
  onExchangeSelect?: (exchangeId: string) => void;
}

const CoinPriceDisplay: React.FC<CoinPriceDisplayProps> = ({
  symbol,
  showChart = true,
  onExchangeSelect
}) => {
  const [priceData, setPriceData] = useState<MultiPriceResult | null>(null);
  const [hoverVisible, setHoverVisible] = useState(false);
  const [hoverPosition, setHoverPosition] = useState({ x: 0, y: 0 });
  const [selectedExchange, setSelectedExchange] = useState<string>('coingecko');
  const [loading, setLoading] = useState(true);
  const [chartInterval, setChartInterval] = useState<'1S' | '1' | '3' | '5' | '15' | '30' | '60' | '240' | '1D'>('1');
  
  const priceService = MultiExchangePriceService.getInstance();
  const priceRef = useRef<View>(null);

  useEffect(() => {
    setLoading(true);
    
    // Subscribe to price updates (30s for aggregators, faster for exchanges)
    const unsubscribe = priceService.subscribeToPriceUpdates(symbol, (result) => {
      setPriceData(result);
      setLoading(false);
    }, 30000); // 30 seconds default

    // Initial fetch
    priceService.getMultiExchangePrices(symbol, true).then(result => {
      setPriceData(result);
      setLoading(false);
      
      // Set selected price if not already set
      if (!result.selectedPrice) {
        const defaultPrice = result.prices.find(p => p.exchangeId === selectedExchange) || result.prices[0];
        if (defaultPrice) {
          priceService.setSelectedPrice(symbol, defaultPrice.exchangeId);
          setSelectedExchange(defaultPrice.exchangeId);
        }
      } else {
        setSelectedExchange(result.selectedPrice.exchangeId);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [symbol]);

  const handlePricePress = (event: any) => {
    if (priceRef.current) {
      priceRef.current.measure((x, y, width, height, pageX, pageY) => {
        setHoverPosition({
          x: pageX + width / 2,
          y: pageY - 200 // Position above the price
        });
        setHoverVisible(true);
      });
    }
  };

  const handleExchangeSelect = (exchangeId: string) => {
    setSelectedExchange(exchangeId);
    priceService.setSelectedPrice(symbol, exchangeId);
    setHoverVisible(false);
    onExchangeSelect?.(exchangeId);
  };

  const formatPrice = (price: number): string => {
    if (price < 0.01) return `$${price.toFixed(6)}`;
    if (price < 1) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(2)}`;
  };

  const formatChange = (percent?: number): string => {
    if (percent === undefined || percent === null) return '';
    const sign = percent >= 0 ? '+' : '';
    return `${sign}${percent.toFixed(2)}%`;
  };

  const getChangeColor = (percent?: number): string => {
    if (percent === undefined || percent === null) return '#6B7280';
    return percent >= 0 ? '#16A34A' : '#DC2626';
  };

  const selectedPrice = priceData?.prices.find(p => p.exchangeId === selectedExchange) || priceData?.prices[0];

  if (loading && !priceData) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#3154A5" />
      </View>
    );
  }

  if (!priceData || !selectedPrice) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No price data available for {symbol}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Price Display */}
      <TouchableOpacity
        ref={priceRef}
        style={styles.priceContainer}
        onPress={handlePricePress}
        activeOpacity={0.7}
      >
        <View style={styles.priceRow}>
          <View style={styles.priceInfo}>
            <Text style={styles.exchangeLabel}>{selectedPrice.exchangeName}</Text>
            <Text style={styles.priceValue}>{formatPrice(selectedPrice.price)}</Text>
            {selectedPrice.priceChangePercent24h !== undefined && (
              <Text style={[styles.priceChange, { color: getChangeColor(selectedPrice.priceChangePercent24h) }]}>
                {formatChange(selectedPrice.priceChangePercent24h)} 24h
              </Text>
            )}
          </View>
          
          {priceData.arbitrageOpportunity && priceData.arbitrageOpportunity.profitPercent > 1 && (
            <View style={styles.arbitrageBadge}>
              <Text style={styles.arbitrageText}>
                ⚡ {priceData.arbitrageOpportunity.profitPercent.toFixed(1)}%
              </Text>
            </View>
          )}

          <Text style={styles.hoverHint}>👆 Tap for all exchanges</Text>
        </View>
      </TouchableOpacity>

      {/* Hover Tooltip */}
      {hoverVisible && (
        <ExchangePriceHoverTooltip
          symbol={symbol}
          visible={hoverVisible}
          position={hoverPosition}
          onSelectExchange={handleExchangeSelect}
        />
      )}

      {/* TradingView Chart */}
      {showChart && (
        <View style={styles.chartContainer}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Price Chart</Text>
            <View style={styles.intervalSelector}>
              {(['1S', '1', '5', '15', '30', '60'] as const).map(interval => (
                <TouchableOpacity
                  key={interval}
                  style={[
                    styles.intervalButton,
                    chartInterval === interval && styles.intervalButtonActive
                  ]}
                  onPress={() => setChartInterval(interval)}
                >
                  <Text
                    style={[
                      styles.intervalButtonText,
                      chartInterval === interval && styles.intervalButtonTextActive
                    ]}
                  >
                    {interval}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          
          <TradingViewChart
            symbol={symbol}
            interval={chartInterval}
            height={350}
            theme="light"
            allowFullscreen={true}
          />
        </View>
      )}

      {/* Exchange Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Exchanges</Text>
          <Text style={styles.statValue}>{priceData.prices.length}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Avg Price</Text>
          <Text style={styles.statValue}>{formatPrice(priceData.averagePrice)}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Range</Text>
          <Text style={styles.statValue}>
            {formatPrice(priceData.minPrice)} - {formatPrice(priceData.maxPrice)}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16
  },
  priceContainer: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB'
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  priceInfo: {
    flex: 1
  },
  exchangeLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '500'
  },
  priceValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4
  },
  priceChange: {
    fontSize: 14,
    fontWeight: '600'
  },
  arbitrageBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FCD34D'
  },
  arbitrageText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E'
  },
  hoverHint: {
    fontSize: 10,
    color: '#9CA3AF',
    marginLeft: 8
  },
  chartContainer: {
    marginTop: 16,
    marginBottom: 16
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827'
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
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB'
  },
  statItem: {
    alignItems: 'center'
  },
  statLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827'
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
    padding: 20
  }
});

export default CoinPriceDisplay;

