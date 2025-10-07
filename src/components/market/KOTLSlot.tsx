import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import TickerService from '../../services/TickerService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface KOTLSlotProps {
  coinType: string;
  onPress?: () => void;
}

const KOTLSlot: React.FC<KOTLSlotProps> = ({ coinType, onPress }) => {
  const { isAuthenticated, user } = useAuth();
  const [kotlData, setKotlData] = useState<{ userId: string; tickers: number } | null>(null);
  const [userTickers, setUserTickers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isTicked, setIsTicked] = useState(false);

  useEffect(() => {
    loadKOTLData();
  }, [coinType, isAuthenticated]);

  const loadKOTLData = async () => {
    setLoading(true);
    try {
      const tickerService = TickerService.getInstance();
      
      // Get KOTL for this coin type
      const kotl = await tickerService.getKOTLForType(coinType);
      setKotlData(kotl);

      // Get user's tickers for this type if authenticated
      if (isAuthenticated && user?.userId) {
        const tickers = await tickerService.getTickersToday(user.userId, coinType);
        setUserTickers(tickers);
      }
    } catch (error) {
      console.error('Error loading KOTL data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTickerPress = async () => {
    if (!isAuthenticated || !user?.userId || isTicked) return;

    try {
      const tickerService = TickerService.getInstance();
      await tickerService.addTicker(user.userId, coinType);
      
      setIsTicked(true);
      setUserTickers(prev => prev + 1);
      
      // Reload KOTL data to see if user became KOTL
      setTimeout(() => {
        loadKOTLData();
      }, 1000);
    } catch (error) {
      console.error('Error adding ticker:', error);
    }
  };

  const getCoinTypeDisplayName = (type: string) => {
    switch (type) {
      case 'meme': return 'Meme';
      case 'defi': return 'DeFi';
      case 'nft': return 'NFT';
      case 'gaming': return 'Gaming';
      default: return type.toUpperCase();
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#3154A5" />
          <Text style={styles.loadingText}>Loading KOTL...</Text>
        </View>
      </View>
    );
  }

  if (!kotlData) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="trophy-outline" size={24} color="#D1D5DB" />
          <Text style={styles.emptyText}>No KOTL yet</Text>
          <Text style={styles.emptySubtext}>Be the first to tick a {getCoinTypeDisplayName(coinType)} coin!</Text>
        </View>
      </View>
    );
  }

  const isUserKOTL = isAuthenticated && user?.userId === kotlData.userId;

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.8}>
      <LinearGradient
        colors={['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientContainer}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.crownContainer}>
              <Ionicons name="trophy" size={20} color="#FFD700" />
            </View>
            <Text style={styles.kotlText}>KOTL</Text>
            <Text style={styles.coinTypeText}>{getCoinTypeDisplayName(coinType)}</Text>
          </View>
          
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Tickers Today</Text>
              <Text style={styles.statValue}>{kotlData.tickers}</Text>
            </View>
            
            {isAuthenticated && (
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Your Tickers</Text>
                <Text style={styles.statValue}>{userTickers}</Text>
              </View>
            )}
          </View>

          {isAuthenticated && !isTicked && (
            <TouchableOpacity 
              style={styles.tickerButton} 
              onPress={handleTickerPress}
              activeOpacity={0.7}
            >
              <Ionicons name="heart" size={16} color="#fff" />
              <Text style={styles.tickerButtonText}>Ticker</Text>
            </TouchableOpacity>
          )}

          {isTicked && (
            <View style={styles.tickedContainer}>
              <Ionicons name="heart" size={16} color="#FF6B6B" />
              <Text style={styles.tickedText}>Ticked!</Text>
            </View>
          )}

          {isUserKOTL && (
            <View style={styles.kotlBadge}>
              <Text style={styles.kotlBadgeText}>YOU'RE KOTL! 👑</Text>
            </View>
          )}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  gradientContainer: {
    padding: 16,
  },
  content: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    padding: 12,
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
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  crownContainer: {
    marginRight: 8,
  },
  kotlText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
    marginRight: 8,
  },
  coinTypeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  tickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    marginTop: 4,
  },
  tickerButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  tickedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  tickedText: {
    color: '#FF6B6B',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  kotlBadge: {
    backgroundColor: '#FFD700',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    marginTop: 8,
    alignItems: 'center',
  },
  kotlBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1F2937',
  },
});

export default KOTLSlot;
