import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import TickerVotingService from '../services/TickerVotingService';

interface TickerVote {
  id: string;
  symbol: string;
  name: string;
  image: string;
  votes: number;
  rank: number;
  userVoted: boolean;
  price?: number;
  priceChange24h?: number;
}

interface TickerVotingPageProps {
  marketType: 'all' | 'co' | 'py' | 'fun' | 'ticker';
  onClose: () => void;
}

const TickerVotingPage: React.FC<TickerVotingPageProps> = ({ marketType, onClose }) => {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const [tickers, setTickers] = useState<TickerVote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userVotes, setUserVotes] = useState<Set<string>>(new Set());
  const [dailyVotesUsed, setDailyVotesUsed] = useState(0);
  const [timeUntilReset, setTimeUntilReset] = useState('');

  const MAX_DAILY_VOTES = 3;
  const RESET_TIME_UTC = '00:00';

  useEffect(() => {
    loadTickerData();
    loadUserVotes();
    startCountdown();
  }, [marketType]);

  const loadTickerData = async () => {
    try {
      setLoading(true);
      
      const tickerService = TickerVotingService.getInstance();
      const tickers = await tickerService.getTickerData(marketType);
      setTickers(tickers);
    } catch (error) {
      console.error('Error loading ticker data:', error);
      Alert.alert('Error', 'Failed to load ticker data');
    } finally {
      setLoading(false);
    }
  };

  const loadUserVotes = async () => {
    try {
      const tickerService = TickerVotingService.getInstance();
      const stats = await tickerService.getDailyVoteStats();
      
      setUserVotes(new Set(stats.votedTickers));
      setDailyVotesUsed(stats.votesUsed);
    } catch (error) {
      console.error('Error loading user votes:', error);
    }
  };

  const startCountdown = () => {
    const updateCountdown = () => {
      const now = new Date();
      const utcNow = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));
      const tomorrow = new Date(utcNow);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      tomorrow.setUTCHours(0, 0, 0, 0);
      
      const timeDiff = tomorrow.getTime() - utcNow.getTime();
      const hours = Math.floor(timeDiff / (1000 * 60 * 60));
      const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);
      
      setTimeUntilReset(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    
    return () => clearInterval(interval);
  };

  const handleVote = async (tickerId: string) => {
    try {
      const tickerService = TickerVotingService.getInstance();
      
      // Check if user can vote
      const canVote = await tickerService.canUserVote();
      if (!canVote) {
        Alert.alert(
          'Daily Vote Limit Reached',
          `You can only vote ${MAX_DAILY_VOTES} times per day. Votes reset at ${RESET_TIME_UTC} UTC.`
        );
        return;
      }

      // Check if already voted for this ticker
      const hasVoted = await tickerService.hasUserVotedForTicker(tickerId);
      if (hasVoted) {
        Alert.alert('Already Voted', 'You have already voted for this ticker today.');
        return;
      }

      // Submit vote
      await tickerService.submitVote(tickerId, marketType);
      
      // Update local state
      setTickers(prev => prev.map(ticker => 
        ticker.id === tickerId 
          ? { ...ticker, votes: ticker.votes + 1, userVoted: true }
          : ticker
      ));
      
      setUserVotes(prev => new Set([...prev, tickerId]));
      setDailyVotesUsed(prev => prev + 1);
      
      Alert.alert('Vote Submitted', 'Your vote has been recorded!');
    } catch (error) {
      console.error('Error submitting vote:', error);
      Alert.alert('Error', error.message || 'Failed to submit vote. Please try again.');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTickerData();
    setRefreshing(false);
  };

  const getMarketTypeTitle = () => {
    switch (marketType) {
      case 'all': return 'All Coins Ticker Vote';
      case 'co': return 'CO Tokens Ticker Vote';
      case 'py': return 'Py Tokens Ticker Vote';
      case 'fun': return 'Fun Tokens Ticker Vote';
      case 'ticker': return 'Ticker Vote';
      default: return 'Ticker Vote';
    }
  };

  const getMarketTypeDescription = () => {
    switch (marketType) {
      case 'all': return 'Vote for your favorite cryptocurrencies';
      case 'co': return 'Vote for CO ecosystem tokens';
      case 'py': return 'Vote for Play reward tokens';
      case 'fun': return 'Vote for fun and community tokens';
      case 'ticker': return 'Vote for your favorite tickers across all categories';
      default: return 'Cast your daily votes';
    }
  };

  const formatPrice = (price: number) => {
    if (price >= 1) return `$${price.toFixed(2)}`;
    if (price >= 0.01) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(6)}`;
  };

  const formatPriceChange = (change: number) => {
    const isPositive = change >= 0;
    return `${isPositive ? '+' : ''}${change.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {getMarketTypeTitle()}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>
            Loading ticker data...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {getMarketTypeTitle()}
        </Text>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={theme.colors.text} />
        </TouchableOpacity>
      </View>

      <View style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
          {getMarketTypeDescription()}
        </Text>
        <Text style={[styles.infoDescription, { color: theme.colors.textSecondary }]}>
          Vote for your top 3 favorite tickers daily. Votes reset at {RESET_TIME_UTC} UTC.
        </Text>
        
        <View style={styles.voteInfo}>
          <View style={styles.voteStats}>
            <Text style={[styles.voteCount, { color: theme.colors.primary }]}>
              {dailyVotesUsed}/{MAX_DAILY_VOTES}
            </Text>
            <Text style={[styles.voteLabel, { color: theme.colors.textSecondary }]}>
              votes used today
            </Text>
          </View>
          
          <View style={styles.resetInfo}>
            <Ionicons name="time" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.resetText, { color: theme.colors.textSecondary }]}>
              Resets in {timeUntilReset}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {tickers.map((ticker, index) => (
          <View key={ticker.id} style={[styles.tickerCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.tickerLeft}>
              <Text style={[styles.rank, { color: theme.colors.textSecondary }]}>
                #{ticker.rank}
              </Text>
              
              <View style={styles.tickerImage}>
                <Text style={styles.tickerImageText}>
                  {ticker.symbol.charAt(0)}
                </Text>
              </View>
              
              <View style={styles.tickerInfo}>
                <Text style={[styles.tickerSymbol, { color: theme.colors.text }]}>
                  {ticker.symbol}
                </Text>
                <Text style={[styles.tickerName, { color: theme.colors.textSecondary }]}>
                  {ticker.name}
                </Text>
                
                {ticker.price && (
                  <View style={styles.priceInfo}>
                    <Text style={[styles.price, { color: theme.colors.text }]}>
                      {formatPrice(ticker.price)}
                    </Text>
                    {ticker.priceChange24h && (
                      <Text style={[
                        styles.priceChange,
                        { color: ticker.priceChange24h >= 0 ? '#10B981' : '#EF4444' }
                      ]}>
                        {formatPriceChange(ticker.priceChange24h)}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            </View>

            <View style={styles.tickerRight}>
              <View style={styles.voteSection}>
                <Text style={[styles.voteCount, { color: theme.colors.primary }]}>
                  {ticker.votes.toLocaleString()}
                </Text>
                <Text style={[styles.voteLabel, { color: theme.colors.textSecondary }]}>
                  votes
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.voteButton,
                  { backgroundColor: ticker.userVoted ? '#10B981' : theme.colors.primary },
                  (dailyVotesUsed >= MAX_DAILY_VOTES && !ticker.userVoted) && styles.voteButtonDisabled
                ]}
                onPress={() => handleVote(ticker.id)}
                disabled={ticker.userVoted || dailyVotesUsed >= MAX_DAILY_VOTES}
              >
                {ticker.userVoted ? (
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                ) : (
                  <Ionicons name="thumbs-up" size={20} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {tickers.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="bar-chart" size={48} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No tickers available for this market type
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  infoCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  voteInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  voteStats: {
    alignItems: 'center',
  },
  voteCount: {
    fontSize: 24,
    fontWeight: '700',
  },
  voteLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  resetInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  resetText: {
    fontSize: 12,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  tickerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rank: {
    fontSize: 16,
    fontWeight: '600',
    minWidth: 30,
    marginRight: 12,
  },
  tickerImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  tickerImageText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  tickerInfo: {
    flex: 1,
  },
  tickerSymbol: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  tickerName: {
    fontSize: 14,
    marginBottom: 4,
  },
  priceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  price: {
    fontSize: 14,
    fontWeight: '600',
  },
  priceChange: {
    fontSize: 12,
    fontWeight: '600',
  },
  tickerRight: {
    alignItems: 'center',
    gap: 8,
  },
  voteSection: {
    alignItems: 'center',
  },
  voteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voteButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
  },
});

export default TickerVotingPage;
