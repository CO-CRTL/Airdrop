/**
 * CustomizedCoinDisplay - Renders coin data using user's customization settings
 * Integrates with CoinDetailScreen and MarketSection
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useAuth } from '../../context/UnifiedAuthContext';
import CoinMarketCustomizationService, {
  CoinCustomization,
  VisualizationType,
} from '../../services/CoinMarketCustomizationService';
import CustomPieChart from './CustomPieChart';
import AssetHeatmap from './AssetHeatmap';
import Coin3DModel from './Coin3DModel';
import CryptoChart from '../CryptoChart';
import CoinPriceDisplay from '../CoinPriceDisplay';

interface CustomizedCoinDisplayProps {
  coinId: string;
  coinSymbol: string;
  coinName: string;
  coinData: {
    price?: number;
    volume_24h?: number;
    market_cap?: number;
    price_change_24h?: number;
    price_change_7d?: number;
    price_change_1h?: number;
    high_24h?: number;
    low_24h?: number;
    circulating_supply?: number;
    total_supply?: number;
  };
  chartData?: Array<{ timestamp: number; price: number }>;
  onError?: (error: string) => void;
}

const CustomizedCoinDisplay: React.FC<CustomizedCoinDisplayProps> = ({
  coinId,
  coinSymbol,
  coinName,
  coinData,
  chartData,
  onError,
}) => {
  const { user } = useAuth();
  const [customization, setCustomization] = useState<CoinCustomization | null>(null);
  const [loading, setLoading] = useState(true);

  const service = CoinMarketCustomizationService.getInstance();

  useEffect(() => {
    loadCustomization();
  }, [coinId, user?.userId]);

  const loadCustomization = async () => {
    if (!user?.userId) {
      setLoading(false);
      return;
    }

    try {
      const custom = await service.getCoinCustomization(user.userId, coinId);
      setCustomization(custom);
    } catch (error) {
      console.error('Error loading customization:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#3154A5" />
      </View>
    );
  }

  // If no customization, use default line chart
  const visualizationType: VisualizationType = customization?.visualizationType || 'line_chart';
  const apiFields = customization?.apiFields || ['price', 'volume_24h', 'market_cap'];

  // Render based on visualization type
  switch (visualizationType) {
    case 'pie_chart':
      return (
        <View style={styles.container}>
          <CustomPieChart
            data={apiFields
              .filter((field) => coinData[field] != null)
              .map((field, index) => ({
                field,
                value: coinData[field] || 0,
                color: ['#3154A5', '#10B981', '#F59E0B', '#EC4899', '#6366F1', '#22D3EE', '#84CC16'][index % 7],
                label: field.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
              }))}
            showPercentages={customization?.pieChartConfig?.showPercentages ?? true}
            showLabels={customization?.pieChartConfig?.showLabels ?? true}
            startAngle={customization?.pieChartConfig?.startAngle ?? 0}
          />
        </View>
      );

    case '3d_model':
      return (
        <View style={styles.container}>
          <Coin3DModel
            coinSymbol={coinSymbol}
            coinName={coinName}
            modelUrl={customization?.model3DConfig?.modelUrl}
            rotationSpeed={customization?.model3DConfig?.rotationSpeed ?? 0.5}
            cameraDistance={customization?.model3DConfig?.cameraDistance ?? 5}
            onError={onError}
          />
        </View>
      );

    case 'heatmap':
      // For single coin heatmap, show multiple fields
      return (
        <View style={styles.container}>
          <AssetHeatmap
            assets={[
              {
                coinId,
                coinSymbol,
                values: {
                  price: coinData.price || 0,
                  volume_24h: coinData.volume_24h || 0,
                  market_cap: coinData.market_cap || 0,
                  price_change_24h: coinData.price_change_24h || 0,
                  price_change_7d: coinData.price_change_7d || 0,
                  price_change_1h: coinData.price_change_1h || 0,
                  high_24h: coinData.high_24h || 0,
                  low_24h: coinData.low_24h || 0,
                  circulating_supply: coinData.circulating_supply || 0,
                  total_supply: coinData.total_supply || 0,
                },
              },
            ]}
            field={apiFields[0] || 'price'}
            colorScale={customization?.heatmapConfig?.colorScale ?? 'linear'}
            minColor={customization?.heatmapConfig?.minColor ?? '#10B981'}
            maxColor={customization?.heatmapConfig?.maxColor ?? '#EF4444'}
          />
        </View>
      );

    case 'line_chart':
    case 'area_chart':
    case 'candlestick':
    default:
      // Use existing chart components with customization
      if (chartData && chartData.length > 0) {
        return (
          <View style={styles.container}>
            <CryptoChart
              data={chartData.map((point) => ({
                timestamp: point.timestamp,
                price: point.price,
              }))}
              width={undefined}
              height={280}
              color={customization?.customColors?.primary || '#3154A5'}
              showGradient={visualizationType === 'area_chart'}
              showDots={customization?.chartConfig?.showLabels ?? true}
              interactive={true}
            />
          </View>
        );
      }
      return (
        <View style={styles.container}>
          <CoinPriceDisplay
            symbol={coinSymbol}
            showChart={true}
          />
        </View>
      );
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
});

export default CustomizedCoinDisplay;

