import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TextInput } from 'react-native';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/UnifiedAuthContext';
import CoinList from '../market/CoinList';
import AppStatisticsDisplay from './AppStatisticsDisplay';
import TapToolsService from '../../services/TapToolsService';
import DispenserTokensService from '../../services/DispenserTokensService';
import CoinGeckoService from '../../services/CoinGeckoService';
import MiningSystemService from '../../services/MiningSystemService';
import type { TapToolsAsset } from '../../services/TapToolsService';
import type { CoinGeckoAsset } from '../../services/CoinGeckoService';
import type { RootStackParamList } from '../../navigation/types';
import TickerVotingPage from '../TickerVotingPage';
import TickerVotingService from '../../services/TickerVotingService';
import OptimizedTickerService from '../../services/OptimizedTickerService';
import TicketList from '../market/TicketList';
import OCommerceService, { type OCommerceProduct } from '../../services/OCommerceService';
import UnifiedMarketplaceService, { type MarketplaceItem } from '../../services/UnifiedMarketplaceService';
import UnifiedMarketplaceCard from '../market/UnifiedMarketplaceCard';
import OAuthService from '../../services/OAuthService';
import { Alert } from 'react-native';
import { formatTrophyCount } from '../../utils/trophyFormatting';
import TrophyNFTService from '../../services/TrophyNFTService';
import TabPopularityService, { MarketTab as TabPopularityTab } from '../../services/TabPopularityService';
import FearGreedIndexService, { type MarketClass, type FearGreedValue } from '../../services/FearGreedIndexService';
import FearGreedBadge from '../market/FearGreedBadge';
import ChatLeaderboardService from '../../services/ChatLeaderboardService';
import CollabList from '../market/CollabList';
import CloudExpansionView from '../market/CloudExpansionView';

type MarketTab = 'all' | 'co' | 'py' | 'fun' | 'stocks' | 'ticker' | 'tickets' | 'marketplace' | 'cloud' | 'collab';
type AllTabMode = 'crypto';
type TrophyCategory = 'all' | 'custom' | 'queue' | 'oauth' | 'wallets';
type NavigationProp = any;

const COINS_PER_PAGE = 50;

