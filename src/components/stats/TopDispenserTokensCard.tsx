import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import type { DispenserToken, TimePeriod } from '../../services/DispenserTokensService';

interface TopDispenserTokensCardProps {
  tokens: DispenserToken[];
  timePeriod: TimePeriod;
  onTimePeriodChange: (period: TimePeriod) => void;
  isLoading?: boolean;
}

const TopDispenserTokensCard: React.FC<TopDispenserTokensCardProps> = ({
  tokens,
  timePeriod,
  onTimePeriodChange,
  isLoading = false,
}) => {
  const timePeriods: { key: TimePeriod; label: string }[] = [
    { key: '1D', label: '1D' },
    { key: '7D', label: '7D' },
    { key: '1M', label: '1M' },
    { key: 'ALL', label: 'ALL' },
  ];

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const formatPercentage = (num: number): string => {
    return `${num.toFixed(1)}%`;
  };

  const getChangeColor = (change: number): string => {
    if (change > 0) return '#10B981';
    if (change < 0) return '#EF4444';
    return '#6B7280';
  };

  const getChangeIcon = (change: number): string => {
    if (change > 0) return 'trending-up';
    if (change < 0) return 'trending-down';
    return 'remove';
  };

  if (isLoading) {
    return (
      <Card title="Top Dispenser Tokens">
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading dispenser tokens...</Text>
        </View>
      </Card>
    );
  }

  return (
    <Card title="Top Dispenser Tokens">
      <View style={styles.container}>
        {/* Time period selector */}
        <View style={styles.timePeriodSelector}>
          {timePeriods.map((period) => (
            <TouchableOpacity
              key={period.key}
              style={[
                styles.timePeriodButton,
                timePeriod === period.key && styles.timePeriodButtonActive
              ]}
              onPress={() => onTimePeriodChange(period.key)}
            >
              <Text style={[
                styles.timePeriodButtonText,
                timePeriod === period.key && styles.timePeriodButtonTextActive
              ]}>
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tokens list */}
        <ScrollView 
          style={styles.tokensList}
          showsVerticalScrollIndicator={false}
        >
          {tokens.map((token, index) => (
            <View key={token.id} style={styles.tokenItem}>
              <View style={styles.tokenInfo}>
                <View style={styles.tokenRank}>
                  <Text style={styles.rankText}>#{index + 1}</Text>
                </View>
                
                {token.tokenImage ? (
                  <Image source={{ uri: token.tokenImage }} style={styles.tokenImage} />
                ) : (
                  <View style={styles.tokenImagePlaceholder}>
                    <Ionicons name="diamond" size={20} color="#6B7280" />
                  </View>
                )}
                
                <View style={styles.tokenDetails}>
                  <Text style={styles.tokenName}>{token.name}</Text>
                  <Text style={styles.tokenSymbol}>{token.symbol}</Text>
                </View>
              </View>

              <View style={styles.tokenStats}>
                <View style={styles.tokenAmountContainer}>
                  <Text style={styles.tokenAmount}>
                    {formatNumber(token.amount)} {token.symbol}
                  </Text>
                  <Text style={styles.tokenAdaValue}>
                    ₳{token.adaValue.toFixed(4)}
                  </Text>
                </View>
                <Text style={styles.tokenPercentage}>
                  {formatPercentage(token.percentage)}
                </Text>
                <View style={styles.changeContainer}>
                  <Ionicons
                    name={getChangeIcon(token.change24h) as any}
                    size={12}
                    color={getChangeColor(token.change24h)}
                  />
                  <Text style={[
                    styles.changeText,
                    { color: getChangeColor(token.change24h) }
                  ]}>
                    {Math.abs(token.change24h).toFixed(1)}%
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>

        {tokens.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="diamond-outline" size={48} color="#6B7280" />
            <Text style={styles.emptyText}>No dispenser tokens found</Text>
          </View>
        )}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    // Container styles
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  timePeriodSelector: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  timePeriodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  timePeriodButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  timePeriodButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  timePeriodButtonTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  tokensList: {
    maxHeight: 300,
  },
  tokenItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tokenInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tokenRank: {
    width: 24,
    alignItems: 'center',
    marginRight: 8,
  },
  rankText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  tokenImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
  },
  tokenImagePlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  tokenDetails: {
    flex: 1,
  },
  tokenName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  tokenSymbol: {
    fontSize: 12,
    color: '#6B7280',
  },
  tokenStats: {
    alignItems: 'flex-end',
  },
  tokenAmountContainer: {
    alignItems: 'flex-end',
    marginBottom: 2,
  },
  tokenAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  tokenAdaValue: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  tokenPercentage: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  changeText: {
    fontSize: 11,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
});

export default TopDispenserTokensCard;
