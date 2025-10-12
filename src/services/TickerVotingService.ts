import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TickerVote {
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

export interface UserVote {
  tickerId: string;
  marketType: 'all' | 'co' | 'py' | 'fun';
  timestamp: number;
  date: string; // YYYY-MM-DD format
}

export interface DailyVoteStats {
  date: string;
  votesUsed: number;
  maxVotes: number;
  votedTickers: string[];
}

class TickerVotingService {
  private static instance: TickerVotingService;
  private readonly MAX_DAILY_VOTES = 3;
  private readonly VOTE_RESET_HOUR_UTC = 0; // 00:00 UTC

  static getInstance(): TickerVotingService {
    if (!TickerVotingService.instance) {
      TickerVotingService.instance = new TickerVotingService();
    }
    return TickerVotingService.instance;
  }

  // Get current date in UTC
  private getCurrentDateUTC(): string {
    const now = new Date();
    const utcDate = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));
    return utcDate.toISOString().split('T')[0];
  }

  // Check if it's a new day (past 00:00 UTC)
  private isNewDay(): boolean {
    const now = new Date();
    const utcNow = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));
    return utcNow.getUTCHours() >= this.VOTE_RESET_HOUR_UTC;
  }

  // Get user's daily vote stats
  async getDailyVoteStats(): Promise<DailyVoteStats> {
    try {
      const currentDate = this.getCurrentDateUTC();
      const storedStats = await AsyncStorage.getItem(`daily_votes_${currentDate}`);
      
      if (storedStats) {
        return JSON.parse(storedStats);
      }

      // Return default stats for new day
      return {
        date: currentDate,
        votesUsed: 0,
        maxVotes: this.MAX_DAILY_VOTES,
        votedTickers: [],
      };
    } catch (error) {
      console.error('Error getting daily vote stats:', error);
      return {
        date: this.getCurrentDateUTC(),
        votesUsed: 0,
        maxVotes: this.MAX_DAILY_VOTES,
        votedTickers: [],
      };
    }
  }

  // Check if user can vote (has remaining votes)
  async canUserVote(): Promise<boolean> {
    try {
      const stats = await this.getDailyVoteStats();
      return stats.votesUsed < stats.maxVotes;
    } catch (error) {
      console.error('Error checking if user can vote:', error);
      return false;
    }
  }

  // Check if user has voted for specific ticker today
  async hasUserVotedForTicker(tickerId: string): Promise<boolean> {
    try {
      const stats = await this.getDailyVoteStats();
      return stats.votedTickers.includes(tickerId);
    } catch (error) {
      console.error('Error checking if user voted for ticker:', error);
      return false;
    }
  }

  // Submit a vote for a ticker
  async submitVote(tickerId: string, marketType: 'all' | 'co' | 'py' | 'fun'): Promise<boolean> {
    try {
      const stats = await this.getDailyVoteStats();
      
      // Check if user can vote
      if (stats.votesUsed >= stats.maxVotes) {
        throw new Error('Daily vote limit reached');
      }

      // Check if already voted for this ticker
      if (stats.votedTickers.includes(tickerId)) {
        throw new Error('Already voted for this ticker today');
      }

      // Create vote record
      const vote: UserVote = {
        tickerId,
        marketType,
        timestamp: Date.now(),
        date: this.getCurrentDateUTC(),
      };

      // Update daily stats
      const updatedStats: DailyVoteStats = {
        ...stats,
        votesUsed: stats.votesUsed + 1,
        votedTickers: [...stats.votedTickers, tickerId],
      };

      // Store updated stats
      await AsyncStorage.setItem(`daily_votes_${stats.date}`, JSON.stringify(updatedStats));

      // Store individual vote
      const votes = await this.getUserVotes();
      votes.push(vote);
      await AsyncStorage.setItem('user_votes', JSON.stringify(votes));

      // Submit to backend (mock implementation)
      await this.submitVoteToBackend(vote);

      return true;
    } catch (error) {
      console.error('Error submitting vote:', error);
      throw error;
    }
  }

  // Get all user votes
  async getUserVotes(): Promise<UserVote[]> {
    try {
      const storedVotes = await AsyncStorage.getItem('user_votes');
      return storedVotes ? JSON.parse(storedVotes) : [];
    } catch (error) {
      console.error('Error getting user votes:', error);
      return [];
    }
  }

  // Get votes for specific market type
  async getVotesForMarketType(marketType: 'all' | 'co' | 'py' | 'fun'): Promise<UserVote[]> {
    try {
      const allVotes = await this.getUserVotes();
      return allVotes.filter(vote => vote.marketType === marketType);
    } catch (error) {
      console.error('Error getting votes for market type:', error);
      return [];
    }
  }

  // Get ticker data for market type
  async getTickerData(marketType: 'all' | 'co' | 'py' | 'fun'): Promise<TickerVote[]> {
    try {
      // Mock data - replace with real API call
      const allTickers: TickerVote[] = [
        {
          id: 'ada',
          symbol: 'ADA',
          name: 'Cardano',
          image: 'https://cryptologos.cc/logos/cardano-ada-logo.png',
          votes: 1247,
          rank: 1,
          userVoted: false,
          price: 0.4521,
          priceChange24h: 5.2,
        },
        {
          id: 'btc',
          symbol: 'BTC',
          name: 'Bitcoin',
          image: 'https://cryptologos.cc/logos/bitcoin-btc-logo.png',
          votes: 892,
          rank: 2,
          userVoted: false,
          price: 42150,
          priceChange24h: -2.1,
        },
        {
          id: 'eth',
          symbol: 'ETH',
          name: 'Ethereum',
          image: 'https://cryptologos.cc/logos/ethereum-eth-logo.png',
          votes: 654,
          rank: 3,
          userVoted: false,
          price: 2650,
          priceChange24h: 3.7,
        },
        {
          id: 'co',
          symbol: 'CO',
          name: 'CO Token',
          image: 'https://via.placeholder.com/32x32/3154A5/FFFFFF?text=CO',
          votes: 423,
          rank: 4,
          userVoted: false,
          price: 0.001,
          priceChange24h: 12.5,
        },
        {
          id: 'py',
          symbol: 'PY',
          name: 'Play Token',
          image: 'https://via.placeholder.com/32x32/10B981/FFFFFF?text=PY',
          votes: 312,
          rank: 5,
          userVoted: false,
          price: 0.0005,
          priceChange24h: 8.3,
        },
      ];

      // Filter based on market type
      let filteredTickers = allTickers;
      if (marketType === 'co') {
        filteredTickers = allTickers.filter(ticker => 
          ticker.symbol === 'CO' || ticker.symbol === 'ADA'
        );
      } else if (marketType === 'py') {
        filteredTickers = allTickers.filter(ticker => 
          ticker.symbol === 'PY' || ticker.symbol === 'ADA'
        );
      } else if (marketType === 'fun') {
        filteredTickers = allTickers.filter(ticker => 
          ['ADA', 'BTC', 'ETH'].includes(ticker.symbol)
        );
      }

      // Check which tickers user has voted for today
      const stats = await this.getDailyVoteStats();
      const updatedTickers = filteredTickers.map(ticker => ({
        ...ticker,
        userVoted: stats.votedTickers.includes(ticker.id),
      }));

      // Sort by votes (descending)
      return updatedTickers.sort((a, b) => b.votes - a.votes);
    } catch (error) {
      console.error('Error getting ticker data:', error);
      return [];
    }
  }

  // Submit vote to backend (mock implementation)
  private async submitVoteToBackend(vote: UserVote): Promise<void> {
    try {
      // Mock API call - replace with real implementation
      console.log('Submitting vote to backend:', vote);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock success response
      return;
    } catch (error) {
      console.error('Error submitting vote to backend:', error);
      throw error;
    }
  }

  // Get top 3 tickers for the day (resets at 00:00 UTC)
  async getTop3Tickers(marketType: 'all' | 'co' | 'py' | 'fun'): Promise<TickerVote[]> {
    try {
      const tickers = await this.getTickerData(marketType);
      return tickers.slice(0, 3);
    } catch (error) {
      console.error('Error getting top 3 tickers:', error);
      return [];
    }
  }

  // Reset daily votes (called at 00:00 UTC)
  async resetDailyVotes(): Promise<void> {
    try {
      const currentDate = this.getCurrentDateUTC();
      const newStats: DailyVoteStats = {
        date: currentDate,
        votesUsed: 0,
        maxVotes: this.MAX_DAILY_VOTES,
        votedTickers: [],
      };

      await AsyncStorage.setItem(`daily_votes_${currentDate}`, JSON.stringify(newStats));
    } catch (error) {
      console.error('Error resetting daily votes:', error);
    }
  }

  // Get voting history for user
  async getVotingHistory(): Promise<{ [date: string]: DailyVoteStats }> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const voteKeys = keys.filter(key => key.startsWith('daily_votes_'));
      
      const history: { [date: string]: DailyVoteStats } = {};
      
      for (const key of voteKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const stats: DailyVoteStats = JSON.parse(data);
          history[stats.date] = stats;
        }
      }

      return history;
    } catch (error) {
      console.error('Error getting voting history:', error);
      return {};
    }
  }

  // Clear all voting data (for testing)
  async clearAllVotingData(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const voteKeys = keys.filter(key => 
        key.startsWith('daily_votes_') || key === 'user_votes'
      );
      
      await AsyncStorage.multiRemove(voteKeys);
    } catch (error) {
      console.error('Error clearing voting data:', error);
    }
  }
}

export default TickerVotingService;





