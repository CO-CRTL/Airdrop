import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SnekBurnDataService, { SnekBurnData } from '../services/SnekBurnDataService';

interface SnekBurnStatsCardProps {
  onPress?: () => void;
  showDetails?: boolean;
  style?: any;
}

const SnekBurnStatsCard: React.FC<SnekBurnStatsCardProps> = ({
  onPress,
  showDetails = true,
  style,
}) => {
  const [burnData, setBurnData] = useState<SnekBurnData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSnekBurnData();
  }, []);

  const loadSnekBurnData = async () => {
    try {
      setLoading(true);
      setError(null);

      const service = SnekBurnDataService.getInstance();
      const data = await service.getSnekBurnData();
      
      setBurnData(data);
    } catch (err) {
      console.error('Error loading SNEK burn data:', err);
      setError('Failed to load burn statistics');
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toLocaleString();
  };

  const formatPercentage = (percentage: number): string => {
    return `${percentage.toFixed(2)}%`;
  };

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      // Default action - show detailed stats
      Alert.alert(
        'SNEK Burn Statistics',
        `Platform SNEK Burned: ${burnData?.platformSnekBurned.toLocaleString() || 'N/A'}\n` +
        `Platform Py Burned: ${burnData?.platformPyBurned.toLocaleString() || 'N/A'}\n` +
        `Total SNEK Burned: ${burnData?.totalSnekBurned.toLocaleString() || 'N/A'}\n` +
        `Total SNEK Supply: ${burnData?.totalSnekSupply.toLocaleString() || 'N/A'}\n` +
        `Burn Percentage: ${burnData?.snekBurnPercentage.toFixed(2) || 'N/A'}%\n` +
        `Data Source: ${burnData?.dataSource || 'N/A'}\n` +
        `Last Updated: ${burnData?.lastUpdated ? new Date(burnData.lastUpdated).toLocaleString() : 'N/A'}`,
        [{ text: 'OK' }]
      );
    }
  };

  if (loading) {
    return (
      <TouchableOpacity style={[styles.container, style]} onPress={handlePress}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#F59E0B" />
          <Text style={styles.loadingText}>Loading burn stats...</Text>
        </View>
      </TouchableOpacity>
    );
  }

  if (error || !burnData) {
    return (
      <TouchableOpacity style={[styles.container, style]} onPress={handlePress}>
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={20} color="#EF4444" />
          <Text style={styles.errorText}>Failed to load stats</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity 
      style={[styles.container, style]} 
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons name="flame" size={20} color="#F59E0B" />
          <Text style={styles.title}>SNEK Burned</Text>
        </View>
        {onPress && (
          <Ionicons name="chevron-forward" size={16} color="#6B7280" />
        )}
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.mainStat}>
          <Text style={styles.burnAmount}>
            {formatNumber(burnData.totalSnekBurned)}
          </Text>
          <Text style={styles.burnLabel}>SNEK</Text>
        </View>

        {showDetails && (
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Platform SNEK:</Text>
              <Text style={styles.detailValue}>
                {formatNumber(burnData.platformSnekBurned)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Platform Py:</Text>
              <Text style={styles.detailValue}>
                {formatNumber(burnData.platformPyBurned)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Burn Rate:</Text>
              <Text style={styles.detailValue}>
                {formatPercentage(burnData.snekBurnPercentage)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Total Supply:</Text>
              <Text style={styles.detailValue}>
                {formatNumber(burnData.totalSnekSupply)}
              </Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <View style={styles.burnIndicator}>
          <View style={styles.burnBar}>
            <View 
              style={[
                styles.burnProgress, 
                { width: `${Math.min(burnData.snekBurnPercentage, 100)}%` }
              ]} 
            />
          </View>
          <Text style={styles.burnPercentageText}>
            {formatPercentage(burnData.snekBurnPercentage)} burned
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  errorText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#EF4444',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  statsContainer: {
    marginBottom: 16,
  },
  mainStat: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  burnAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#F59E0B',
  },
  burnLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  detailsContainer: {
    marginTop: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  footer: {
    marginTop: 8,
  },
  burnIndicator: {
    alignItems: 'center',
  },
  burnBar: {
    width: '100%',
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  burnProgress: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 3,
  },
  burnPercentageText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
});

export default SnekBurnStatsCard;
