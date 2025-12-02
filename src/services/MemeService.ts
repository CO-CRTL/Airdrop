import AsyncStorage from '@react-native-async-storage/async-storage';
import CredentialMintingService from './CredentialMintingService';

export interface Meme {
  id: string;
  url: string;
  type: 'gif' | 'image';
  category: 'all' | 'gif' | 'crypto' | 'stickers' | 'pepe' | 'cat' | 'dog' | 'space';
  title?: string;
  tags: string[];
  votes: number;
  dailyVotes: number;
  createdAt: Date;
  favoritedBy: string[];
  source: 'api' | 'minted'; // API meme or on-chain minted
  sourceProvider?: string; // giphy, tenor, reddit, etc.
  mintedAs?: 'nft' | 'coin'; // If minted on-chain
  mintTxHash?: string; // Transaction hash if minted
  policyId?: string; // Policy ID if minted
}

export interface MemeVote {
  memeId: string;
  userId: string;
  date: string; // YYYY-MM-DD format
  timestamp: number;
}

export interface MemeMintParams {
  memeUrl: string;
  title?: string;
  category: Meme['category'];
  tags: string[];
  mintedAs: 'nft' | 'coin';
  walletAddress: string;
  policyId?: string;
}

class MemeService {
  private static instance: MemeService;
  private memes: Map<string, Meme> = new Map();
  private userVotes: Map<string, MemeVote[]> = new Map();
  private userFavorites: Map<string, string[]> = new Map();
  private readonly MEMES_KEY = 'memes_storage';
  private readonly VOTES_KEY = 'meme_votes';
  private readonly FAVORITES_KEY = 'meme_favorites';
  private readonly MAX_DAILY_VOTES = 3;
  private readonly RESET_TIME_UTC = '00:00';
  
  // API Keys (can be configured)
  private giphyApiKey: string | null = null;
  private tenorApiKey: string | null = null;

  private constructor() {
    this.loadMemes();
    this.loadVotes();
    this.loadFavorites();
  }

  public static getInstance(): MemeService {
    if (!MemeService.instance) {
      MemeService.instance = new MemeService();
    }
    return MemeService.instance;
  }

  /**
   * Configure API keys
   */
  public configureAPIs(config: { giphyApiKey?: string; tenorApiKey?: string }): void {
    if (config.giphyApiKey) this.giphyApiKey = config.giphyApiKey;
    if (config.tenorApiKey) this.tenorApiKey = config.tenorApiKey;
  }

  /**
   * Fetch memes from Giphy API
   */
  private async fetchFromGiphy(query?: string, category?: Meme['category'], limit: number = 20): Promise<Meme[]> {
    if (!this.giphyApiKey) {
      // Use public API key as fallback
      const publicKey = 'MhAodEJIJxQMxW9XqxKjyXfNYdLoOIym';
      try {
        const searchQuery = query || this.mapCategoryToGiphyTag(category);
        const url = `https://api.giphy.com/v1/gifs/${query ? 'search' : 'trending'}?api_key=${publicKey}&q=${encodeURIComponent(searchQuery || '')}&limit=${limit}&rating=g`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Giphy API error');
        
        const data = await response.json();
        return (data.data || []).map((gif: any) => ({
          id: `giphy_${gif.id}`,
          url: gif.images?.original?.url || gif.images?.downsized?.url || '',
          type: 'gif' as const,
          category: category || 'gif',
          title: gif.title || gif.slug,
          tags: [gif.slug, ...(gif.tags || [])].slice(0, 5),
          votes: 0,
          dailyVotes: 0,
          createdAt: new Date(gif.import_datetime || Date.now()),
          favoritedBy: [],
          source: 'api' as const,
          sourceProvider: 'giphy',
        })).filter((m: Meme) => m.url);
      } catch (error) {
        console.error('Error fetching from Giphy:', error);
        return [];
      }
    }
    return [];
  }

