import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import TickerService from '../../services/TickerService';
import MiningSystemService from '../../services/MiningSystemService';
import SwapButton from '../SwapButton';
import { formatTrophyCount } from '../../utils/trophyFormatting';
import TrophyNFTService from '../../services/TrophyNFTService';
import FearGreedIndexService, { type FearGreedValue, type MarketClass } from '../../services/FearGreedIndexService';
import FearGreedBadge from './FearGreedBadge';
import CopyTradingService from '../../services/CopyTradingService';

interface CoinCardProps {
  asset: any;
  onPress: (asset: any) => void;
  isFavorite?: boolean;
  onToggleFavorite: (coinId: string) => void;
  showCOStats?: boolean;
  currentTab?: 'all' | 'co' | 'py' | 'fun' | 'stocks';
  // Validator stats (for coins that require validators)
  validatorStats?: {
    qp?: number; // Quality points
    nativeTokens?: number;
    hashrate?: number;
    mempool?: number;
    validatedBlocks?: number;
    pools?: number;
  };
}

const CoinCard: React.FC<CoinCardProps> = ({ 
  asset, 
  onPress, 
  isFavorite = false,
  onToggleFavorite,
  showCOStats = false,
  currentTab = 'all',
  validatorStats
}) => {
  const { isAuthenticated, user } = useAuth();
  const [isTicked, setIsTicked] = useState(false);
  const [tickerCount, setTickerCount] = useState(0);
  const [isTicking, setIsTicking] = useState(false);
  const [trophyCount, setTrophyCount] = useState(0);
  const [fearGreed, setFearGreed] = useState<FearGreedValue | null>(null);
  const [hasAirdrop, setHasAirdrop] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copySettings, setCopySettings] = useState<any>(null);
  const fearGreedService = FearGreedIndexService.getInstance();
  const copyTradingService = CopyTradingService.getInstance();

  const change1h = typeof asset.priceChange1h === 'number' ? asset.priceChange1h : 0;
  const change24h = typeof asset.priceChange24h === 'number' ? asset.priceChange24h : 0;
  const change7d = typeof asset.priceChange7d === 'number' ? asset.priceChange7d : 0;
  const change1D = typeof asset.priceChange1D === 'number' ? asset.priceChange1D : change24h;

  const getChangeColor = (val: number) => val > 0 ? '#10B981' : val < 0 ? '#EF4444' : '#6B7280';

  const getCoinTypeFromTab = (tab: string) => {
    switch (tab) {
      case 'co': return 'defi';
      case 'py': return 'gaming';
      case 'fun': return 'meme';
      default: return 'all';
    }
  };

  useEffect(() => {
    if (isAuthenticated && user?.userId && currentTab !== 'all') {
      loadTickerData();
    }
    loadTrophyCount();
    loadFearGreed();
    loadAirdropStatus();
    if ((currentTab === 'co' || currentTab === 'py') && isAuthenticated && user?.userId) {
      loadCopyTradingStatus();
    }
  }, [isAuthenticated, user?.userId, currentTab, asset]);

  const loadCopyTradingStatus = async () => {
    try {
      if (!user?.userId) return;
      const settings = await copyTradingService.getCopySettings(user.userId);
      setCopySettings(settings);
      setIsCopying(!!settings);
    } catch (error) {
      console.error('Error loading copy trading status:', error);
    }
  };

  const handleCopyTrading = async () => {
    if (!isAuthenticated || !user?.userId) return;
    
    try {
      if (isCopying) {
        // Stop copying
        await copyTradingService.stopCopying(user.userId);
        setIsCopying(false);
        setCopySettings(null);
      } else {
        // Start copying - would need wallet address from asset or user
        const walletAddress = asset.walletAddress || user.walletAddress || '';
        if (!walletAddress) {
          console.error('No wallet address available for copy trading');
          return;
        }
        
        await copyTradingService.copyWallet({
          userId: user.userId,
          sourceWalletAddress: walletAddress,
          autoCopy: true,
          notifyOnCopy: true,
        });
        setIsCopying(true);
        await loadCopyTradingStatus();
      }
    } catch (error) {
      console.error('Error toggling copy trading:', error);
    }
  };

  const loadAirdropStatus = async () => {
    try {
      // Check if asset has active airdrop
      const FairAirdropQueueService = (await import('../../services/FairAirdropQueueService')).default;
      const queueService = FairAirdropQueueService.getInstance();
      const batches = await queueService.getRecentBatches(1);
      
      // Check if any batch includes this asset
      const hasActiveAirdrop = batches.some(batch => 
        batch.tokens.some(token => token.symbol === asset.symbol || token.name === asset.name)
      );
      
      setHasAirdrop(hasActiveAirdrop);
    } catch (error) {
      console.error('Error loading airdrop status:', error);
      setHasAirdrop(false);
    }
  };

  const loadFearGreed = async () => {
    let cancelled = false;
    try {
      // Try to get coin-specific fear/greed
      const coinValue = await fearGreedService.getForCoin(asset.id || asset.symbol, asset.symbol);
      if (cancelled) return;
      
      if (coinValue) {
        setFearGreed(coinValue);
        return;
      }
      
      // Fallback to global for current tab
      const marketClass = getMarketClassFromTab(currentTab);
      const globalValue = await fearGreedService.getGlobalForClass(marketClass);
      if (!cancelled) {
        setFearGreed(globalValue);
      }
    } catch (error) {
      console.error('Error loading fear/greed index:', error);
      if (!cancelled) setFearGreed(null);
    }
    
    return () => { cancelled = true; };
  };

  const getMarketClassFromTab = (tab: string): MarketClass => {
    switch (tab) {
      case 'co': return 'co';
      case 'py': return 'py';
      case 'fun': return 'fun';
      case 'stocks': return 'stocks';
      default: return 'all';
    }
  };

  const loadTrophyCount = async () => {
    try {
      const trophyService = TrophyNFTService.getInstance();
      // Get trophies allocated to this asset (by asset ID or symbol)
      const trophiesAllocated = trophyService.getTrophiesAllocatedTo(asset.id || asset.symbol);
      setTrophyCount(trophiesAllocated.length);
    } catch (error) {
      console.error('Error loading trophy count:', error);
      setTrophyCount(0);
    }
  };

  const loadTickerData = async () => {
    try {
      const tickerService = TickerService.getInstance();
      const coinType = getCoinTypeFromTab(currentTab);
      const tickers = await tickerService.getTickersToday(user!.userId, coinType);
      setTickerCount(tickers);
    } catch (error) {
      console.error('Error loading ticker data:', error);
    }
  };

  const handleFavoritePress = (e: any) => {
    e.stopPropagation();
    // Regular press does nothing - need long press
  };

  const handleFavoriteLongPress = (e: any) => {
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(asset.id);
    }
  };

  const handleTickerPress = async (e: any) => {
    e.stopPropagation();
    if (isTicked || isTicking || currentTab === 'all') return;

    // Check if user needs to complete login sequence
    if (!isAuthenticated) {
      // Show login modal or navigate to login
      console.log('User needs to LOGIN first');
      // TODO: Show login modal or navigate to login flow
      return;
    }

    if (!user?.userId) {
      console.log('User needs to complete wallet connection (still LOGIN phase)');
      // TODO: Show wallet connection modal
      return;
    }

    // Check if user has completed Connect (AD + Message sign)
    try {
      const miningRates = MiningSystemService.getMiningRates();
      const hasConnected = miningRates.baseRates.connect > 0;
      
      if (!hasConnected) {
        console.log('User needs to complete CONNECT (AD + Message sign) first');
        // TODO: Show Connect modal or navigate to Connect flow
        return;
      }
    } catch (error) {
      console.error('Error checking connection status:', error);
      return;
    }

    setIsTicking(true);
    try {
      const tickerService = TickerService.getInstance();
      const coinType = getCoinTypeFromTab(currentTab);
      await tickerService.addTicker(user.userId, coinType);
      
      setIsTicked(true);
      setTickerCount(prev => prev + 1);
    } catch (error) {
      console.error('Error adding ticker:', error);
    } finally {
      setIsTicking(false);
    }
  };

  // Check if user can tick (has completed Connect = AD + Message sign)
  const canTick = () => {
    if (!isAuthenticated || !user?.userId) return false;
    
    try {
      const miningRates = MiningSystemService.getMiningRates();
      // Connect means AD + Message sign completed (base mining rate > 0)
      return miningRates.baseRates.connect > 0;
    } catch (error) {
      return false;
    }
  };

  const handleDiscordJoin = async (asset: any) => {
    try {
      // Get Discord server invite link for this coin
      const serverId = getDiscordServerId(asset.symbol);
      if (serverId) {
        // Open Discord invite link
        const inviteLink = `https://discord.gg/${getInviteCode(serverId)}`;
        // await Linking.openURL(inviteLink);
        console.log('Opening Discord invite:', inviteLink);
      } else {
        console.log('No Discord server found for', asset.symbol);
      }
    } catch (error) {
      console.error('Error joining Discord server:', error);
    }
  };

  const handleDiscordAdd = async (asset: any) => {
    try {
      // Add coin to Discord watchlist or create server integration
      console.log('Adding Discord integration for', asset.symbol);
      // TODO: Implement Discord server creation or watchlist addition
    } catch (error) {
      console.error('Error adding Discord integration:', error);
    }
  };

  const getDiscordServerId = (symbol: string): string | null => {
    // Map coin symbols to Discord server IDs
    const serverMap: { [key: string]: string } = {
      'SNEK': 'snek-official',
      'ADA': 'cardano-traders',
      'CO': 'coins-online',
      'FUN': 'fun-token'
    };
    return serverMap[symbol] || null;
  };

  const getInviteCode = (serverId: string): string => {
    // Map server IDs to invite codes
    const inviteMap: { [key: string]: string } = {
      'snek-official': 'snek123',
      'cardano-traders': 'cardano456',
      'coins-online': 'coins789',
      'fun-token': 'fun101'
    };
    return inviteMap[serverId] || 'default';
  };

  // Get ticker button state text
  const getTickerButtonText = () => {
    if (!isAuthenticated) return 'LOGIN';
    if (!user?.userId) return 'LOGIN'; // Still need to complete wallet connection
    
    try {
      const miningRates = MiningSystemService.getMiningRates();
      const hasConnected = miningRates.baseRates.connect > 0;
      return hasConnected ? 'TICKER' : 'CONNECT'; // CONNECT = AD + Message sign completed
    } catch (error) {
      return 'CONNECT';
    }
  };

  return (
    <TouchableOpacity style={styles.container} onPress={() => onPress(asset)}>
      {/* Left: Star + Fan + Rank + Icon + Name */}
      <View style={styles.leftSection}>
        <TouchableOpacity
          onPress={handleFavoritePress}
          onLongPress={handleFavoriteLongPress}
          style={styles.starButton}
          delayLongPress={500}
        >
          <Ionicons 
            name={isFavorite ? "star" : "star-outline"} 
            size={18} 
            color={isFavorite ? "#F59E0B" : "#D1D5DB"} 
          />
        </TouchableOpacity>

        {/* Ticker Button - only show on non-ALL tabs */}
        {currentTab !== 'all' && (
          <TouchableOpacity 
            onPress={handleTickerPress} 
            style={[
              styles.tickerButton, 
              isTicked && styles.tickerButtonTicked,
              !canTick() && styles.tickerButtonDisabled
            ]}
            disabled={isTicking}
          >
            <Ionicons 
              name={isTicked ? "heart" : "heart-outline"} 
              size={16} 
              color={
                isTicked ? "#FF6B6B" : 
                !canTick() ? "#D1D5DB" : 
                "#6B7280"
              } 
            />
            {tickerCount > 0 && (
              <Text style={styles.tickerCount}>{tickerCount}</Text>
            )}
            {!canTick() && (
              <Text style={styles.tickerLoginText}>
                {getTickerButtonText()}
              </Text>
            )}
          </TouchableOpacity>
        )}

        {/* Copy Trading Button - Only on CO/PY tabs */}
        {(currentTab === 'co' || currentTab === 'py') && isAuthenticated && (
          <TouchableOpacity 
            style={[
              styles.copyTradingButton,
              isCopying && styles.copyTradingButtonActive
            ]}
            onPress={handleCopyTrading}
          >
            <Ionicons 
              name={isCopying ? "copy" : "copy-outline"} 
              size={14} 
              color={isCopying ? "#10B981" : "#6B7280"} 
            />
            <Text style={[
              styles.copyTradingButtonText,
              isCopying && styles.copyTradingButtonTextActive
            ]}>
              {isCopying ? 'Copying' : 'Copy'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Discord CTA Buttons */}
        <View style={styles.discordButtons}>
          <TouchableOpacity 
            style={styles.discordButton}
            onPress={() => handleDiscordJoin(asset)}
          >
            <Ionicons name="logo-discord" size={14} color="#5865F2" />
            <Text style={styles.discordButtonText}>Join</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.discordButton}
            onPress={() => handleDiscordAdd(asset)}
          >
            <Ionicons name="add-circle-outline" size={14} color="#10B981" />
            <Text style={styles.discordButtonText}>Add</Text>
          </TouchableOpacity>
        </View>
        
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
              <View style={styles.chatIcon}>
              <Ionicons name="chatbubble" size={12} color="#10B981" />
            </View>
            )}
            {asset.chatUnlocked && !asset.isBeingDispensed && (
              <View style={styles.chatIcon}>
                <Ionicons name="chatbubble-outline" size={12} color="#6B7280" />
              </View>
            )}
            {/* Trophy Count - Right of OP */}
            {trophyCount > 0 && (
              <View style={styles.trophyBadge}>
                <Text style={styles.trophyEmoji}>🏆</Text>
                <Text style={styles.trophyCountText}>{formatTrophyCount(trophyCount)}</Text>
              </View>
            )}
            {/* Airdrop Badge - Represented as badge */}
            {hasAirdrop && (
              <View style={styles.airdropBadge}>
                <Ionicons name="gift" size={12} color="#10B981" />
                <Text style={styles.airdropBadgeText}>Airdrop</Text>
              </View>
            )}
            {/* Fear & Greed Badge - Speed dial style */}
            {fearGreed && (
              <View style={styles.fearGreedBadgeContainer}>
                <FearGreedBadge value={fearGreed} size="small" />
              </View>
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
        <Text style={[styles.changeText, { color: getChangeColor(change1D) }]}>
          {formatChangeWithIcon(change1D)}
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

      {/* Swap Button */}
      <View style={styles.swapSection}>
        <SwapButton
          tokenSymbol={asset.symbol}
          tokenName={asset.name}
          variant="small"
          onSwapComplete={(provider: string, transaction: any) => {
            console.log(`Swap completed via ${provider}:`, transaction);
            // TODO: Handle swap completion
          }}
        />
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

      {/* Validator Stats Row (for coins that require validators) - shown next to advanced price and chart data */}
      {validatorStats && (validatorStats.qp !== undefined || validatorStats.nativeTokens !== undefined || 
        validatorStats.hashrate !== undefined || validatorStats.mempool !== undefined || 
        validatorStats.validatedBlocks !== undefined || validatorStats.pools !== undefined) && (
        <View style={styles.validatorStatsContainer}>
          {validatorStats.qp !== undefined && (
            <View style={styles.validatorStat}>
              <Ionicons name="star-outline" size={10} color="#6B7280" />
              <Text style={styles.validatorStatText}>QP: {formatNumber(validatorStats.qp)}</Text>
            </View>
          )}
          {validatorStats.nativeTokens !== undefined && (
            <View style={styles.validatorStat}>
              <Ionicons name="cube-outline" size={10} color="#6B7280" />
              <Text style={styles.validatorStatText}>Tokens: {formatNumber(validatorStats.nativeTokens)}</Text>
            </View>
          )}
          {validatorStats.hashrate !== undefined && (
            <View style={styles.validatorStat}>
              <Ionicons name="flash-outline" size={10} color="#6B7280" />
              <Text style={styles.validatorStatText}>Hash: {formatHashrate(validatorStats.hashrate)}</Text>
            </View>
          )}
          {validatorStats.mempool !== undefined && (
            <View style={styles.validatorStat}>
              <Ionicons name="layers-outline" size={10} color="#6B7280" />
              <Text style={styles.validatorStatText}>Mempool: {formatNumber(validatorStats.mempool)}</Text>
            </View>
          )}
          {validatorStats.validatedBlocks !== undefined && (
            <View style={styles.validatorStat}>
              <Ionicons name="checkmark-circle-outline" size={10} color="#6B7280" />
              <Text style={styles.validatorStatText}>Blocks: {formatNumber(validatorStats.validatedBlocks)}</Text>
            </View>
          )}
          {validatorStats.pools !== undefined && (
            <View style={styles.validatorStat}>
              <Ionicons name="water-outline" size={10} color="#6B7280" />
              <Text style={styles.validatorStatText}>Pools: {formatNumber(validatorStats.pools)}</Text>
            </View>
          )}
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

function formatHashrate(v: number) {
  if (v >= 1000000000000) return `${(v / 1000000000000).toFixed(2)}TH/s`;
  if (v >= 1000000000) return `${(v / 1000000000).toFixed(2)}GH/s`;
  if (v >= 1000000) return `${(v / 1000000).toFixed(2)}MH/s`;
  if (v >= 1000) return `${(v / 1000).toFixed(2)}KH/s`;
  return `${v.toFixed(2)}H/s`;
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
  tickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
  tickerButtonTicked: {
    backgroundColor: '#FEF2F2',
  },
  tickerButtonDisabled: {
    backgroundColor: '#F9FAFB',
    opacity: 0.6,
  },
  tickerCount: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 2,
  },
  tickerLoginText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#9CA3AF',
    marginLeft: 2,
  },
  discordButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  discordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
    gap: 2,
  },
  discordButtonText: {
    fontSize: 8,
    fontWeight: '600',
    color: '#6B7280',
  },
  copyTradingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
    gap: 2,
    marginRight: 4,
  },
  copyTradingButtonActive: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  copyTradingButtonText: {
    fontSize: 8,
    fontWeight: '600',
    color: '#6B7280',
  },
  copyTradingButtonTextActive: {
    color: '#10B981',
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
  trophyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    gap: 2,
  },
  trophyEmoji: {
    fontSize: 12,
  },
  trophyCountText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#92400E',
  },
  airdropBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#D1FAE5',
    gap: 4,
  },
  airdropBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#065F46',
  },
  fearGreedBadgeContainer: {
    marginLeft: 4,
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
  swapSection: {
    flex: 0.8,
    alignItems: 'center',
    minWidth: 80,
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
  validatorStatsContainer: {
    position: 'absolute',
    bottom: 4,
    right: 8,
    flexDirection: 'row',
    gap: 8 as any,
    flexWrap: 'wrap',
    maxWidth: '60%',
  },
  validatorStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3 as any,
  },
  validatorStatText: {
    fontSize: 8,
    color: '#6B7280',
    fontWeight: '500',
  },
});

export default CoinCard;

