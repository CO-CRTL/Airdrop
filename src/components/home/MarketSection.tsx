import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import CoinList from '../market/CoinList';
import TapToolsService from '../../services/TapToolsService';
import DispenserTokensService from '../../services/DispenserTokensService';
import CoinGeckoService from '../../services/CoinGeckoService';
import type { TapToolsAsset } from '../../services/TapToolsService';
import type { CoinGeckoAsset } from '../../services/CoinGeckoService';
import type { RootStackParamList } from '../../navigation/types';

type MarketTab = 'all' | 'cnas' | 'co';
type NavigationProp = StackNavigationProp<RootStackParamList, 'CoinDetail'>;

const COINS_PER_PAGE = 50;

const MarketSection: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [activeTab, setActiveTab] = useState<MarketTab>('all');
  const [dispenserEnabled, setDispenserEnabled] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [allCoins, setAllCoins] = useState<any[]>([]);
  const [cnaTokens, setCNATokens] = useState<TapToolsAsset[]>([]);
  const [coTokens, setCOTokens] = useState<TapToolsAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [totalMarketCap, setTotalMarketCap] = useState(0);
  const [totalVolume, setTotalVolume] = useState(0);
  const [showMarketCapTooltip, setShowMarketCapTooltip] = useState(false);
  const [showVolumeTooltip, setShowVolumeTooltip] = useState(false);

  useEffect(() => {
    loadMarketData();
  }, []);

  const loadMarketData = async () => {
    setLoading(true);
    try {
      // Load ALL coins: first 10 pages of global CoinGecko markets
      const coinGeckoService = CoinGeckoService.getInstance();
      const geckoCoins = await coinGeckoService.getGlobalCoinsAcrossPages(10, 100);
      const formattedGeckoCoins = geckoCoins.map((coin, index) => ({
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol.toUpperCase(),
        image: coin.image,
        price: coin.current_price,
        priceChange1h: (Math.random() * 10 - 5), // Mock - replace with real API data
        priceChange24h: coin.price_change_percentage_24h || 0,
        priceChange7d: coin.price_change_percentage_7d_in_currency || (Math.random() * 20 - 10),
        priceChangeWindow: coin.price_change_percentage_24h || 0, // Window = 24h for now
        marketCap: coin.market_cap,
        volume24h: coin.total_volume,
        hasChat: coin.hasChat,
        rank: index + 1,
      }));
      setAllCoins(formattedGeckoCoins);

      // Load CNAs from TapTools
      const tapToolsService = TapToolsService.getInstance();
      const cnas = await tapToolsService.getTopCardanoAssets(200);
      setCNATokens(cnas);

      // Load CO tokens from dispenser
      const dispenserData = await DispenserTokensService.getTopDispenserTokens('1D');
      
      // Convert dispenser tokens to unified format with CO-specific stats
      const coAssets: any[] = dispenserData.tokens.map((token, index) => ({
        id: token.id,
        policyId: '',
        unit: token.id,
        name: token.name,
        symbol: token.symbol,
        image: token.tokenImage,
        price: token.adaValue,
        priceChange1h: (Math.random() * 10 - 5), // Mock - replace with real
        priceChange24h: token.change24h || 0,
        priceChange7d: token.change7d || (Math.random() * 20 - 10),
        priceChangeWindow: token.change24h || 0, // Window change
        // CO leaderboard uses ADA values:
        // MarketCap => ADA value airdropped; Volume => ADA value claimed
        // Until claimed data is provided per token, estimate claimed as 65% of airdropped
        adaValueAirdrop: token.adaValue, // per-token ADA value unit basis
        adaValueClaimed: undefined as any, // will compute below
        marketCap: 0, // will set below from ADA values
        volume24h: 0, // will set below from ADA values
        rank: index + 1,
        // CO-specific stats
        holdersDispensed: Math.floor(Math.random() * 1000) + 100, // Mock - replace with real
        isBeingDispensed: token.lastDispensed && (new Date().getTime() - new Date(token.lastDispensed).getTime()) < (60 * 60 * 1000),
        hasBeenAirdropped: true, // All in list have been airdropped
        chatUnlocked: true, // Unlocked after airdrop
      }));
      // Set ADA totals-derived fields
      const coAssetsWithAda = coAssets.map((asset: any) => {
        const adaAirdrop = (asset.adaValueAirdrop || 0) * (dispenserData.totalTokensDispensed || 0);
        const adaClaim = adaAirdrop * 0.65; // placeholder until real claimed stats integrated
        return {
          ...asset,
          adaValueAirdrop: adaAirdrop,
          adaValueClaimed: adaClaim,
          marketCap: adaAirdrop,
          volume24h: adaClaim,
        };
      });
      setCOTokens(coAssetsWithAda);

      // Calculate total market value
      calculateTotalMarketValue(formattedGeckoCoins, cnas, coAssetsWithAda);
    } catch (error) {
      console.error('Error loading market data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalMarketValue = (allCoins: any[], cnas: any[], coTokens: any[]) => {
    // Calculate both market cap and volume based on current tab
    let marketCap = 0;
    let volume = 0;
    
    switch (activeTab) {
      case 'all':
        // Sum from CoinGecko (global)
        marketCap = allCoins.reduce((sum, coin) => sum + (coin.marketCap || coin.market_cap || 0), 0);
        volume = allCoins.reduce((sum, coin) => sum + (coin.volume24h || coin.total_volume || 0), 0);
        break;
      case 'cnas':
        // Sum from TapTools
        marketCap = cnas.reduce((sum, coin) => sum + (coin.marketCap || 0), 0);
        volume = cnas.reduce((sum, coin) => sum + (coin.volume24h || 0), 0);
        break;
      case 'co':
        // Sum from CO system: ADA airdropped (market cap) and ADA claimed (volume)
        marketCap = coTokens.reduce((sum, token) => sum + (token.adaValueAirdrop || token.marketCap || 0), 0);
        volume = coTokens.reduce((sum, token) => sum + (token.adaValueClaimed || token.volume24h || 0), 0);
        break;
    }
    
    setTotalMarketCap(marketCap);
    setTotalVolume(volume);
  };

  const handlePressCoin = (asset: any) => {
    navigation.navigate('CoinDetail', {
      coinId: asset.id,
      coinData: asset,
      sourceTab: activeTab,
    });
  };

  const handleToggleFavorite = (coinId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(coinId)) {
        newFavorites.delete(coinId);
      } else {
        newFavorites.add(coinId);
      }
      return newFavorites;
    });
  };

  const getCurrentData = () => {
    let data: any[] = [];
    switch (activeTab) {
      case 'all':
        data = allCoins;
        break;
      case 'cnas':
        data = cnaTokens;
        break;
      case 'co':
        data = coTokens;
        break;
    }

    // Filter by dispenser if enabled
    if (dispenserEnabled && activeTab === 'co') {
      data = data.filter(token => token.isBeingDispensed);
    }

    // Sort by market cap (default)
    const sorted = data.sort((a, b) => {
      return (b.marketCap || 0) - (a.marketCap || 0);
    });

    // Paginate
    const startIndex = (currentPage - 1) * COINS_PER_PAGE;
    const endIndex = startIndex + COINS_PER_PAGE;
    return sorted.slice(startIndex, endIndex);
  };

  const getEmptyStateMessage = () => {
    if (dispenserEnabled && activeTab === 'co') {
      return 'No coins have dispensed airdrops yet';
    }
    return 'No market data available';
  };

  const getTotalPages = () => {
    let totalItems = 0;
    switch (activeTab) {
      case 'all':
        totalItems = allCoins.length;
        break;
      case 'cnas':
        totalItems = cnaTokens.length;
        break;
      case 'co':
        totalItems = coTokens.length;
        break;
    }
    return Math.ceil(totalItems / COINS_PER_PAGE);
  };

  const getDescription = () => {
    const isCO = activeTab === 'co';
    const formattedMarketCap = isCO ? formatAda(totalMarketCap) : formatCurrency(totalMarketCap);
    const formattedVolume = isCO ? formatAda(totalVolume) : formatCurrency(totalVolume);
    
    switch (activeTab) {
      case 'all':
        return `Market cap: ${formattedMarketCap} | Volume: ${formattedVolume} (Today)`;
      case 'cnas':
        return `Market cap: ${formattedMarketCap} | Volume: ${formattedVolume} (Today)`;
      case 'co':
        return `Market cap: ${formattedMarketCap} | Volume: ${formattedVolume} (Today)`;
      default:
        return '';
    }
  };

  const getTooltipText = (type: 'marketCap' | 'volume') => {
    switch (activeTab) {
      case 'all':
        return type === 'marketCap' 
          ? 'This 24 hour window from CoinGecko'
          : 'This 24 hour window from CoinGecko';
      case 'cnas':
        return type === 'marketCap'
          ? 'TapTools Marketcap'
          : 'TapTools Volume';
      case 'co':
        return type === 'marketCap'
          ? 'ADA Dispense value'
          : 'ADA Airdrop claim';
      default:
        return '';
    }
  };

  const formatCurrency = (value: number) => {
    if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
    return `$${value.toFixed(2)}`;
  };

  const formatAda = (value: number) => {
    if (value >= 1e12) return `${(value / 1e12).toFixed(2)}T ADA`;
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B ADA`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M ADA`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(2)}K ADA`;
    return `${value.toFixed(2)} ADA`;
  };

  const handleTabChange = (tab: MarketTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    calculateTotalMarketValue(allCoins, cnaTokens, coTokens);
  };

  const currentData = getCurrentData();
  const totalPages = getTotalPages();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Coin Markets</Text>
          <View style={styles.descriptionContainer}>
            <TouchableOpacity
              style={styles.descriptionText}
              onPressIn={() => setShowMarketCapTooltip(true)}
              onPressOut={() => setShowMarketCapTooltip(false)}
            >
              <Text style={styles.descriptionText}>
                Market cap: <Text style={styles.boldText}>{activeTab === 'co' ? formatAda(totalMarketCap) : formatCurrency(totalMarketCap)}</Text>
              </Text>
            </TouchableOpacity>
            <Text style={styles.descriptionText}> | </Text>
            <TouchableOpacity
              style={styles.descriptionText}
              onPressIn={() => setShowVolumeTooltip(true)}
              onPressOut={() => setShowVolumeTooltip(false)}
            >
              <Text style={styles.descriptionText}>
                Volume: <Text style={styles.boldText}>{activeTab === 'co' ? formatAda(totalVolume) : formatCurrency(totalVolume)}</Text>
              </Text>
            </TouchableOpacity>
            <Text style={styles.descriptionText}> (Today)</Text>
          </View>
          
          {/* Tooltips */}
          {showMarketCapTooltip && (
            <View style={[styles.tooltip, styles.marketCapTooltip]}>
              <Text style={styles.tooltipText}>{getTooltipText('marketCap')}</Text>
            </View>
          )}
          {showVolumeTooltip && (
            <View style={[styles.tooltip, styles.volumeTooltip]}>
              <Text style={styles.tooltipText}>{getTooltipText('volume')}</Text>
            </View>
          )}
      </View>

        {/* Consolidated Settings Bar - Now on the right */}
        <View style={styles.settingsBar}>
          {/* Tab Buttons */}
          <View style={styles.settingsGroup}>
            <TouchableOpacity
              style={[styles.settingButton, activeTab === 'all' && styles.settingButtonActive]}
              onPress={() => handleTabChange('all')}
            >
              <Text style={[styles.settingButtonText, activeTab === 'all' && styles.settingButtonTextActive]}>
                ALL
              </Text>
            </TouchableOpacity>
        <TouchableOpacity
              style={[styles.settingButton, activeTab === 'cnas' && styles.settingButtonActive]}
              onPress={() => handleTabChange('cnas')}
        >
              <Text style={[styles.settingButtonText, activeTab === 'cnas' && styles.settingButtonTextActive]}>
                CNAs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
              style={[styles.settingButton, activeTab === 'co' && styles.settingButtonActive]}
              onPress={() => handleTabChange('co')}
        >
              <Text style={[styles.settingButtonText, activeTab === 'co' && styles.settingButtonTextActive]}>
            CO
          </Text>
        </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {/* Dispenser Toggle */}
          <TouchableOpacity
            style={[styles.toggleButton, dispenserEnabled && styles.toggleButtonActive]}
            onPress={() => setDispenserEnabled(!dispenserEnabled)}
          >
            <Ionicons 
              name={dispenserEnabled ? "gift" : "gift-outline"} 
              size={16} 
              color="#3154A5" 
            />
            <Text style={styles.toggleButtonText}>Dispenser</Text>
            <Text style={[styles.toggleStatusText, dispenserEnabled && styles.toggleStatusTextActive]}>
              {dispenserEnabled ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3154A5" />
            <Text style={styles.loadingText}>Loading market data...</Text>
          </View>
        ) : currentData.length > 0 ? (
          <>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
            <CoinList 
              assets={currentData} 
              onPressCoin={handlePressCoin}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              showCOStats={true}
              currentTab={activeTab}
            />
          </ScrollView>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[styles.paginationButton, currentPage === 1 && styles.paginationButtonDisabled]}
                  onPress={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <Ionicons name="chevron-back" size={20} color={currentPage === 1 ? '#D1D5DB' : '#3154A5'} />
                </TouchableOpacity>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <TouchableOpacity
                      key={pageNum}
                      style={[
                        styles.paginationNumber,
                        currentPage === pageNum && styles.paginationNumberActive,
                      ]}
                      onPress={() => setCurrentPage(pageNum)}
                    >
                      <Text
                        style={[
                          styles.paginationNumberText,
                          currentPage === pageNum && styles.paginationNumberTextActive,
                        ]}
                      >
                        {pageNum}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={[styles.paginationButton, currentPage === totalPages && styles.paginationButtonDisabled]}
                  onPress={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  <Ionicons name="chevron-forward" size={20} color={currentPage === totalPages ? '#D1D5DB' : '#3154A5'} />
                </TouchableOpacity>
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="analytics-outline" size={48} color="#D1D5DB" />
            <Text style={styles.emptyText}>{getEmptyStateMessage()}</Text>
            <TouchableOpacity onPress={loadMarketData} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  titleContainer: {
    flex: 1,
    paddingRight: 12,
    position: 'relative',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  descriptionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    flexWrap: 'wrap',
  },
  descriptionText: {
    fontSize: 12,
    color: '#6B7280',
  },
  boldText: {
    fontWeight: '700',
    color: '#3154A5',
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: '#1F2937',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    zIndex: 1000,
    top: 30,
  },
  marketCapTooltip: {
    left: 0,
  },
  volumeTooltip: {
    left: 120,
  },
  tooltipText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '500',
  },
  settingsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8 as any,
  },
  settingsGroup: {
    flexDirection: 'row',
    gap: 6 as any,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 4,
  },
  settingButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  settingButtonActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#3154A5',
  },
  settingButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  settingButtonTextActive: {
    color: '#3154A5',
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6 as any,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleButtonActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#3154A5',
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
  },
  toggleStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  toggleStatusTextActive: {
    color: '#10B981',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 20,
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#3154A5',
    borderRadius: 10,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 8 as any,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  paginationButton: {
    padding: 8,
  },
  paginationButtonDisabled: {
    opacity: 0.3,
  },
  paginationNumber: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    minWidth: 36,
    alignItems: 'center',
  },
  paginationNumberActive: {
    backgroundColor: '#3154A5',
  },
  paginationNumberText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  paginationNumberTextActive: {
    color: '#fff',
  },
});

export default MarketSection;