  /**
   * Fetch memes from Tenor API
   */
  private async fetchFromTenor(query?: string, category?: Meme['category'], limit: number = 20): Promise<Meme[]> {
    if (!this.tenorApiKey) {
      // Use public API key as fallback
      const publicKey = 'AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ';
      try {
        const searchQuery = query || this.mapCategoryToTenorTag(category);
        const url = `https://tenor.googleapis.com/v2/${query ? 'search' : 'trending'}?key=${publicKey}&q=${encodeURIComponent(searchQuery || '')}&limit=${limit}&media_filter=gif`;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Tenor API error');
        
        const data = await response.json();
        return (data.results || []).map((gif: any) => ({
          id: `tenor_${gif.id}`,
          url: gif.media_formats?.gif?.url || gif.media_formats?.tinygif?.url || '',
          type: 'gif' as const,
          category: category || 'gif',
          title: gif.content_description || gif.title,
          tags: [gif.content_description, ...(gif.tags || [])].slice(0, 5),
          votes: 0,
          dailyVotes: 0,
          createdAt: new Date(),
          favoritedBy: [],
          source: 'api' as const,
          sourceProvider: 'tenor',
        })).filter((m: Meme) => m.url);
      } catch (error) {
        console.error('Error fetching from Tenor:', error);
        return [];
      }
    }
    return [];
  }

