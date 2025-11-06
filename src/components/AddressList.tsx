import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import AnalyticsService, { AddressInfo } from '../services/AnalyticsService';

interface AddressListProps {
  addresses: AddressInfo[];
  onAddressPress?: (address: AddressInfo) => void;
  onRefresh?: () => Promise<void>;
}

const AddressList: React.FC<AddressListProps> = ({
  addresses,
  onAddressPress,
  onRefresh,
}) => {
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (onRefresh) {
      await onRefresh();
    }
    setRefreshing(false);
  };

  const formatAddress = (address: string) => {
    if (address.length <= 12) return address;
    return `${address.slice(0, 6)}...${address.slice(-6)}`;
  };

  const formatValue = (valueUSD?: number) => {
    if (!valueUSD) return '$0.00';
    if (valueUSD < 0.01) return '<$0.01';
    if (valueUSD < 1000) return `$${valueUSD.toFixed(2)}`;
    if (valueUSD < 1000000) return `$${(valueUSD / 1000).toFixed(2)}K`;
    return `$${(valueUSD / 1000000).toFixed(2)}M`;
  };

  const getChainIcon = (chain: string) => {
    switch (chain.toLowerCase()) {
      case 'cardano':
        return 'logo-bitcoin';
      case 'ethereum':
        return 'logo-ethereum';
      case 'bitcoin':
        return 'logo-bitcoin';
      case 'solana':
        return 'wallet';
      default:
        return 'wallet';
    }
  };

  const renderAddress = ({ item }: { item: AddressInfo }) => (
    <TouchableOpacity
      style={[
        styles.addressCard,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}
      onPress={() => onAddressPress?.(item)}
      activeOpacity={0.7}
    >
      <View style={styles.addressHeader}>
        <View style={styles.addressInfo}>
          <Ionicons
            name={getChainIcon(item.chain)}
            size={24}
            color={theme.colors.primary}
          />
          <View style={styles.addressDetails}>
            <View style={styles.addressRow}>
              <Text style={[styles.addressText, { color: theme.colors.text }]}>
                {formatAddress(item.address)}
              </Text>
              {item.adaHandle && (
                <View style={[styles.handleBadge, { backgroundColor: theme.colors.primary + '20' }]}>
                  <Text style={[styles.handleText, { color: theme.colors.primary }]}>
                    ${item.adaHandle}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.chainRow}>
              <Text style={[styles.chainText, { color: theme.colors.textSecondary }]}>
                {item.chain.toUpperCase()}
              </Text>
              {item.isActive && (
                <View style={[styles.activeBadge, { backgroundColor: theme.colors.success + '20' }]}>
                  <View style={[styles.activeDot, { backgroundColor: theme.colors.success }]} />
                  <Text style={[styles.activeText, { color: theme.colors.success }]}>
                    Active
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
        <View style={styles.valueContainer}>
          <Text style={[styles.valueText, { color: theme.colors.text }]}>
            {formatValue(item.balance.totalUSD)}
          </Text>
          <Text style={[styles.nativeText, { color: theme.colors.textSecondary }]}>
            {item.balance.native} {item.chain === 'cardano' ? 'ADA' : item.chain === 'ethereum' ? 'ETH' : item.chain.toUpperCase()}
          </Text>
        </View>
      </View>

      {item.balance.tokens.length > 0 && (
        <View style={styles.tokensContainer}>
          <Text style={[styles.tokensLabel, { color: theme.colors.textSecondary }]}>
            {item.balance.tokens.length} token{item.balance.tokens.length !== 1 ? 's' : ''}
          </Text>
          <View style={styles.tokensList}>
            {item.balance.tokens.slice(0, 3).map((token, index) => (
              <View
                key={index}
                style={[styles.tokenBadge, { backgroundColor: theme.colors.primary + '10' }]}
              >
                <Text style={[styles.tokenText, { color: theme.colors.primary }]}>
                  {token.symbol}
                </Text>
              </View>
            ))}
            {item.balance.tokens.length > 3 && (
              <Text style={[styles.moreTokensText, { color: theme.colors.textSecondary }]}>
                +{item.balance.tokens.length - 3} more
              </Text>
            )}
          </View>
        </View>
      )}

      {item.lastActivity && (
        <Text style={[styles.lastActivityText, { color: theme.colors.textSecondary }]}>
          Last activity: {new Date(item.lastActivity).toLocaleDateString()}
        </Text>
      )}
    </TouchableOpacity>
  );

  if (addresses.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="wallet-outline" size={64} color={theme.colors.textSecondary} />
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          No addresses found
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={addresses}
      renderItem={renderAddress}
      keyExtractor={(item, index) => `${item.address}-${item.chain}-${index}`}
      contentContainerStyle={styles.listContainer}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.primary}
        />
      }
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        addresses.length > 0 ? (
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
              {addresses.length} address{addresses.length !== 1 ? 'es' : ''}
            </Text>
          </View>
        ) : null
      }
    />
  );
};

const styles = StyleSheet.create({
  listContainer: {
    padding: 16,
  },
  addressCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  addressInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  addressDetails: {
    flex: 1,
    marginLeft: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  handleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  handleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chainText: {
    fontSize: 12,
    textTransform: 'uppercase',
    marginRight: 8,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  activeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  valueContainer: {
    alignItems: 'flex-end',
  },
  valueText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  nativeText: {
    fontSize: 12,
  },
  tokensContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  tokensLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  tokensList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  tokenBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 6,
    marginBottom: 4,
  },
  tokenText: {
    fontSize: 11,
    fontWeight: '600',
  },
  moreTokensText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  lastActivityText: {
    fontSize: 10,
    marginTop: 8,
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
  },
});

export default AddressList;

