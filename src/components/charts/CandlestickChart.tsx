import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView, TouchableOpacity } from 'react-native';
import { Svg, Rect, Line, Text as SvgText } from 'react-native-svg';
import ProModeService from '../../services/ProModeService';

interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface CandlestickChartProps {
  symbol: string;
  timeframe: '1h' | '4h' | '1d' | '1w';
  showVolume?: boolean;
  height?: number;
  width?: number;
}

const { width: screenWidth } = Dimensions.get('window');
const CHART_HEIGHT = 300;
const VOLUME_HEIGHT = 80;
const CANDLE_WIDTH = 8;
const CANDLE_SPACING = 2;

const CandlestickChart: React.FC<CandlestickChartProps> = ({
  symbol,
  timeframe,
  showVolume = true,
  height = CHART_HEIGHT,
  width = screenWidth - 32
}) => {
  const [data, setData] = useState<CandlestickData[]>([]);
  const [volumeData, setVolumeData] = useState<{ timestamp: number; volume: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCandle, setSelectedCandle] = useState<CandlestickData | null>(null);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 0 });
  const [volumeRange, setVolumeRange] = useState({ min: 0, max: 0 });

  const proModeService = ProModeService.getInstance();

  useEffect(() => {
    loadChartData();
  }, [symbol, timeframe]);

  const loadChartData = async () => {
    try {
      setLoading(true);
      
      // Check if PRO mode is enabled
      if (!proModeService.isFeatureEnabled('candlestickCharts')) {
        setData([]);
        setVolumeData([]);
        return;
      }

      // Load candlestick data
      const candleData = await proModeService.getCandlestickData(symbol, timeframe);
      setData(candleData);

      // Load volume data if enabled
      if (showVolume && proModeService.isFeatureEnabled('volumeOnChart')) {
        const volData = await proModeService.getVolumeData(symbol, timeframe);
        setVolumeData(volData);
      }

      // Calculate price range
      if (candleData.length > 0) {
        const prices = candleData.flatMap(candle => [candle.high, candle.low]);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const padding = (max - min) * 0.1; // 10% padding
        setPriceRange({ min: min - padding, max: max + padding });
      }

      // Calculate volume range
      if (volumeData.length > 0) {
        const volumes = volumeData.map(d => d.volume);
        setVolumeRange({ min: 0, max: Math.max(...volumes) });
      }
    } catch (error) {
      console.error('Error loading chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number): string => {
    return price.toFixed(4);
  };

  const formatVolume = (volume: number): string => {
    if (volume >= 1000000) {
      return `${(volume / 1000000).toFixed(1)}M`;
    } else if (volume >= 1000) {
      return `${(volume / 1000).toFixed(1)}K`;
    }
    return volume.toFixed(0);
  };

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getCandleColor = (candle: CandlestickData): string => {
    return candle.close >= candle.open ? '#10B981' : '#EF4444'; // Green for up, red for down
  };

  const getCandleBodyHeight = (candle: CandlestickData): number => {
    const range = priceRange.max - priceRange.min;
    const bodyHeight = Math.abs(candle.close - candle.open) / range * height;
    return Math.max(bodyHeight, 1); // Minimum 1px height
  };

  const getCandleBodyY = (candle: CandlestickData): number => {
    const range = priceRange.max - priceRange.min;
    const maxPrice = Math.max(candle.open, candle.close);
    return ((priceRange.max - maxPrice) / range) * height;
  };

  const getCandleWickHeight = (candle: CandlestickData): number => {
    const range = priceRange.max - priceRange.min;
    return (candle.high - candle.low) / range * height;
  };

  const getCandleWickY = (candle: CandlestickData): number => {
    const range = priceRange.max - priceRange.min;
    return ((priceRange.max - candle.high) / range) * height;
  };

  const getVolumeHeight = (volume: number): number => {
    if (volumeRange.max === 0) return 0;
    return (volume / volumeRange.max) * VOLUME_HEIGHT;
  };

  const getVolumeY = (volume: number): number => {
    return VOLUME_HEIGHT - getVolumeHeight(volume);
  };

  if (loading) {
    return (
      <View style={[styles.container, { height, width }]}>
        <Text style={styles.loadingText}>Loading chart data...</Text>
      </View>
    );
  }

  if (data.length === 0) {
    return (
      <View style={[styles.container, { height, width }]}>
        <Text style={styles.noDataText}>
          {proModeService.isProModeEnabled() 
            ? 'No chart data available' 
            : 'Candlestick charts are available in PRO mode'
          }
        </Text>
      </View>
    );
  }

  const chartWidth = data.length * (CANDLE_WIDTH + CANDLE_SPACING);
  const totalHeight = showVolume ? height + VOLUME_HEIGHT : height;

  return (
    <View style={[styles.container, { height: totalHeight, width }]}>
      {/* Price Chart */}
      <View style={[styles.chartContainer, { height }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Svg width={chartWidth} height={height}>
            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => (
              <Line
                key={index}
                x1={0}
                y1={height * ratio}
                x2={chartWidth}
                y2={height * ratio}
                stroke="#E5E7EB"
                strokeWidth={1}
                strokeDasharray="2,2"
              />
            ))}

            {/* Candlesticks */}
            {data.map((candle, index) => {
              const x = index * (CANDLE_WIDTH + CANDLE_SPACING) + CANDLE_WIDTH / 2;
              const color = getCandleColor(candle);
              const bodyHeight = getCandleBodyHeight(candle);
              const bodyY = getCandleBodyY(candle);
              const wickHeight = getCandleWickHeight(candle);
              const wickY = getCandleWickY(candle);

              return (
                <g key={index}>
                  {/* Wick */}
                  <Line
                    x1={x}
                    y1={wickY}
                    x2={x}
                    y2={wickY + wickHeight}
                    stroke={color}
                    strokeWidth={1}
                  />
                  
                  {/* Body */}
                  <Rect
                    x={x - CANDLE_WIDTH / 2}
                    y={bodyY}
                    width={CANDLE_WIDTH}
                    height={bodyHeight}
                    fill={color}
                    stroke={color}
                    strokeWidth={1}
                  />
                </g>
              );
            })}
          </Svg>
        </ScrollView>

        {/* Price labels */}
        <View style={styles.priceLabels}>
          <Text style={styles.priceLabel}>{formatPrice(priceRange.max)}</Text>
          <Text style={styles.priceLabel}>{formatPrice((priceRange.max + priceRange.min) / 2)}</Text>
          <Text style={styles.priceLabel}>{formatPrice(priceRange.min)}</Text>
        </View>
      </View>

      {/* Volume Chart */}
      {showVolume && volumeData.length > 0 && (
        <View style={[styles.volumeContainer, { height: VOLUME_HEIGHT }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Svg width={chartWidth} height={VOLUME_HEIGHT}>
              {volumeData.map((vol, index) => {
                const x = index * (CANDLE_WIDTH + CANDLE_SPACING) + CANDLE_WIDTH / 2;
                const volumeHeight = getVolumeHeight(vol.volume);
                const volumeY = getVolumeY(vol.volume);
                const color = data[index]?.close >= data[index]?.open ? '#10B981' : '#EF4444';

                return (
                  <Rect
                    key={index}
                    x={x - CANDLE_WIDTH / 2}
                    y={volumeY}
                    width={CANDLE_WIDTH}
                    height={volumeHeight}
                    fill={color}
                    opacity={0.7}
                  />
                );
              })}
            </Svg>
          </ScrollView>
        </View>
      )}

      {/* Selected candle info */}
      {selectedCandle && (
        <View style={styles.candleInfo}>
          <Text style={styles.candleInfoText}>
            O: {formatPrice(selectedCandle.open)} | 
            H: {formatPrice(selectedCandle.high)} | 
            L: {formatPrice(selectedCandle.low)} | 
            C: {formatPrice(selectedCandle.close)}
          </Text>
          <Text style={styles.candleInfoText}>
            Volume: {formatVolume(selectedCandle.volume)}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartContainer: {
    position: 'relative',
  },
  volumeContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
  },
  priceLabels: {
    position: 'absolute',
    right: 0,
    top: 0,
    height: '100%',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  priceLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  candleInfo: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 8,
    borderRadius: 6,
  },
  candleInfoText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  loadingText: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 16,
    marginTop: 50,
  },
  noDataText: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 16,
    marginTop: 50,
  },
});

export default CandlestickChart;