const MarketSection: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { isAuthenticated, user } = useAuth();
  const [activeTab, setActiveTab] = useState<MarketTab>('all');
  const [allTabMode, setAllTabMode] = useState<AllTabMode>('crypto');
  const [airdroppingEnabled, setAirdroppingEnabled] = useState(false);
  const [btcOnly, setBtcOnly] = useState(false);
  const [stablesOnly, setStablesOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [allCoins, setAllCoins] = useState<any[]>([]);
  const [stocksData, setStocksData] = useState<any[]>([]);
  const [cnaTokens, setCNATokens] = useState<TapToolsAsset[]>([]);
  const [coTokens, setCOTokens] = useState<TapToolsAsset[]>([]);
  const [playEarnings, setPlayEarnings] = useState<any[]>([]);
  const [holderLeaderboard, setHolderLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [totalMarketCap, setTotalMarketCap] = useState(0);
  const [totalVolume, setTotalVolume] = useState(0);
  const [showMarketCapTooltip, setShowMarketCapTooltip] = useState(false);
  const [showVolumeTooltip, setShowVolumeTooltip] = useState(false);
  const [hasConnected, setHasConnected] = useState(false);
  const [stocksPetitionCount, setStocksPetitionCount] = useState(0);
  const [hasPetitioned, setHasPetitioned] = useState(false);
  const [petitionLoading, setPetitionLoading] = useState(false);
  const [showTickerVoting, setShowTickerVoting] = useState(false);
  const [hasTickerData, setHasTickerData] = useState(false);
  const [tickets, setTickets] = useState<OCommerceProduct[]>([]);
  const [ticketFavorites, setTicketFavorites] = useState<Set<string>>(new Set());
  const [marketplaceItems, setMarketplaceItems] = useState<MarketplaceItem[]>([]);
  const [marketplaceFavorites, setMarketplaceFavorites] = useState<Set<string>>(new Set());
  const [stripeBridgeLoading, setStripeBridgeLoading] = useState(false);
  const [cloudSortBy, setCloudSortBy] = useState<'revenue' | 'networkSize'>('networkSize');
  const [trophyMode, setTrophyMode] = useState(false);
  const [trophyCategory, setTrophyCategory] = useState<TrophyCategory>('all');
  const [trophyData, setTrophyData] = useState<any[]>([]);
  const [adMode, setAdMode] = useState(false);
  const [adTimeSlot, setAdTimeSlot] = useState<string>('');
  const [chatLeaderboard, setChatLeaderboard] = useState<any[]>([]);
  const [orderedTabs, setOrderedTabs] = useState<MarketTab[]>([]);
  const [tabViewCounts, setTabViewCounts] = useState<Map<MarketTab, number>>(new Map());
  const tabPopularityService = TabPopularityService;
  const [hasRecordedInitialView, setHasRecordedInitialView] = useState(false);
  const [globalFearGreed, setGlobalFearGreed] = useState<FearGreedValue | null>(null);
  const fearGreedService = FearGreedIndexService.getInstance();

  useEffect(() => {
    loadMarketData();
    checkConnectionStatus();
    loadStocksPetitionData();
    checkTickerData();
    loadTickets();
    loadMarketplace();
    loadOrderedTabs();
    loadChatLeaderboard();
    
    // Record initial tab view once on mount
    if (!hasRecordedInitialView) {
      const userId = user?.userId;
      tabPopularityService.recordTabView(activeTab, userId);
      setHasRecordedInitialView(true);
    }
  }, [isAuthenticated, user?.userId]);

  const loadChatLeaderboard = async () => {
    try {
      const leaderboardService = ChatLeaderboardService.getInstance();
      const leaderboard = await leaderboardService.getChatLeaderboard(10);
      setChatLeaderboard(leaderboard);
    } catch (error) {
      console.error('Error loading chat leaderboard:', error);
    }
  };

  // Load global fear/greed index for current tab
  useEffect(() => {
    const loadFearGreed = async () => {
      const marketClass = getMarketClassFromTab(activeTab);
      const value = await fearGreedService.getGlobalForClass(marketClass);
      setGlobalFearGreed(value);
    };
    loadFearGreed();
  }, [activeTab]);

  const getMarketClassFromTab = (tab: MarketTab): MarketClass => {
    switch (tab) {
      case 'co': return 'co';
      case 'py': return 'py';
      case 'fun': return 'fun';
      case 'stocks': return 'stocks';
      case 'tickets': return 'tickets';
      case 'marketplace': return 'marketplace';
      default: return 'all';
    }
  };

  // Load ordered tabs by popularity
  const loadOrderedTabs = async () => {
    try {
      const userId = user?.userId;
      const ordered = await tabPopularityService.getOrderedTabs(userId);
      setOrderedTabs(ordered);
      
      // Load view counts for all tabs
      const tabsWithCounts = await tabPopularityService.getTabsWithViewCounts(userId);
      const countsMap = new Map<MarketTab, number>();
      tabsWithCounts.forEach(({ tab, viewCount }) => {
        countsMap.set(tab, viewCount);
      });
      setTabViewCounts(countsMap);
    } catch (error) {
      console.error('Error loading ordered tabs:', error);
      // Don't set fallback - show true stats or nothing
      setOrderedTabs([]);
      setTabViewCounts(new Map());
    }
  };

  const checkTickerData = async () => {
    try {
      const optimizedTickerService = OptimizedTickerService.getInstance();
      // Convert stocks to all for ticker data check
      const tickerTab = activeTab === 'stocks' ? 'all' : activeTab;
      const tickerData = await optimizedTickerService.getTickerData(tickerTab as 'all' | 'co' | 'py' | 'fun');
      setHasTickerData(tickerData.length > 0);
    } catch (error) {
      console.error('Error checking ticker data:', error);
      setHasTickerData(false);
    }
  };

  const checkConnectionStatus = async () => {
    if (!isAuthenticated) {
      setHasConnected(false);
      // If user is on PY tab and loses authentication, switch to ALL tab
      if (activeTab === 'py') {
        setActiveTab('all');
      }
      return;
    }

    try {
      // Check if user has signed message (Connect base)
      const miningRates = MiningSystemService.getMiningRates();
      const isConnected = miningRates.baseRates.connect > 0;
      setHasConnected(isConnected);
      
      // If user loses connection and is on PY tab, switch to ALL tab
      if (!isConnected && activeTab === 'py') {
        setActiveTab('all');
      }
    } catch (error) {
      console.error('Error checking connection status:', error);
      setHasConnected(false);
      // If error occurs and user is on PY tab, switch to ALL tab
      if (activeTab === 'py') {
        setActiveTab('all');
      }
    }
  };

  const loadStocksData = async () => {
    // Stocks are no longer supported; return empty
    return [];
  };

  const loadHolderLeaderboard = async () => {
    try {
      // For crypto: get top holders from blockchain data
      // For stocks: get institutional holders or volume leaders
      const cryptoHolders = await loadCryptoHolders();
      const stockHolders = await loadStockHolders();
      
      // Combine and sort by value
      const combined = [...cryptoHolders, ...stockHolders]
        .sort((a, b) => b.value - a.value)
        .slice(0, 20); // Top 20 holders
      
      return combined;
    } catch (error) {
      console.error('Error loading holder leaderboard:', error);
      return [];
    }
  };

  const loadCryptoHolders = async () => {
    // Mock crypto holders data
    return [
      { id: '1', name: 'Whale Wallet #1', value: 1250000, type: 'crypto', symbol: 'BTC' },
      { id: '2', name: 'Institutional Holder', value: 980000, type: 'crypto', symbol: 'ETH' },
      { id: '3', name: 'DeFi Protocol', value: 750000, type: 'crypto', symbol: 'ADA' },
    ];
  };

  const loadStockHolders = async () => {
    // Mock stock holders data (institutional holders)
    return [
      { id: '4', name: 'Vanguard Group', value: 2500000, type: 'stocks', symbol: 'AAPL' },
      { id: '5', name: 'BlackRock Inc.', value: 2200000, type: 'stocks', symbol: 'MSFT' },
      { id: '6', name: 'State Street Corp', value: 1800000, type: 'stocks', symbol: 'GOOGL' },
    ];
  };

  const loadPlayEarningsData = async () => {
    try {
      // Mock data for now - replace with real API calls
      const mockEarnings = [
        {
          id: 'ada-earnings',
          name: 'ADA Earnings',
          symbol: 'ADA',
          image: 'https://cryptologos.cc/logos/cardano-ada-logo.png',
          price: 0.45,
          priceChange24h: 2.5,
          priceChange7d: -1.2,
          priceChange1M: 8.7,
          priceChangeAll: 15.3,
          marketCap: 1250.75, // Total ADA earned
          volume24h: 45.20, // 24h earnings
          rank: 1,
          timeframes: {
            '24h': 45.20,
            '7d': 312.50,
            '1M': 1250.75,
            'ALL': 1250.75
          }
        },
        {
          id: 'co-earnings',
          name: 'CO Token Earnings',
          symbol: 'CO',
          image: 'https://via.placeholder.com/32x32/3154A5/FFFFFF?text=CO',
          price: 0.001,
          priceChange24h: 5.2,
          priceChange7d: 12.8,
          priceChange1M: 25.4,
          priceChangeAll: 45.6,
          marketCap: 50000, // Total CO earned
          volume24h: 1200, // 24h CO earned
          rank: 2,
          timeframes: {
            '24h': 1200,
            '7d': 8500,
            '1M': 50000,
            'ALL': 50000
          }
        }
      ];
      return mockEarnings;
    } catch (error) {
      console.error('Error loading play earnings data:', error);
      return [];
    }
  };

  const loadStocksPetitionData = async () => {
    try {
      // Load petition count from your backend
      // For now, using a mock value
      setStocksPetitionCount(1247);
      
      // Check if current user has already petitioned
      if (isAuthenticated) {
        // Check user's petition status from backend
        setHasPetitioned(false); // Mock value
      }
    } catch (error) {
      console.error('Error loading stocks petition data:', error);
    }
  };

  const loadTickets = async () => {
    try {
      setLoading(true);
      const oCommerceService = OCommerceService.getInstance();
      
      // Load IRL tickets and NFT tickets
      const irlTickets = await oCommerceService.getIRLTicketsByDateRange(
        new Date().toISOString(),
        new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // Next year
      );
      
      // For now, add some mock tickets to demonstrate the functionality
      const mockTickets: OCommerceProduct[] = [
        {
          id: 'ticket_1',
          sellerId: 'seller_1',
          sellerName: 'Event Organizer',
          title: 'Crypto Conference 2024',
          description: 'Join us for the biggest crypto conference of the year!',
          price: 299.99,
          category: 'conference',
          images: ['https://via.placeholder.com/400x200/3154A5/FFFFFF?text=Crypto+Conference'],
          tags: ['crypto', 'conference', 'networking'],
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          salesCount: 45,
          rating: 4.8,
          reviews: 23,
          acceptedCrypto: ['ADA', 'BTC', 'USDC'],
          productType: 'irl_ticket',
          ticketDetails: {
            eventName: 'Crypto Conference 2024',
            eventDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            eventTime: '09:00',
            venue: 'Convention Center',
            venueAddress: '123 Main St',
            city: 'San Francisco',
            state: 'CA',
            country: 'USA',
            ticketType: 'general',
            seatSection: 'A',
            seatNumber: '101',
            ageRestriction: 18,
            refundPolicy: 'partial_refund',
            transferable: true,
            maxTransfers: 3,
            validFrom: new Date().toISOString(),
            validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            specialInstructions: 'Please arrive 30 minutes early',
            contactInfo: {
              organizerName: 'Crypto Events Inc',
              organizerEmail: 'info@cryptoevents.com',
              organizerPhone: '+1-555-0123',
              supportEmail: 'support@cryptoevents.com'
            }
          }
        },
        {
          id: 'ticket_2',
          sellerId: 'seller_2',
          sellerName: 'Music Venue',
          title: 'Blockchain Music Festival',
          description: 'Experience the future of music with blockchain technology',
          price: 89.99,
          category: 'music',
          images: ['https://via.placeholder.com/400x200/8B5CF6/FFFFFF?text=Music+Festival'],
          tags: ['music', 'festival', 'blockchain'],
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          salesCount: 128,
          rating: 4.6,
          reviews: 67,
          acceptedCrypto: ['ADA', 'BTC', 'ETH', 'USDC'],
          productType: 'irl_ticket',
          ticketDetails: {
            eventName: 'Blockchain Music Festival',
            eventDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
            eventTime: '18:00',
            venue: 'Music Hall',
            venueAddress: '456 Music Ave',
            city: 'Los Angeles',
            state: 'CA',
            country: 'USA',
            ticketType: 'vip',
            seatSection: 'VIP',
            seatNumber: 'A1',
            ageRestriction: 21,
            refundPolicy: 'no_refund',
            transferable: true,
            maxTransfers: 1,
            validFrom: new Date().toISOString(),
            validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
            specialInstructions: 'VIP includes backstage access',
            contactInfo: {
              organizerName: 'Music Venue LLC',
              organizerEmail: 'tickets@musicvenue.com',
              organizerPhone: '+1-555-0456',
              supportEmail: 'help@musicvenue.com'
            }
          }
        },
        {
          id: 'ticket_3',
          sellerId: 'seller_3',
          sellerName: 'NFT Gallery',
          title: 'Digital Art Exhibition NFT',
          description: 'Exclusive NFT ticket for digital art exhibition',
          price: 49.99,
          category: 'art',
          images: ['https://via.placeholder.com/400x200/10B981/FFFFFF?text=NFT+Art'],
          tags: ['nft', 'art', 'exhibition'],
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          salesCount: 89,
          rating: 4.7,
          reviews: 34,
          acceptedCrypto: ['ADA', 'BTC', 'ETH'],
          productType: 'nft',
          ticketDetails: {
            eventName: 'Digital Art Exhibition',
            eventDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
            eventTime: '14:00',
            venue: 'Art Gallery',
            venueAddress: '789 Art St',
            city: 'New York',
            state: 'NY',
            country: 'USA',
            ticketType: 'general',
            ageRestriction: 16,
            refundPolicy: 'full_refund',
            transferable: true,
            maxTransfers: 5,
            validFrom: new Date().toISOString(),
            validUntil: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
            contactInfo: {
              organizerName: 'NFT Gallery',
              organizerEmail: 'info@nftgallery.com',
              supportEmail: 'support@nftgallery.com'
            }
          }
        }
      ];
      
      setTickets(mockTickets);
    } catch (error) {
      console.error('Error loading tickets:', error);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMarketplace = async () => {
    try {
      setLoading(true);
      const unifiedService = UnifiedMarketplaceService.getInstance();
      
      // Load featured items from all marketplaces
      const result = await unifiedService.getFeaturedItems(20);
      setMarketplaceItems(result.items);
    } catch (error) {
      console.error('Error loading marketplace items:', error);
      setMarketplaceItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStocksPetition = async () => {
    if (!isAuthenticated || hasPetitioned || petitionLoading) return;

    try {
      setPetitionLoading(true);
      
      // Submit petition to backend
      // await submitStocksPetition();
      
      // Update local state
      setStocksPetitionCount(prev => prev + 1);
      setHasPetitioned(true);
      
      // Show success message
      // Alert.alert('Success', 'Your petition has been submitted!');
      
    } catch (error) {
      console.error('Error submitting stocks petition:', error);
      // Alert.alert('Error', 'Failed to submit petition. Please try again.');
    } finally {
      setPetitionLoading(false);
    }
  };

  const handleStripeBridge = async () => {
    if (!isAuthenticated) {
      Alert.alert('Login Required', 'Please login to bridge funds with Stripe');
      return;
    }

    try {
      setStripeBridgeLoading(true);
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithStripe();

      if (result.success && result.user) {
        Alert.alert(
          'Stripe Bridge Connected',
          'Your Stripe account has been successfully connected. You can now bridge funds to start minting.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Bridge Failed',
          result.error || 'Failed to connect Stripe. Please try again.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error initiating Stripe bridge:', error);
      Alert.alert(
        'Error',
        'An error occurred while connecting to Stripe. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setStripeBridgeLoading(false);
    }
  };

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
        priceChange1D: coin.price_change_percentage_24h || 0, // 1D = 24h
        marketCap: coin.market_cap,
        volume24h: coin.total_volume,
        hasChat: coin.hasChat,
        rank: index + 1,
      }));
      setAllCoins(formattedGeckoCoins);

      // Load CNAs from TapTools (mock for now)
      const cnas: TapToolsAsset[] = []; // TODO: Implement getTopCardanoAssets in TapToolsService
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
        priceChange1D: token.change24h || 0, // 1D change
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

      // Stocks removed → keep empty
      setStocksData([]);

      // Load Play earnings data (24h, 7d, 1M, ALL timeframes)
      const playEarningsData = await loadPlayEarningsData();
      setPlayEarnings(playEarningsData);

      // Load holder leaderboard for ALL tab
      const holderData = await loadHolderLeaderboard();
      setHolderLeaderboard(holderData);

      // Calculate total market value
      calculateTotalMarketValue(formattedGeckoCoins, cnas, coAssetsWithAda, playEarningsData, stocksData, tickets);
    } catch (error) {
      console.error('Error loading market data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalMarketValue = (allCoins: any[], cnas: any[], coTokens: any[], playEarnings: any[] = [], stocks: any[] = [], tickets: any[] = []) => {
    // Calculate both market cap and volume based on current tab
    let marketCap = 0;
    let volume = 0;
    
    switch (activeTab) {
      case 'all':
        // Sum from CoinGecko (crypto only)
        marketCap = allCoins.reduce((sum, coin) => sum + (coin.marketCap || coin.market_cap || 0), 0);
        volume = allCoins.reduce((sum, coin) => sum + (coin.volume24h || coin.total_volume || 0), 0);
        break;
      case 'co':
        // Sum from TapTools
        marketCap = cnas.reduce((sum, coin) => sum + (coin.marketCap || 0), 0);
        volume = cnas.reduce((sum, coin) => sum + (coin.volume24h || 0), 0);
        break;
      case 'py':
        // Sum from PY earnings: total earned (market cap) and 24h earnings (volume)
        marketCap = playEarnings.reduce((sum, earning) => sum + (earning.marketCap || 0), 0);
        volume = playEarnings.reduce((sum, earning) => sum + (earning.volume24h || 0), 0);
        break;
      case 'tickets':
        // Sum from tickets: total value and sales count
        marketCap = tickets.reduce((sum, ticket) => sum + (ticket.price * ticket.salesCount), 0);
        volume = tickets.reduce((sum, ticket) => sum + ticket.salesCount, 0);
        break;
      case 'marketplace':
        // Sum from marketplace items: total value and item count
        marketCap = marketplaceItems.reduce((sum, item) => sum + (item.price || 0), 0);
        volume = marketplaceItems.length;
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

  const isWrappedBTC = (asset: any): boolean => {
    const sym = (asset.symbol || asset.ticker || '').toUpperCase();
    const name = (asset.name || '').toUpperCase();
    return ['IBTC', 'CBTC', 'ANETABTC', 'WBTC'].some(k => sym.includes(k) || name.includes(k));
  };

  const isStableCoin = (asset: any): boolean => {
    const sym = (asset.symbol || asset.ticker || '').toUpperCase();
    const name = (asset.name || '').toUpperCase();
    const stables = ['USDA','USDC','USDT','DJED','IUSD','USDM','EUROC'];
    return stables.some(k => sym === k || name.includes(k));
  };

  const getCurrentData = () => {
    let data: any[] = [];
    switch (activeTab) {
      case 'all':
        data = allCoins;
        break;
      case 'co':
        data = coTokens;
        break;
      case 'py':
        data = playEarnings;
        break;
      case 'fun':
        data = cnaTokens; // Use CNAs for FUN tab (Snek.fun coins)
        break;
      case 'stocks':
        // Include USDM and DJED in stocks tab
        data = [
          {
            id: 'usdm',
            symbol: 'USDM',
            name: 'USDM Stablecoin',
            marketCap: 0,
            price: 1.0,
            change24h: 0,
            isStablecoin: true,
            redirectToWeb: true, // Redirect to web if not signed up to Moneta
          },
          {
            id: 'djed',
            symbol: 'DJED',
            name: 'DJED Stablecoin',
            marketCap: 0,
            price: 1.0,
            change24h: 0,
            isStablecoin: true,
            redirectToWeb: true, // Redirect to web if not signed up to Moneta
          },
          {
            id: 'shen',
            symbol: 'SHEN',
            name: 'SHEN Reserve Token',
            marketCap: 0,
            price: 0,
            change24h: 0,
            isStablecoin: false,
          },
        ];
        break;
      case 'ticker':
        data = []; // TICKER tab will show TickerVotingPage
        break;
      case 'tickets':
        data = tickets; // TICKETS tab will show tickets
        break;
      case 'marketplace':
        data = marketplaceItems; // MARKETPLACE tab will show unified items
        break;
      case 'cloud':
        data = []; // Cloud tab navigates to CloudComputeScreen
        break;
    }

    // Airdropping toggle on CNAs/PY/FUN tabs
    if (airdroppingEnabled && activeTab !== 'all') {
      data = data.filter((token: any) => token.isBeingDispensed || token.hasBeenAirdropped);
    }

    // Bitcoin/Stables filters
    if (btcOnly) {
      data = data.filter((a: any) => {
        const sym = (a.symbol || '').toUpperCase();
        const name = (a.name || '').toUpperCase();
        return sym === 'BTC' || name.includes('BITCOIN') || isWrappedBTC(a);
      });
    }

    if (stablesOnly) {
      const stableSet = new Set(['USDC','USDT','DAI','USDA','DJED','IUSD','USDM','EUROC']);
      data = data.filter((a: any) => {
        const sym = (a.symbol || a.ticker || '').toUpperCase();
        return stableSet.has(sym);
      });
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
    if (airdroppingEnabled && activeTab === 'py') {
      return 'No coins are airdropping yet';
    }
    return 'No market data available';
  };

  const getTotalPages = () => {
    let totalItems = 0;
    switch (activeTab) {
      case 'all':
        if (allTabMode === 'crypto') {
          totalItems = allCoins.length;
        } else if (allTabMode === 'stocks') {
          totalItems = stocksData.length;
        } else {
          totalItems = allCoins.length + stocksData.length;
        }
        break;
      case 'co':
        totalItems = cnaTokens.length;
        break;
      case 'py':
        totalItems = playEarnings.length;
        break;
      case 'fun':
        totalItems = cnaTokens.length;
        break;
      case 'tickets':
        totalItems = tickets.length;
        break;
      case 'marketplace':
        totalItems = marketplaceItems.length;
        break;
    }
    return Math.ceil(totalItems / COINS_PER_PAGE);
  };

  const getDescription = () => {
    const isPy = activeTab === 'py';
    const formattedMarketCap = isPy ? formatAda(totalMarketCap) : formatCurrency(totalMarketCap);
    const formattedVolume = isPy ? formatAda(totalVolume) : formatCurrency(totalVolume);
    
    switch (activeTab) {
      case 'all':
        return `Market cap: ${formattedMarketCap} | Volume: ${formattedVolume} (Today)`;
      case 'co':
        return `Market cap: ${formattedMarketCap} | Volume: ${formattedVolume} (Today)`;
      case 'py':
        return `Total earned: ${formattedMarketCap} | 24h earnings: ${formattedVolume}`;
      case 'fun':
        return `Market cap: ${formattedMarketCap} | Volume: ${formattedVolume} (Today)`;
      case 'tickets':
        return `Available tickets: ${tickets.length} | IRL & NFT events`;
      case 'marketplace':
        return `Marketplace items: ${marketplaceItems.length} | Tickets & Services`;
      default:
        return '';
    }
  };

  const getTooltipText = (type: 'marketCap' | 'volume') => {
    switch (activeTab) {
      case 'all':
        return type === 'marketCap' 
          ? 'This 24 hour period from CoinGecko'
          : 'This 24 hour period from CoinGecko';
      case 'co':
        return type === 'marketCap'
          ? 'TapTools Marketcap'
          : 'TapTools Volume';
      case 'py':
        return type === 'marketCap'
          ? 'Total earnings from airdrop rewards'
          : '24h earnings from airdrop rewards';
      case 'fun':
        return type === 'marketCap'
          ? 'TapTools Marketcap'
          : 'TapTools Volume';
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

  const handleTabChange = async (tab: MarketTab) => {
    // Prevent access to PY tab if user hasn't connected
    if (tab === 'py' && !hasConnected) {
      return;
    }
    
    // Record tab view for popularity tracking
    const userId = user?.userId;
    await tabPopularityService.recordTabView(tab, userId);
    
    // Reload ordered tabs after recording view
    await loadOrderedTabs();
    
    setActiveTab(tab);
    setCurrentPage(1);
    calculateTotalMarketValue(allCoins, cnaTokens, coTokens, playEarnings, stocksData, tickets);
    
    // Check ticker data for the new tab
    try {
      const optimizedTickerService = OptimizedTickerService.getInstance();
      // Convert stocks to all for ticker data check
      const tickerTab = tab === 'stocks' ? 'all' : tab;
      const tickerData = await optimizedTickerService.getTickerData(tickerTab as 'all' | 'co' | 'py' | 'fun');
      setHasTickerData(tickerData.length > 0);
    } catch (error) {
      console.error('Error checking ticker data:', error);
      setHasTickerData(false);
    }
  };

  const handleAllTabModeChange = (mode: AllTabMode) => {
    setAllTabMode(mode);
    setCurrentPage(1);
    calculateTotalMarketValue(allCoins, cnaTokens, coTokens, playEarnings, stocksData, tickets);
  };

  // Load trophy data when trophy mode is active
  useEffect(() => {
    if (trophyMode) {
      loadTrophyData();
    }
  }, [trophyMode, trophyCategory]);

  const loadTrophyData = async () => {
    try {
      const trophyService = TrophyNFTService.getInstance();
      let trophies: any[] = [];

      switch (trophyCategory) {
        case 'all':
          // Get all trophies across all categories
          trophies = await getAllTrophies();
          break;
        case 'custom':
          // Get trophies allocated to custom widgets
          trophies = await getTrophiesForCategory('custom_widget');
          break;
        case 'queue':
          // Get trophies allocated to queue items
          trophies = await getTrophiesForCategory('queue');
          break;
        case 'oauth':
          // Get trophies allocated to OAuth providers
          trophies = await getTrophiesForCategory('oauth');
          break;
        case 'wallets':
          // Get trophies allocated to wallets/display
          trophies = await getTrophiesForCategory('wallet');
          break;
      }

      setTrophyData(trophies);
    } catch (error) {
      console.error('Error loading trophy data:', error);
      setTrophyData([]);
    }
  };

  const getAllTrophies = async () => {
    // Get all trophies from all categories
    const trophyService = TrophyNFTService.getInstance();
    const allTrophies = Array.from((trophyService as any).trophies?.values() || []);
    return allTrophies.map(t => ({
      id: t.trophyId,
      category: t.allocations?.[0]?.reason || 'all',
      count: 1,
      targetId: t.currentOwner,
      targetName: t.currentOwner,
    }));
  };

  const getTrophiesForCategory = async (category: string) => {
    const trophyService = TrophyNFTService.getInstance();
    const allTrophies = Array.from((trophyService as any).trophies?.values() || []);
    return allTrophies
      .filter(t => t.allocations?.some((a: any) => a.reason === category))
      .map(t => ({
        id: t.trophyId,
        category,
        count: 1,
        targetId: t.currentOwner,
        targetName: t.currentOwner,
      }));
  };

  const currentData = getCurrentData();
  const totalPages = getTotalPages();

  return (
    <View style={styles.container}>
      {/* Trophy Toggle - Top Left */}
      <View style={styles.trophyAdContainer}>
        <TouchableOpacity
          style={[styles.trophyToggle, trophyMode && styles.trophyToggleActive]}
          onPress={() => {
            setTrophyMode(!trophyMode);
            setAdMode(false);
          }}
        >
          <Ionicons 
            name="trophy" 
            size={24} 
            color={trophyMode ? "#F59E0B" : "#6B7280"} 
          />
          {trophyMode && (
            <View style={styles.trophyToggleBadge}>
              <Ionicons name="checkmark" size={12} color="#fff" />
            </View>
          )}
        </TouchableOpacity>
        
        {/* AD Tab - Next to Trophy */}
        <TouchableOpacity
          style={[styles.adToggle, adMode && styles.adToggleActive]}
          onPress={() => {
            setAdMode(!adMode);
            setTrophyMode(false);
          }}
        >
          <Text style={[styles.adToggleText, adMode && styles.adToggleTextActive]}>AD</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>
            {trophyMode ? 'TROPHIES' : 'COINS'}
          </Text>
          <View style={styles.descriptionContainer}>
            <TouchableOpacity
              style={styles.descriptionText}
              onPressIn={() => setShowMarketCapTooltip(true)}
              onPressOut={() => setShowMarketCapTooltip(false)}
            >
              <Text style={styles.descriptionText}>
                {activeTab === 'py' ? 'Total earned:' : 'Market cap:'} <Text style={styles.boldText}>{activeTab === 'py' ? formatAda(totalMarketCap) : formatCurrency(totalMarketCap)}</Text>
              </Text>
            </TouchableOpacity>
            <Text style={styles.descriptionText}> | </Text>
            <TouchableOpacity
              style={styles.descriptionText}
              onPressIn={() => setShowVolumeTooltip(true)}
              onPressOut={() => setShowVolumeTooltip(false)}
            >
              <Text style={styles.descriptionText}>
                {activeTab === 'py' ? '24h earnings:' : 'Volume:'} <Text style={styles.boldText}>{activeTab === 'py' ? formatAda(totalVolume) : formatCurrency(totalVolume)}</Text>
              </Text>
            </TouchableOpacity>
            {activeTab !== 'py' && <Text style={styles.descriptionText}> (Today)</Text>}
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

        {/* Global Fear & Greed Index - Next to Coin Markets text on the right */}
        {globalFearGreed && (
          <View style={styles.fearGreedContainer}>
            <FearGreedBadge value={globalFearGreed} size="large" />
          </View>
        )}

        {/* Consolidated Settings Bar - Now on the right */}
        <View style={styles.settingsBar}>
          {/* Trophy Category Toggles - Show when trophy mode is active */}
          {trophyMode ? (
          <View style={styles.settingsGroup}>
            <TouchableOpacity
                style={[styles.settingButton, trophyCategory === 'all' && styles.settingButtonActive]}
                onPress={() => setTrophyCategory('all')}
            >
                <Text style={[styles.settingButtonText, trophyCategory === 'all' && styles.settingButtonTextActive]}>
                ALL
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.settingButton, trophyCategory === 'custom' && styles.settingButtonActive]}
                onPress={() => setTrophyCategory('custom')}
            >
                <Text style={[styles.settingButtonText, trophyCategory === 'custom' && styles.settingButtonTextActive]}>
                  CUSTOM
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.settingButton, trophyCategory === 'queue' && styles.settingButtonActive]}
                onPress={() => setTrophyCategory('queue')}
            >
                <Text style={[styles.settingButtonText, trophyCategory === 'queue' && styles.settingButtonTextActive]}>
                  QUEUE
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.settingButton, trophyCategory === 'oauth' && styles.settingButtonActive]}
                onPress={() => setTrophyCategory('oauth')}
              >
                <Text style={[styles.settingButtonText, trophyCategory === 'oauth' && styles.settingButtonTextActive]}>
                  OAUTH
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.settingButton, trophyCategory === 'wallets' && styles.settingButtonActive]}
                onPress={() => setTrophyCategory('wallets')}
              >
                <Text style={[styles.settingButtonText, trophyCategory === 'wallets' && styles.settingButtonTextActive]}>
                  WALLETS
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Tab Buttons - Ordered by Popularity (View Count Descending) */}
              <View style={styles.settingsGroup}>
                {orderedTabs.length > 0 ? (
                  // Render tabs in popularity order with view counts
                  orderedTabs.map((tab) => {
                    const tabLabels: Record<MarketTab, string> = {
                      'all': 'ALL',
                      'co': 'CO',
                      'py': 'Py',
                      'fun': 'FUN',
                      'ticker': 'TICKER',
                      'tickets': 'TICKETS',
                      'marketplace': 'MARKETPLACE',
                      'stocks': 'STOCKS',
                      'cloud': 'CLOUD',
                      'collab': 'COLLAB',
                    };

                    const viewCount = tabViewCounts.get(tab) || 0;

                    return (
                      <TouchableOpacity
                        key={tab}
                        style={[styles.settingButton, activeTab === tab && styles.settingButtonActive]}
                        onPress={() => handleTabChange(tab)}
                      >
                        <View style={styles.tabButtonContent}>
                          <Text style={[styles.settingButtonText, activeTab === tab && styles.settingButtonTextActive]}>
                            {tabLabels[tab]}
                          </Text>
                          {viewCount > 0 && (
                            <Text style={[styles.tabViewCount, activeTab === tab && styles.tabViewCountActive]}>
                              {viewCount}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })
                ) : null}
              </View>

              <View style={styles.divider} />
            </>
          )}

          {/* Crypto-only view */}
          {activeTab === 'all' && (
            <View style={styles.toggleGroup}>
              <TouchableOpacity
                style={[styles.toggleButton, true && styles.toggleButtonActive]}
                onPress={() => handleAllTabModeChange('crypto')}
              >
                <Ionicons name="logo-bitcoin" size={16} color="#3154A5" />
                <Text style={styles.toggleButtonText}>Crypto</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Airdropping Toggle (all except ALL tab) */}
          {activeTab !== 'all' && (
            <TouchableOpacity
              style={[styles.toggleButton, airdroppingEnabled && styles.toggleButtonActive]}
              onPress={() => setAirdroppingEnabled(!airdroppingEnabled)}
            >
              <Ionicons name={airdroppingEnabled ? "gift" : "gift-outline"} size={16} color="#3154A5" />
              <Text style={styles.toggleButtonText}>Airdropping</Text>
              <Text style={[styles.toggleStatusText, airdroppingEnabled && styles.toggleStatusTextActive]}>
                {airdroppingEnabled ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Bitcoin Toggle (filters BTC across tabs) */}
          <TouchableOpacity
            style={[styles.toggleButton, btcOnly && styles.toggleButtonActive]}
            onPress={() => setBtcOnly(!btcOnly)}
          >
            <Ionicons name="logo-bitcoin" size={16} color="#3154A5" />
            <Text style={styles.toggleButtonText}>Bitcoin</Text>
            <Text style={[styles.toggleStatusText, btcOnly && styles.toggleStatusTextActive]}>
              {btcOnly ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>

          {/* Stables Toggle (filters stablecoins across tabs) */}
          <TouchableOpacity
            style={[styles.toggleButton, stablesOnly && styles.toggleButtonActive]}
            onPress={() => setStablesOnly(!stablesOnly)}
          >
            <Ionicons name={stablesOnly ? "cash" : "cash-outline"} size={16} color="#3154A5" />
            <Text style={styles.toggleButtonText}>Stables</Text>
            <Text style={[styles.toggleStatusText, stablesOnly && styles.toggleStatusTextActive]}>
              {stablesOnly ? 'ON' : 'OFF'}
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
        ) : activeTab === 'stocks' ? (
          <View style={styles.stocksContainer}>
            <View style={styles.stocksHeader}>
              <Ionicons name="trending-up" size={32} color="#3154A5" />
              <Text style={styles.stocksTitle}>Platform Statistics</Text>
              <Text style={styles.stocksSubtitle}>
                Real-time data from our ecosystem
              </Text>
            </View>
            
            <AppStatisticsDisplay isAuthenticated={isAuthenticated} />
            
            <View style={styles.stocksPetitionSection}>
              <View style={styles.petitionCard}>
                <Text style={styles.petitionTitle}>Stocks Coming Soon!</Text>
                <Text style={styles.petitionDescription}>
                  Tokenized stocks will be available soon. Help us prioritize which stocks to add first!
                </Text>
                
                <View style={styles.petitionStats}>
                  <Text style={styles.petitionCount}>{stocksPetitionCount.toLocaleString()}</Text>
                  <Text style={styles.petitionLabel}>people have petitioned</Text>
                </View>
                
                <TouchableOpacity
                  style={[
                    styles.petitionButton,
                    (!isAuthenticated || hasPetitioned || petitionLoading) && styles.petitionButtonDisabled
                  ]}
                  onPress={handleStocksPetition}
                  disabled={!isAuthenticated || hasPetitioned || petitionLoading}
                >
                  {petitionLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : hasPetitioned ? (
                    <>
                      <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                      <Text style={styles.petitionButtonText}>Petitioned!</Text>
                    </>
                  ) : !isAuthenticated ? (
                    <>
                      <Ionicons name="log-in" size={20} color="#FFFFFF" />
                      <Text style={styles.petitionButtonText}>Login to Petition</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="thumbs-up" size={20} color="#FFFFFF" />
                      <Text style={styles.petitionButtonText}>Petition for Stocks</Text>
                    </>
                  )}
                </TouchableOpacity>
                
                <Text style={styles.popularRequests}>
                  Popular requests: AAPL, TSLA, GOOGL, MSFT, AMZN
                </Text>
              </View>
              
              {/* Snekx Tokenization Section */}
              <View style={styles.snekxSection}>
                <View style={styles.snekxCard}>
                  <Text style={styles.snekxTitle}>Want to earn extra on your stock?</Text>
                  <Text style={styles.snekxDescription}>
                    Tokenise your brand at Snekx! Create your own Cardano token instantly and start earning from trading activity.
                  </Text>
                  
                  <TouchableOpacity
                    style={styles.snekxButton}
                    onPress={() => {
                      // Open Snekx mint page
                      Linking.openURL('https://snekx.io/mint');
                    }}
                  >
                    <Ionicons name="diamond" size={20} color="#FFFFFF" />
                    <Text style={styles.snekxButtonText}>Create Token on Snekx</Text>
                    <Ionicons name="open-outline" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                  
                  <View style={styles.snekxFeatures}>
                    <Text style={styles.snekxFeature}>• Instant token creation</Text>
                    <Text style={styles.snekxFeature}>• Enhanced verification available</Text>
                    <Text style={styles.snekxFeature}>• Earn from trading activity</Text>
                    <Text style={styles.snekxFeature}>• Full Cardano ecosystem integration</Text>
                  </View>
                </View>
              </View>

              {/* Mint Section with Stripe Bridge */}
              <View style={styles.mintSection}>
                <View style={styles.mintCard}>
                  <View style={styles.mintHeader}>
                    <Ionicons name="cube" size={24} color="#3154A5" />
                    <Text style={styles.mintTitle}>Mint Section</Text>
                  </View>
                  <Text style={styles.mintDescription}>
                    Bridge funds from Stripe to start minting tokens and NFTs on Cardano
                  </Text>
                  
                  <TouchableOpacity
                    style={[styles.stripeBridgeButton, stripeBridgeLoading && styles.stripeBridgeButtonDisabled]}
                    onPress={handleStripeBridge}
                    disabled={stripeBridgeLoading}
                  >
                    {stripeBridgeLoading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="card" size={20} color="#FFFFFF" />
                        <Text style={styles.stripeBridgeButtonText}>Bridge by Stripe</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  
                  <View style={styles.mintFeatures}>
                    <Text style={styles.mintFeature}>• Secure credit card payments</Text>
                    <Text style={styles.mintFeature}>• Instant fund bridging</Text>
                    <Text style={styles.mintFeature}>• Support for token and NFT minting</Text>
                    <Text style={styles.mintFeature}>• Seamless Cardano integration</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        ) : activeTab === 'ticker' ? (
          <TickerVotingPage
            marketType="ticker"
            onClose={() => {}}
          />
        ) : activeTab === 'tickets' ? (
          <TicketList
            tickets={tickets}
            onPressTicket={handlePressCoin}
            onToggleFavorite={(ticketId) => {
              setTicketFavorites(prev => {
                const newFavorites = new Set(prev);
                if (newFavorites.has(ticketId)) {
                  newFavorites.delete(ticketId);
                } else {
                  newFavorites.add(ticketId);
                }
                return newFavorites;
              });
            }}
            favorites={ticketFavorites}
            loading={loading}
            onRefresh={loadTickets}
          />
        ) : activeTab === 'marketplace' ? (
          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
            {marketplaceItems.map((item) => (
              <UnifiedMarketplaceCard
                key={item.id}
                item={item}
                onPress={handlePressCoin}
                onFavorite={(itemId) => {
                  setMarketplaceFavorites(prev => {
                    const newFavorites = new Set(prev);
                    if (newFavorites.has(itemId)) {
                      newFavorites.delete(itemId);
                    } else {
                      newFavorites.add(itemId);
                    }
                    return newFavorites;
                  });
                }}
                isFavorite={marketplaceFavorites.has(item.id)}
              />
            ))}
          </ScrollView>
        ) : trophyMode ? (
          /* Trophy View */
          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
            {trophyData.length > 0 ? (
              trophyData.map((trophy, index) => (
                <View key={trophy.id || index} style={styles.trophyCard}>
                  <View style={styles.trophyCardLeft}>
                    <Ionicons name="trophy" size={24} color="#F59E0B" />
                    <View style={styles.trophyCardInfo}>
                      <Text style={styles.trophyCardName}>{trophy.targetName || 'Unknown'}</Text>
                      <Text style={styles.trophyCardCategory}>{trophy.category}</Text>
                    </View>
                  </View>
                  <View style={styles.trophyCardRight}>
                    <Text style={styles.trophyCardCount}>
                      🏆 {formatTrophyCount(trophy.count || 1)}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="trophy-outline" size={48} color="#D1D5DB" />
                <Text style={styles.emptyText}>No trophies found for this category</Text>
              </View>
            )}
          </ScrollView>
        ) : adMode ? (
          /* AD Mode - Active ADs ordered per page in 60 min time slots */
          <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
            <View style={styles.adModeContainer}>
              <Text style={styles.adModeTitle}>Active ADs</Text>
              <Text style={styles.adModeSubtitle}>
                Order per page in 60 min time slots
              </Text>
              {/* Search mechanic to search your time */}
              <View style={styles.adSearchContainer}>
                <TextInput
                  style={styles.adSearchInput}
                  placeholder="Search time slot (e.g., 14:00)"
                  value={adTimeSlot}
                  onChangeText={setAdTimeSlot}
                />
                <TouchableOpacity style={styles.adSearchButton}>
                  <Ionicons name="search" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              {/* AD slots would be rendered here */}
              <View style={styles.emptyContainer}>
                <Ionicons name="megaphone-outline" size={48} color="#D1D5DB" />
                <Text style={styles.emptyText}>No active ADs found</Text>
              </View>
            </View>
          </ScrollView>
        ) : activeTab === 'collab' ? (
          <CollabList currentSiteId={user?.siteId} />
        ) : activeTab === 'cloud' ? (
          <View style={styles.cloudTabContainer}>
            {/* Toggle: $ Made <-> Network Size (PB) */}
            <View style={styles.cloudToggle}>
              <TouchableOpacity
                style={[styles.toggleButton, cloudSortBy === 'revenue' && styles.toggleButtonActive]}
                onPress={() => setCloudSortBy('revenue')}
              >
                <Text style={[styles.toggleButtonText, cloudSortBy === 'revenue' && styles.toggleButtonTextActive]}>
                  $ Made
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleButton, cloudSortBy === 'networkSize' && styles.toggleButtonActive]}
                onPress={() => setCloudSortBy('networkSize')}
              >
                <Text style={[styles.toggleButtonText, cloudSortBy === 'networkSize' && styles.toggleButtonTextActive]}>
                  Network Size (PB)
                </Text>
              </TouchableOpacity>
            </View>
            <CloudExpansionView sortBy={cloudSortBy} />
          </View>
        ) : currentData.length > 0 ? (
          <>
            {/* Stocks mode removed */}
            
            <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
            <CoinList 
              assets={currentData} 
              onPressCoin={handlePressCoin}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              showCOStats={true}
              currentTab={activeTab}
            />
            
            {/* Holder Leaderboard - only show on ALL tab */}
            {activeTab === 'all' && holderLeaderboard.length > 0 && (
              <View style={styles.leaderboardSection}>
                <Text style={styles.leaderboardTitle}>Top Holders</Text>
                <Text style={styles.leaderboardSubtitle}>Combined crypto & stock holdings</Text>
                {holderLeaderboard.map((holder, index) => (
                  <View key={holder.id} style={styles.leaderboardRow}>
                    <View style={styles.leaderboardLeft}>
                      <Text style={styles.leaderboardRank}>#{index + 1}</Text>
                      <View style={styles.leaderboardInfo}>
                        <Text style={styles.leaderboardName}>{holder.name}</Text>
                        <Text style={styles.leaderboardSymbol}>{holder.symbol} • {holder.type}</Text>
                      </View>
                    </View>
                    <Text style={styles.leaderboardValue}>
                      ${(holder.value / 1000000).toFixed(1)}M
                    </Text>
                  </View>
                ))}
              </View>
            )}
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

      {/* Ticker Voting Modal */}
      <TickerVotingPage
        marketType={activeTab as 'all' | 'co' | 'py' | 'fun'}
        onClose={() => setShowTickerVoting(false)}
      />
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
  fearGreedContainer: {
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
  toggleGroup: {
    flexDirection: 'row',
    gap: 4 as any,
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
  toggleButtonTextActive: {
    color: '#FFFFFF',
  },
  cloudTabContainer: {
    flex: 1,
  },
  cloudToggle: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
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
  leaderboardSection: {
    marginTop: 24,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  leaderboardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  leaderboardSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  leaderboardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  leaderboardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  leaderboardRank: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    minWidth: 30,
    marginRight: 12,
  },
  leaderboardInfo: {
    flex: 1,
  },
  leaderboardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  leaderboardSymbol: {
    fontSize: 12,
    color: '#6B7280',
  },
  leaderboardValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3154A5',
  },
  snekxContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  snekxButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
  },
  snekxButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  stocksContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  stocksHeader: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  stocksTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  stocksSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  stocksPetitionSection: {
    padding: 16,
  },
  petitionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  petitionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  petitionDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  popularRequests: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 16,
    fontStyle: 'italic',
  },
  comingSoonContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  comingSoonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    maxWidth: 400,
    width: '100%',
  },
  comingSoonTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 12,
    textAlign: 'center',
  },
  comingSoonDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  petitionSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  petitionStats: {
    alignItems: 'center',
    marginBottom: 20,
  },
  petitionCount: {
    fontSize: 36,
    fontWeight: '800',
    color: '#3154A5',
    marginBottom: 4,
  },
  petitionLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  petitionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    gap: 8,
    minWidth: 200,
  },
  petitionButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  petitionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  comingSoonNote: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  snekxSection: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  snekxCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  snekxTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#8B5CF6',
    marginBottom: 8,
    textAlign: 'center',
  },
  snekxDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  snekxFeatures: {
    alignItems: 'flex-start',
    width: '100%',
  },
  snekxFeature: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    lineHeight: 16,
  },
  mintSection: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  mintCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  mintHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  mintTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3154A5',
    textAlign: 'center',
  },
  mintDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  stripeBridgeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#635BFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
    minWidth: 200,
  },
  stripeBridgeButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.6,
  },
  stripeBridgeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  mintFeatures: {
    alignItems: 'flex-start',
    width: '100%',
    marginTop: 16,
  },
  mintFeature: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    lineHeight: 16,
  },
  tickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  tickerButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  trophyToggle: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 1000,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  trophyToggleActive: {
    borderColor: '#F59E0B',
    backgroundColor: '#FEF3C7',
  },
  trophyAdContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 1000,
    flexDirection: 'row',
    gap: 8,
  },
  trophyToggleBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  adToggle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  adToggleActive: {
    borderColor: '#3154A5',
    backgroundColor: '#EFF6FF',
  },
  adToggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  adToggleTextActive: {
    color: '#3154A5',
  },
  copyTabContainer: {
    padding: 16,
  },
  copyTabTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  copyTabSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },
  copyLevelCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  copyLevelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  copyLevelCoin: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  copyLevelName: {
    fontSize: 14,
    color: '#6B7280',
  },
  copyLevelStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  copyLevelStat: {
    alignItems: 'center',
  },
  copyLevelStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  copyLevelStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  adModeContainer: {
    padding: 16,
  },
  adModeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  adModeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },
  adSearchContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  adSearchInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    fontSize: 14,
  },
  adSearchButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  trophyCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  trophyCardInfo: {
    flex: 1,
  },
  trophyCardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  trophyCardCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  trophyCardRight: {
    alignItems: 'flex-end',
  },
  trophyCardCount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F59E0B',
  },
  tabButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabViewCount: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 20,
    textAlign: 'center',
  },
  tabViewCountActive: {
    color: '#FFFFFF',
    backgroundColor: '#3154A5',
  },
});

export default MarketSection;