  /**
   * Fetch memes from Reddit API
   */
  private async fetchFromReddit(subreddit: string = 'memes', limit: number = 20): Promise<Meme[]> {
    try {
      const url = `https://www.reddit.com/r/${subreddit}/hot.json?limit=${limit}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Reddit API error');
      
      const data = await response.json();
      return (data.data?.children || []).map((post: any) => {
        const postData = post.data;
        const url = postData.url;
        const isGif = url.includes('.gif') || postData.post_hint === 'image';
        
        return {
          id: `reddit_${postData.id}`,
          url: url,
          type: (isGif ? 'gif' : 'image') as 'gif' | 'image',
          category: this.inferCategoryFromReddit(postData.subreddit),
          title: postData.title,
          tags: [postData.subreddit, ...(postData.link_flair_text ? [postData.link_flair_text] : [])],
          votes: postData.ups || 0,
          dailyVotes: 0,
          createdAt: new Date(postData.created_utc * 1000),
          favoritedBy: [],
          source: 'api' as const,
          sourceProvider: 'reddit',
        };
      }).filter((m: Meme) => m.url && (m.url.includes('.jpg') || m.url.includes('.png') || m.url.includes('.gif')));
    } catch (error) {
      console.error('Error fetching from Reddit:', error);
      return [];
    }
  }

  /**
   * Get live feed of memes from APIs
   */
  public async getLiveFeed(category: Meme['category'] = 'all', searchQuery?: string, limit: number = 50): Promise<Meme[]> {
    try {
      const allMemes: Meme[] = [];
      
      // Fetch from multiple APIs in parallel
      const [giphyMemes, tenorMemes, redditMemes] = await Promise.all([
        this.fetchFromGiphy(searchQuery, category, Math.floor(limit / 3)),
        this.fetchFromTenor(searchQuery, category, Math.floor(limit / 3)),
        this.fetchFromReddit(this.mapCategoryToRedditSubreddit(category), Math.floor(limit / 3)),
      ]);
      
      allMemes.push(...giphyMemes, ...tenorMemes, ...redditMemes);
      
      // Also get minted memes
      const mintedMemes = await this.getMintedMemes(category);
      allMemes.push(...mintedMemes);
      
      // Filter by category if needed
      let filtered = allMemes;
      if (category !== 'all') {
        if (category === 'gif') {
          filtered = allMemes.filter(m => m.type === 'gif');
        } else {
          filtered = allMemes.filter(m => m.category === category);
        }
      }
      
      // Filter by search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(m => 
          m.title?.toLowerCase().includes(query) ||
          m.tags.some(tag => tag.toLowerCase().includes(query))
        );
      }
      
      // Sort by votes and date
      return filtered
        .sort((a, b) => {
          // Prioritize minted memes
          if (a.source === 'minted' && b.source !== 'minted') return -1;
          if (a.source !== 'minted' && b.source === 'minted') return 1;
          // Then by votes
          if (b.votes !== a.votes) return b.votes - a.votes;
          // Then by date
          return b.createdAt.getTime() - a.createdAt.getTime();
        })
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting live feed:', error);
      return [];
    }
  }

  /**
   * Mint a meme on-chain
   */
  public async mintMeme(params: MemeMintParams): Promise<{ success: boolean; meme?: Meme; error?: string }> {
    try {
      const mintingService = CredentialMintingService.getInstance();
      
      // Prepare metadata for minting
      const metadata = {
        name: params.title || 'Meme',
        description: `Meme: ${params.title || 'Untitled'}`,
        image: params.memeUrl,
        category: params.category,
        tags: params.tags,
        type: params.mintedAs,
        mintedAt: new Date().toISOString(),
      };
      
      // Mint on-chain
      const mintResult = await mintingService.mintCredential({
        policyId: params.policyId || 'meme_policy',
        recipientWallet: params.walletAddress,
        credentialData: metadata,
        mintedAs: params.mintedAs,
      });
      
      if (!mintResult.success) {
        return { success: false, error: mintResult.error };
      }
      
      // Create meme record
      const meme: Meme = {
        id: `minted_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        url: params.memeUrl,
        type: params.memeUrl.includes('.gif') ? 'gif' : 'image',
        category: params.category,
        title: params.title,
        tags: params.tags,
        votes: 0,
        dailyVotes: 0,
        createdAt: new Date(),
        favoritedBy: [],
        source: 'minted',
        mintedAs: params.mintedAs,
        mintTxHash: mintResult.transactionHash,
        policyId: params.policyId || 'meme_policy',
      };
      
      // Store meme
      this.memes.set(meme.id, meme);
      await this.saveMemes();
      
      return { success: true, meme };
    } catch (error) {
      console.error('Error minting meme:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mint meme',
      };
    }
  }

  /**
   * Get minted memes
   */
  private async getMintedMemes(category?: Meme['category']): Promise<Meme[]> {
    const allMemes = Array.from(this.memes.values());
    let minted = allMemes.filter(m => m.source === 'minted');
    
    if (category && category !== 'all') {
      if (category === 'gif') {
        minted = minted.filter(m => m.type === 'gif');
      } else {
        minted = minted.filter(m => m.category === category);
      }
    }
    
    return minted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /**
   * Get random meme
   */
  public async getRandomMeme(category?: Meme['category']): Promise<Meme | null> {
    const memes = await this.getLiveFeed(category, undefined, 100);
    if (memes.length === 0) return null;
    return memes[Math.floor(Math.random() * memes.length)];
  }

  /**
   * Vote for a meme (daily limit)
   * Can vote on API memes by storing them locally first
   */
  public async voteForMeme(memeId: string, userId: string, memeData?: Meme): Promise<{ success: boolean; error?: string }> {
    try {
      // Check if meme exists (could be from API or minted)
      let meme = this.memes.get(memeId);
      
      // If not in local storage and memeData provided, store it
      if (!meme && memeData) {
        meme = memeData;
        this.memes.set(memeId, meme);
        await this.saveMemes();
      }
      
      // If still not found, return error
      if (!meme) {
        return { success: false, error: 'Meme not found. Please try voting again.' };
      }

      // Check daily vote limit
      const canVote = await this.canUserVote(userId);
      if (!canVote) {
        return { 
          success: false, 
          error: `Daily vote limit reached. You can vote ${this.MAX_DAILY_VOTES} times per day.` 
        };
      }

      // Check if already voted for this meme today
      const hasVoted = await this.hasUserVotedForMeme(memeId, userId);
      if (hasVoted) {
        return { success: false, error: 'You have already voted for this meme today.' };
      }

      // Record vote
      const vote: MemeVote = {
        memeId,
        userId,
        date: this.getCurrentDateUTC(),
        timestamp: Date.now(),
      };

      const userVotes = this.userVotes.get(userId) || [];
      userVotes.push(vote);
      this.userVotes.set(userId, userVotes);

      // Update meme votes
      meme.votes += 1;
      meme.dailyVotes += 1;
      this.memes.set(memeId, meme);

      await this.saveVotes();
      await this.saveMemes();

      return { success: true };
    } catch (error) {
      console.error('Error voting for meme:', error);
      return { success: false, error: 'Failed to vote for meme' };
    }
  }

  /**
   * Check if user can vote (daily limit)
   */
  public async canUserVote(userId: string): Promise<boolean> {
    const votes = this.userVotes.get(userId) || [];
    const today = this.getCurrentDateUTC();
    const todayVotes = votes.filter(v => v.date === today);
    return todayVotes.length < this.MAX_DAILY_VOTES;
  }

  /**
   * Check if user has voted for specific meme today
   */
  public async hasUserVotedForMeme(memeId: string, userId: string): Promise<boolean> {
    const votes = this.userVotes.get(userId) || [];
    const today = this.getCurrentDateUTC();
    return votes.some(v => v.memeId === memeId && v.date === today);
  }

  /**
   * Get daily vote stats
   */
  public async getDailyVoteStats(userId: string): Promise<{ votesUsed: number; maxVotes: number; votedMemes: string[] }> {
    const votes = this.userVotes.get(userId) || [];
    const today = this.getCurrentDateUTC();
    const todayVotes = votes.filter(v => v.date === today);
    return {
      votesUsed: todayVotes.length,
      maxVotes: this.MAX_DAILY_VOTES,
      votedMemes: todayVotes.map(v => v.memeId),
    };
  }

  /**
   * Add/remove favorite
   */
  public async toggleFavorite(memeId: string, userId: string): Promise<{ success: boolean; isFavorite: boolean }> {
    try {
      const favorites = this.userFavorites.get(userId) || [];
      const index = favorites.indexOf(memeId);
      
      if (index > -1) {
        favorites.splice(index, 1);
        this.userFavorites.set(userId, favorites);
        await this.saveFavorites();
        return { success: true, isFavorite: false };
      } else {
        favorites.push(memeId);
        this.userFavorites.set(userId, favorites);
        await this.saveFavorites();
        return { success: true, isFavorite: true };
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      return { success: false, isFavorite: false };
    }
  }

  /**
   * Get favorite memes
   */
  public async getFavoriteMemes(userId: string): Promise<Meme[]> {
    const favoriteIds = this.userFavorites.get(userId) || [];
    const allMemes = Array.from(this.memes.values());
    return favoriteIds
      .map(id => allMemes.find(m => m.id === id))
      .filter((meme): meme is Meme => meme !== undefined);
  }

  // Helper methods
  private mapCategoryToGiphyTag(category?: Meme['category']): string {
    const map: Record<string, string> = {
      crypto: 'crypto',
      pepe: 'pepe',
      cat: 'cat',
      dog: 'dog',
      space: 'space',
    };
    return map[category || ''] || 'funny';
  }

  private mapCategoryToTenorTag(category?: Meme['category']): string {
    return this.mapCategoryToGiphyTag(category);
  }

  private mapCategoryToRedditSubreddit(category?: Meme['category']): string {
    const map: Record<string, string> = {
      crypto: 'cryptomemes',
      pepe: 'pepe',
      cat: 'catmemes',
      dog: 'dogmemes',
      space: 'spacememes',
    };
    return map[category || ''] || 'memes';
  }

  private inferCategoryFromReddit(subreddit: string): Meme['category'] {
    const sub = subreddit.toLowerCase();
    if (sub.includes('crypto')) return 'crypto';
    if (sub.includes('pepe')) return 'pepe';
    if (sub.includes('cat')) return 'cat';
    if (sub.includes('dog')) return 'dog';
    if (sub.includes('space')) return 'space';
    return 'all';
  }

  private getCurrentDateUTC(): string {
    const now = new Date();
    return now.toISOString().split('T')[0];
  }

  private async loadMemes(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.MEMES_KEY);
      if (stored) {
        const memesArray: Meme[] = JSON.parse(stored);
        memesArray.forEach(meme => {
          this.memes.set(meme.id, {
            ...meme,
            createdAt: new Date(meme.createdAt),
          });
        });
      }
    } catch (error) {
      console.error('Error loading memes:', error);
    }
  }

  private async saveMemes(): Promise<void> {
    try {
      const memesArray = Array.from(this.memes.values());
      await AsyncStorage.setItem(this.MEMES_KEY, JSON.stringify(memesArray));
    } catch (error) {
      console.error('Error saving memes:', error);
    }
  }

  private async loadVotes(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.VOTES_KEY);
      if (stored) {
        const votesMap: Record<string, MemeVote[]> = JSON.parse(stored);
        Object.entries(votesMap).forEach(([userId, votes]) => {
          this.userVotes.set(userId, votes);
        });
      }
    } catch (error) {
      console.error('Error loading votes:', error);
    }
  }

  private async saveVotes(): Promise<void> {
    try {
      const votesMap: Record<string, MemeVote[]> = {};
      this.userVotes.forEach((votes, userId) => {
        votesMap[userId] = votes;
      });
      await AsyncStorage.setItem(this.VOTES_KEY, JSON.stringify(votesMap));
    } catch (error) {
      console.error('Error saving votes:', error);
    }
  }

  private async loadFavorites(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.FAVORITES_KEY);
      if (stored) {
        const favoritesMap: Record<string, string[]> = JSON.parse(stored);
        Object.entries(favoritesMap).forEach(([userId, favorites]) => {
          this.userFavorites.set(userId, favorites);
        });
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  }

  private async saveFavorites(): Promise<void> {
    try {
      const favoritesMap: Record<string, string[]> = {};
      this.userFavorites.forEach((favorites, userId) => {
        favoritesMap[userId] = favorites;
      });
      await AsyncStorage.setItem(this.FAVORITES_KEY, JSON.stringify(favoritesMap));
    } catch (error) {
      console.error('Error saving favorites:', error);
    }
  }
}

export default MemeService;

