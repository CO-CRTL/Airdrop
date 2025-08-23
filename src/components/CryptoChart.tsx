import React, { useState } from 'react';
import { View, Text, StyleSheet, Dimensions, PanResponder } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Line, Text as SvgText } from 'react-native-svg';

interface ChartDataPoint {
  timestamp: number;
  price: number;
}

interface CryptoChartProps {
  data: ChartDataPoint[];
  width?: number;
  height?: number;
  color?: string;
  showGradient?: boolean;
  showDots?: boolean;
  interactive?: boolean;
}

const CryptoChart: React.FC<CryptoChartProps> = ({
  data,
  width = Dimensions.get('window').width - 64,
  height = 280,
  color = '#3154A5',
  showGradient = true,
  showDots = false,
  interactive = true,
}) => {
  const [touchX, setTouchX] = useState<number | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<ChartDataPoint | null>(null);

  if (!data || data.length < 2) {
    return (
      <View style={[styles.container, { width, height }]}>
        <Text style={styles.noDataText}>No chart data available</Text>
      </View>
    );
  }

  // Calculate min and max values for scaling
  const prices = data.map(point => point.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice;
  
  // Chart layout constants
  const leftPadding = 60; // Space for price labels
  const rightPadding = 20;
  const topPadding = 30;
  const bottomPadding = 40; // Space for time labels
  
  const chartWidth = width - leftPadding - rightPadding;
  const chartHeight = height - topPadding - bottomPadding;

  // Format price for display
  const formatPrice = (price: number): string => {
    if (price < 0.01) {
      return `$${price.toFixed(6)}`;
    } else if (price < 1) {
      return `$${price.toFixed(4)}`;
    } else if (price < 100) {
      return `$${price.toFixed(2)}`;
    } else {
      return `$${price.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    }
  };

  // Format time for display based on windows (days)
  const formatTime = (timestamp: number, isDetailed: boolean = false): string => {
    const date = new Date(timestamp);
    if (isDetailed) {
      return date.toLocaleString('en-US', {
        timeZone: 'UTC',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
      });
    } else {
      // Show day-based labels for axis
      return date.toLocaleDateString('en-US', {
        timeZone: 'UTC',
        month: 'short',
        day: 'numeric'
      });
    }
  };

  // Calculate point positions
  const getPointPosition = (point: ChartDataPoint, index: number) => {
    const x = (index / (data.length - 1)) * chartWidth + leftPadding;
    const y = topPadding + (1 - (point.price - minPrice) / priceRange) * chartHeight;
    return { x, y };
  };

  // Create path for the line chart
  const createPath = () => {
    if (data.length === 0) return '';

    const points = data.map((point, index) => {
      const pos = getPointPosition(point, index);
      return `${pos.x},${pos.y}`;
    });

    return `M${points.join(' L')}`;
  };

  // Create area path for gradient fill
  const createAreaPath = () => {
    if (data.length === 0) return '';

    const points = data.map((point, index) => getPointPosition(point, index));

    const pathData = points.reduce((path, point, index) => {
      if (index === 0) {
        return `M${point.x},${height - bottomPadding} L${point.x},${point.y}`;
      }
      return `${path} L${point.x},${point.y}`;
    }, '');

    return `${pathData} L${points[points.length - 1].x},${height - bottomPadding} Z`;
  };

  // Create PanResponder for touch interaction
  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: () => interactive,
    onPanResponderGrant: (evt) => {
      if (!interactive) return;
      
      const { locationX } = evt.nativeEvent;
      const adjustedX = locationX - leftPadding;
      
      if (adjustedX >= 0 && adjustedX <= chartWidth) {
        const dataIndex = Math.round((adjustedX / chartWidth) * (data.length - 1));
        const clampedIndex = Math.max(0, Math.min(dataIndex, data.length - 1));
        
        setTouchX(locationX);
        setSelectedPoint(data[clampedIndex]);
      }
    },
    onPanResponderMove: (evt) => {
      if (!interactive) return;
      
      const { locationX } = evt.nativeEvent;
      const adjustedX = locationX - leftPadding;
      
      if (adjustedX >= 0 && adjustedX <= chartWidth) {
        const dataIndex = Math.round((adjustedX / chartWidth) * (data.length - 1));
        const clampedIndex = Math.max(0, Math.min(dataIndex, data.length - 1));
        
        setTouchX(locationX);
        setSelectedPoint(data[clampedIndex]);
      }
    },
    onPanResponderRelease: () => {
      if (!interactive) return;
      // Keep the selected point visible for a moment
      setTimeout(() => {
        setTouchX(null);
        setSelectedPoint(null);
      }, 2000);
    },
  });

  const linePath = createPath();
  const areaPath = createAreaPath();

  // Determine if price is going up or down for color
  const isPositive = data[data.length - 1].price >= data[0].price;
  const chartColor = isPositive ? '#16A34A' : '#DC2626';
  const gradientColor = color || chartColor;

  // Y-axis price labels (5 levels)
  const priceLabels = [];
  for (let i = 0; i <= 4; i++) {
    const price = minPrice + (priceRange * i / 4);
    const y = height - bottomPadding - (i / 4 * chartHeight);
    priceLabels.push({ price, y });
  }

  // X-axis time labels (show evenly spaced days)
  const timeLabels = [];
  const startTime = data[0].timestamp;
  const endTime = data[data.length - 1].timestamp;
  const timeRange = endTime - startTime;
  
  // Create 5 evenly spaced time points
  for (let i = 0; i <= 4; i++) {
    const timestamp = startTime + (i / 4) * timeRange;
    const x = leftPadding + (i / 4 * chartWidth);
    timeLabels.push({ timestamp, x });
  }

  return (
    <View style={[styles.container, { width, height }]}>
      <View style={{ width, height }} {...panResponder.panHandlers}>
        <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor={gradientColor} stopOpacity="0.3" />
                <Stop offset="100%" stopColor={gradientColor} stopOpacity="0.05" />
              </LinearGradient>
            </Defs>
            
            {/* Grid lines */}
            {priceLabels.map((label, index) => (
              <Line
                key={`grid-h-${index}`}
                x1={leftPadding}
                y1={label.y}
                x2={width - rightPadding}
                y2={label.y}
                stroke="#E5E7EB"
                strokeWidth="0.5"
                strokeDasharray="2,2"
              />
            ))}

            {timeLabels.map((label, index) => (
              <Line
                key={`grid-v-${index}`}
                x1={label.x}
                y1={topPadding}
                x2={label.x}
                y2={height - bottomPadding}
                stroke="#E5E7EB"
                strokeWidth="0.5"
                strokeDasharray="2,2"
              />
            ))}
            
            {/* Gradient area fill */}
            {showGradient && (
              <Path
                d={areaPath}
                fill="url(#gradient)"
              />
            )}
            
            {/* Main line */}
            <Path
              d={linePath}
              stroke={gradientColor}
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Crosshair lines when touching */}
            {touchX !== null && selectedPoint && (
              <>
                <Line
                  x1={touchX}
                  y1={topPadding}
                  x2={touchX}
                  y2={height - bottomPadding}
                  stroke="#666"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
                {(() => {
                  const selectedIndex = data.findIndex(p => p === selectedPoint);
                  const pos = getPointPosition(selectedPoint, selectedIndex);
                  return (
                    <>
                      <Line
                        x1={leftPadding}
                        y1={pos.y}
                        x2={width - rightPadding}
                        y2={pos.y}
                        stroke="#666"
                        strokeWidth="1"
                        strokeDasharray="3,3"
                      />
                      <Circle
                        cx={pos.x}
                        cy={pos.y}
                        r="5"
                        fill={gradientColor}
                        stroke="#FFFFFF"
                        strokeWidth="3"
                      />
                    </>
                  );
                })()}
              </>
            )}
            
            {/* Y-axis price labels */}
            {priceLabels.map((label, index) => (
              <SvgText
                key={`price-${index}`}
                x={leftPadding - 10}
                y={label.y + 4}
                fontSize="11"
                fill="#6B7280"
                textAnchor="end"
              >
                {formatPrice(label.price)}
              </SvgText>
            ))}

            {/* X-axis time labels */}
            {timeLabels.map((label, index) => (
              <SvgText
                key={`time-${index}`}
                x={label.x}
                y={height - bottomPadding + 20}
                fontSize="11"
                fill="#6B7280"
                textAnchor="middle"
              >
                {formatTime(label.timestamp)}
              </SvgText>
            ))}
          </Svg>

        {/* Tooltip overlay */}
        {selectedPoint && touchX !== null && (
          <View style={[styles.tooltip, { left: Math.min(touchX - 60, width - 130) }]}>
            <Text style={styles.tooltipPrice}>{formatPrice(selectedPoint.price)}</Text>
            <Text style={styles.tooltipTime}>{formatTime(selectedPoint.timestamp, true)}</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDataText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  tooltip: {
    position: 'absolute',
    top: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 120,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  tooltipPrice: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  tooltipTime: {
    color: '#CCCCCC',
    fontSize: 12,
    textAlign: 'center',
  },
});

export default CryptoChart;
