import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TapToolsAsset } from '../../services/TapToolsService';

interface CoinCardProps {
  asset: TapToolsAsset;
  onPress: (asset: TapToolsAsset) => void;
}

const CoinCard: React.FC<CoinCardProps> = ({ asset, onPress }) => {
  const change = typeof asset.priceChange24h === 'number' ? asset.priceChange24h : 0;
  const changeColor = change > 0 ? '#10B981' : change < 0 ? '#EF4444' : '#6B7280';

  return (
    <TouchableOpacity style={styles.container} onPress={() => onPress(asset)}>
      <View style={styles.left}>
        {asset.image ? (
          <Image source={{ uri: asset.image }} style={styles.icon} />
        ) : (
          <View style={styles.iconPlaceholder}>
            <Ionicons name="diamond" size={16} color="#6B7280" />
          </View>
        )}
        <View>
          <Text style={styles.name}>{asset.name}</Text>
          <Text style={styles.symbol}>{asset.symbol}</Text>
        </View>
      </View>

      <View style={styles.right}>
        <Text style={styles.price}>{formatPrice(asset.price)}</Text>
        <Text style={[styles.change, { color: changeColor }]}>
          {formatChange(change)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

function formatPrice(v?: number) {
  const n = typeof v === 'number' ? v : 0;
  if (n < 0.01) return `$${n.toFixed(6)}`;
  if (n < 1) return `$${n.toFixed(4)}`;
  if (n < 100) return `$${n.toFixed(2)}`;
  return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function formatChange(v?: number) {
  const n = typeof v === 'number' ? v : 0;
  const sign = n >= 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}%`;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12 as any,
  },
  right: {
    alignItems: 'flex-end',
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 10,
  },
  iconPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  symbol: {
    fontSize: 12,
    color: '#6B7280',
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  change: {
    fontSize: 12,
    marginTop: 2,
  },
});

export default CoinCard;

