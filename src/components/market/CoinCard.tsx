import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface CoinCardProps {
  asset: any;
  onPress: (asset: any) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (coinId: string) => void;
  showCOStats?: boolean;
  currentTab?: 'all' | 'cnas' | 'co';
}

const CoinCard: React.FC<CoinCardProps> = ({ 
  asset, 
  onPress, 
  isFavorite = false,
  onToggleFavorite,
  showCOStats = false,
  currentTab = 'all'
}) => {
  const change1h = typeof asset.priceChange1h === 'number' ? asset.priceChange1h : 0;
  const change24h = typeof asset.priceChange24h === 'number' ? asset.priceChange24h : 0;
  const change7d = typeof asset.priceChange7d === 'number' ? asset.priceChange7d : 0;
  const changeWindow = typeof asset.priceChangeWindow === 'number' ? asset.priceChangeWindow : change24h;

  const getChangeColor = (val: number) => val > 0 ? '#10B981' : val < 0 ? '#EF4444' : '#6B7280';

  const handleFavoritePress = (e: any) => {
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(asset.id);
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={() => onPress(asset)}>
      {/* Left: Star + Rank + Icon + Name */}
      <View style={styles.leftSection}>
        <TouchableOpacity onPress={handleFavoritePress} style={styles.starButton}>
          <Ionicons 
            name={isFavorite ? "star" : "star-outline"} 
            size={18} 
            color={isFavorite ? "#F59E0B" : "#D1D5DB"} 
          />
        </TouchableOpacity>
        
        {asset.rank && (
          <Text style={styles.rank}>#{asset.rank}</Text>
        )}

        {asset.image ? (
          <Image source={{ uri: asset.image }} style={styles.icon} />
        ) : (
          <View style={styles.iconPlaceholder}>
            <Ionicons name="diamond" size={16} color="#6B7280" />
          </View>
        )}
        
        <View style={styles.coinInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>{asset.name}</Text>
            {asset.isBeingDispensed && (
              <Ionicons name="chatbubble" size={12} color="#10B981" style={styles.chatIcon} />
            )}
            {asset.chatUnlocked && !asset.isBeingDispensed && (
              <Ionicons name="chatbubble-outline" size={12} color="#6B7280" style={styles.chatIcon} />
            )}
          </View>
          <Text style={styles.symbol}>{asset.symbol}</Text>
        </View>
      </View>

      {/* Price */}
      <View style={styles.priceSection}>
        <Text style={styles.price}>{formatPrice(asset.price)}</Text>
      </View>

      {/* Time Period Changes */}
      <View style={styles.changeSection}>
        <Text style={[styles.changeText, { color: getChangeColor(change1h) }]}>
          {formatChangeWithIcon(change1h)}
        </Text>
      </View>

      <View style={styles.changeSection}>
        <Text style={[styles.changeText, { color: getChangeColor(changeWindow) }]}>
          {formatChangeWithIcon(changeWindow)}
        </Text>
      </View>

      <View style={styles.changeSection}>
        <Text style={[styles.changeText, { color: getChangeColor(change7d) }]}>
          {formatChangeWithIcon(change7d)}
        </Text>
      </View>

      {/* 24h Volume */}
      <View style={styles.volumeSection}>
        <Text style={styles.volumeText}>{formatVolume(asset.volume24h || 0)}</Text>
      </View>

      {/* Market Cap */}
      <View style={styles.marketCapSection}>
        <Text style={styles.marketCapText}>{formatVolume(asset.marketCap || 0)}</Text>
      </View>

      {/* CO Stats Row (if applicable) */}
      {showCOStats && (
        <View style={styles.coStatsContainer}>
          <View style={styles.coStat}>
            <Ionicons name="people-outline" size={10} color="#6B7280" />
            <Text style={styles.coStatText}>{formatNumber(asset.holdersDispensed || 0)}</Text>
          </View>
          <View style={styles.coStat}>
            <Text style={styles.coStatLabel}>₳{formatADA(asset.adaValueAirdrop || 0)}</Text>
          </View>
          <View style={styles.coStat}>
            <Text style={styles.coStatLabel}>₳{formatADA(asset.adaValueClaimed || 0)}</Text>
          </View>
        </View>
      )}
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

function formatChangeWithIcon(v: number) {
  const n = typeof v === 'number' ? v : 0;
  const icon = n > 0 ? '▲' : n < 0 ? '▼' : '';
  return `${icon} ${Math.abs(n).toFixed(1)}%`;
}

function formatVolume(v: number) {
  if (v >= 1000000000) return `$${(v / 1000000000).toFixed(2)}B`;
  if (v >= 1000000) return `$${(v / 1000000).toFixed(2)}M`;
  if (v >= 1000) return `$${(v / 1000).toFixed(2)}K`;
  return `$${v.toFixed(2)}`;
}

function formatNumber(v: number) {
  if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
  return v.toString();
}

function formatADA(v: number) {
  if (v >= 1000000) return `${(v / 1000000).toFixed(2)}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(2)}K`;
  return v.toFixed(2);
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8 as any,
    flex: 2,
    minWidth: 180,
  },
  starButton: {
    padding: 4,
  },
  rank: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    minWidth: 30,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  iconPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4 as any,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  chatIcon: {
    marginLeft: 2,
  },
  symbol: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  priceSection: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 90,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  changeSection: {
    flex: 0.8,
    alignItems: 'flex-end',
    minWidth: 70,
  },
  changeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  volumeSection: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 100,
  },
  volumeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  marketCapSection: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 120,
  },
  marketCapText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  coStatsContainer: {
    position: 'absolute',
    bottom: 4,
    left: 50,
    flexDirection: 'row',
    gap: 8 as any,
  },
  coStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3 as any,
  },
  coStatLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#6B7280',
  },
  coStatText: {
    fontSize: 9,
    color: '#111827',
    fontWeight: '600',
  },
});

export default CoinCard;

