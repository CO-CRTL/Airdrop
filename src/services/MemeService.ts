import AsyncStorage from '@react-native-async-storage/async-storage';
import CredentialMintingService from './CredentialMintingService';

export interface Meme {
  id: string;
  url: string;
  type: 'gif' | 'image';
  category: 'all' | 'gif' | 'crypto' | 'stickers' | 'pepe' | 'cat' | 'dog' | 'space' | 'reactions' | 'emotions' | 'actions' | 'animals' | 'anime' | 'cartoons' | 'celebrities' | 'food' | 'gaming' | 'movies' | 'music' | 'sports' | 'tv';
  title?: string;
  tags: string[];
  votes: number;
  dailyVotes: number;
  createdAt: Date;
  favoritedBy: string[];
  source: 'api' | 'minted'; // API meme or on-chain minted
  sourceProvider?: string; // giphy, tenor, reddit, discord, pinterest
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

// API Category mappings
const GIPHY_CATEGORIES = {
  trending: 'trending',
  reactions: 'reactions',
  emotions: 'emotions',
  actions: 'actions',
  animals: 'animals',
  anime: 'anime',
  cartoons: 'cartoons',
  celebrities: 'celebrities',
  food: 'food',
  gaming: 'gaming',
  movies: 'movies',
  music: 'music',
  sports: 'sports',
  tv: 'tv',
  stickers: 'stickers',
  crypto: 'crypto',
  pepe: 'pepe',
  cat: 'cat',
  dog: 'dog',
  space: 'space',
};

const TENOR_CATEGORIES = {
  trending: 'trending',
  reactions: 'reactions',
  emotions: 'emotions',
  actions: 'actions',
  animals: 'animals',
  anime: 'anime',
  cartoons: 'cartoons',
  celebrities: 'celebrities',
  food: 'food',
  gaming: 'gaming',
  movies: 'movies',
  music: 'music',
  sports: 'sports',
  tv: 'tv',
  stickers: 'stickers',
};

const REDDIT_SUBREDDITS = {
  all: 'memes',
  gif: 'gifs',
  crypto: 'cryptomemes',
  stickers: 'stickers',
  pepe: 'pepe',
  cat: 'catmemes',
  dog: 'dogmemes',
  space: 'spacememes',
  reactions: 'reactiongifs',
  emotions: 'wholesomememes',
  actions: 'actiongifs',
  animals: 'animalmemes',
  anime: 'animememes',
  cartoons: 'cartoonmemes',
  celebrities: 'celebritymemes',
  food: 'foodmemes',
  gaming: 'gamingmemes',
  movies: 'moviememes',
  music: 'musicmemes',
  sports: 'sportsmemes',
  tv: 'tvmemes',
};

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
  private discordBotToken: string | null = null;
  private pinterestAccessToken: string | null = null;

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
  public configureAPIs(config: { 
    giphyApiKey?: string; 
    tenorApiKey?: string;
    discordBotToken?: string;
    pinterestAccessToken?: string;
  }): void {
    if (config.giphyApiKey) this.giphyApiKey = config.giphyApiKey;
    if (config.tenorApiKey) this.tenorApiKey = config.tenorApiKey;
    if (config.discordBotToken) this.discordBotToken = config.discordBotToken;
    if (config.pinterestAccessToken) this.pinterestAccessToken = config.pinterestAccessToken;
  }

  /**
   * Fetch memes from Giphy API with supported categories
   */
  private async fetchFromGiphy(query?: string, category?: Meme['category'], limit: number = 20): Promise<Meme[]> {
    const publicKey = this.giphyApiKey || 'MhAodEJIJxQMxW9XqxKjyXfNYdLoOIym';
    try {
      let url: string;
      const categoryTag = category && category !== 'all' && category !== 'gif' 
        ? GIPHY_CATEGORIES[category as keyof typeof GIPHY_CATEGORIES] || category
        : undefined;
      
      if (query) {
        url = `https://api.giphy.com/v1/gifs/search?api_key=${publicKey}&q=${encodeURIComponent(query)}&limit=${limit}&rating=g`;
      } else if (categoryTag && categoryTag !== 'trending') {
        url = `https://api.giphy.com/v1/gifs/search?api_key=${publicKey}&q=${encodeURIComponent(categoryTag)}&limit=${limit}&rating=g`;
      } else {
        url = `https://api.giphy.com/v1/gifs/trending?api_key=${publicKey}&limit=${limit}&rating=g`;
      }
      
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

  /**
   * Fetch memes from Tenor API with supported categories
   */
  private async fetchFromTenor(query?: string, category?: Meme['category'], limit: number = 20): Promise<Meme[]> {
    const publicKey = this.tenorApiKey || 'AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ';
    try {
      let url: string;
      const categoryTag = category && category !== 'all' && category !== 'gif'
        ? TENOR_CATEGORIES[category as keyof typeof TENOR_CATEGORIES] || category
        : undefined;
      
      if (query) {
        url = `https://tenor.googleapis.com/v2/search?key=${publicKey}&q=${encodeURIComponent(query)}&limit=${limit}&media_filter=gif`;
      } else if (categoryTag && categoryTag !== 'trending') {
        url = `https://tenor.googleapis.com/v2/search?key=${publicKey}&q=${encodeURIComponent(categoryTag)}&limit=${limit}&media_filter=gif`;
      } else {
        url = `https://tenor.googleapis.com/v2/featured?key=${publicKey}&limit=${limit}&media_filter=gif`;
      }
      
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

  /**
   * Fetch memes from Reddit API with category-specific subreddits
   */
  private async fetchFromReddit(category?: Meme['category'], limit: number = 20): Promise<Meme[]> {
    try {
      const subreddit = category && category !== 'all' && category !== 'gif'
        ? REDDIT_SUBREDDITS[category as keyof typeof REDDIT_SUBREDDITS] || 'memes'
        : 'memes';
      
      const url = `https://www.reddit.com/r/${subreddit}/hot.json?limit=${limit}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Reddit API error');
      
      const data = await response.json();
      return (data.data?.children || []).map((post: any) => {
        const postData = post.data;
        const url = postData.url;
        const isGif = url.includes('.gif') || postData.post_hint === 'image' || postData.domain === 'i.redd.it' || postData.domain === 'i.imgur.com';
        
        return {
          id: `reddit_${postData.id}`,
          url: url,
          type: (isGif ? 'gif' : 'image') as 'gif' | 'image',
          category: this.inferCategoryFromReddit(postData.subreddit) || category || 'all',
          title: postData.title,
          tags: [postData.subreddit, ...(postData.link_flair_text ? [postData.link_flair_text] : [])],
          votes: postData.ups || 0,
          dailyVotes: 0,
          createdAt: new Date(postData.created_utc * 1000),
          favoritedBy: [],
          source: 'api' as const,
          sourceProvider: 'reddit',
        };
      }).filter((m: Meme) => m.url && (m.url.includes('.jpg') || m.url.includes('.png') || m.url.includes('.gif') || m.url.includes('i.redd.it') || m.url.includes('i.imgur.com')));
    } catch (error) {
      console.error('Error fetching from Reddit:', error);
      return [];
    }
  }

  /**
   * Fetch memes from Discord channels (meme-related channels)
   */
  private async fetchFromDiscord(category?: Meme['category'], limit: number = 20): Promise<Meme[]> {
    try {
      const DiscordService = (await import('./DiscordService')).default;
      const discordService = DiscordService.getInstance();
      
      if (!discordService.isAuthenticated()) {
        return [];
      }

      // Get user's guilds (servers)
      const guilds = await discordService.getGuilds();
      if (guilds.length === 0) {
        return [];
      }

      const allMemes: Meme[] = [];
      const memeChannelNames = ['memes', 'funny', 'gifs', 'reactions', 'animals', 'gaming', 'meme', 'humor'];
      
      // Search through guilds for meme channels
      for (const guild of guilds.slice(0, 5)) { // Limit to 5 guilds to avoid rate limits
        try {
          const channels = await discordService.getGuildChannels(guild.id);
          const memeChannels = channels.filter(ch => 
            memeChannelNames.some(name => ch.name.toLowerCase().includes(name)) &&
            (ch.type === 0 || ch.type === 5) // Text or news channels
          );

          // For each meme channel, try to get recent messages with attachments
          for (const channel of memeChannels.slice(0, 2)) { // Limit to 2 channels per guild
            try {
              // Use Discord API to get messages with attachments
              // Note: This requires proper Discord bot token or user token with message read permissions
              const response = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages?limit=${Math.floor(limit / memeChannels.length)}`, {
                headers: {
                  'Authorization': `Bot ${this.discordBotToken || ''}`,
                },
              });

              if (response.ok) {
                const messages = await response.json();
                messages.forEach((msg: any) => {
                  // Check for image/GIF attachments
                  if (msg.attachments && msg.attachments.length > 0) {
                    msg.attachments.forEach((att: any) => {
                      const url = att.url;
                      const isImage = att.content_type?.startsWith('image/');
                      const isGif = url.includes('.gif') || att.content_type === 'image/gif';
                      
                      if (isImage) {
                        allMemes.push({
                          id: `discord_${msg.id}_${att.id}`,
                          url: url,
                          type: (isGif ? 'gif' : 'image') as 'gif' | 'image',
                          category: category || this.inferCategoryFromDiscord(channel.name),
                          title: msg.content || `Discord Meme from #${channel.name}`,
                          tags: [channel.name, guild.name, ...(msg.content?.split(' ') || [])].slice(0, 5),
                          votes: 0,
                          dailyVotes: 0,
                          createdAt: new Date(msg.timestamp),
                          favoritedBy: [],
                          source: 'api' as const,
                          sourceProvider: 'discord',
                        });
                      }
                    });
                  }
                });
              }
            } catch (error) {
              // Skip channel if error (likely permission issue)
              continue;
            }
          }
        } catch (error) {
          // Skip guild if error
          continue;
        }
      }

      return allMemes.slice(0, limit);
    } catch (error) {
      console.error('Error fetching from Discord:', error);
      return [];
    }
  }

  /**
   * Infer category from Discord channel name
   */
  private inferCategoryFromDiscord(channelName: string): Meme['category'] {
    const name = channelName.toLowerCase();
    if (name.includes('crypto')) return 'crypto';
    if (name.includes('pepe')) return 'pepe';
    if (name.includes('cat')) return 'cat';
    if (name.includes('dog')) return 'dog';
    if (name.includes('space')) return 'space';
    if (name.includes('reaction')) return 'reactions';
    if (name.includes('emotion') || name.includes('wholesome')) return 'emotions';
    if (name.includes('action')) return 'actions';
    if (name.includes('animal')) return 'animals';
    if (name.includes('anime')) return 'anime';
    if (name.includes('cartoon')) return 'cartoons';
    if (name.includes('celebrity')) return 'celebrities';
    if (name.includes('food')) return 'food';
    if (name.includes('gaming') || name.includes('game')) return 'gaming';
    if (name.includes('movie')) return 'movies';
    if (name.includes('music')) return 'music';
    if (name.includes('sport')) return 'sports';
    if (name.includes('tv') || name.includes('television')) return 'tv';
    if (name.includes('gif')) return 'gif';
    return 'all';
  }

  /**
   * Fetch memes from Pinterest
   */
  private async fetchFromPinterest(query?: string, category?: Meme['category'], limit: number = 20): Promise<Meme[]> {
    try {
      const PinterestService = (await import('./PinterestService')).default;
      const pinterestService = PinterestService.getInstance();
      
      if (!pinterestService.isAuthenticated()) {
        return [];
      }

      const searchQuery = query || (category && category !== 'all' && category !== 'gif' ? category : 'memes');
      const pins = await pinterestService.searchPins(searchQuery, limit);
      
      return pins.map((pin: any) => ({
        id: `pinterest_${pin.id}`,
        url: pin.media?.images?.originals?.url || pin.media?.images?.['564x']?.url || '',
        type: (pin.media?.images?.originals?.url?.includes('.gif') ? 'gif' : 'image') as 'gif' | 'image',
        category: category || 'all',
        title: pin.title || pin.description || 'Pinterest Pin',
        tags: [searchQuery, ...(pin.description?.split(' ') || [])].slice(0, 5),
        votes: pin.stats?.saves || 0,
        dailyVotes: 0,
        createdAt: new Date(),
        favoritedBy: [],
        source: 'api' as const,
        sourceProvider: 'pinterest',
      })).filter((m: Meme) => m.url);
    } catch (error) {
      console.error('Error fetching from Pinterest:', error);
      return [];
    }
  }

  /**
   * Get live feed of memes from all APIs
   */
  public async getLiveFeed(category: Meme['category'] = 'all', searchQuery?: string, limit: number = 50): Promise<Meme[]> {
    try {
      const allMemes: Meme[] = [];
      const perSourceLimit = Math.floor(limit / 5); // Divide among 5 sources
      
      // Fetch from multiple APIs in parallel
      const [giphyMemes, tenorMemes, redditMemes, discordMemes, pinterestMemes] = await Promise.all([
        this.fetchFromGiphy(searchQuery, category, perSourceLimit),
        this.fetchFromTenor(searchQuery, category, perSourceLimit),
        this.fetchFromReddit(category, perSourceLimit),
        this.fetchFromDiscord(category, perSourceLimit),
        this.fetchFromPinterest(searchQuery, category, perSourceLimit),
      ]);
      
      allMemes.push(...giphyMemes, ...tenorMemes, ...redditMemes, ...discordMemes, ...pinterestMemes);
      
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
  private inferCategoryFromReddit(subreddit: string): Meme['category'] | null {
    const sub = subreddit.toLowerCase();
    if (sub.includes('crypto')) return 'crypto';
    if (sub.includes('pepe')) return 'pepe';
    if (sub.includes('cat')) return 'cat';
    if (sub.includes('dog')) return 'dog';
    if (sub.includes('space')) return 'space';
    if (sub.includes('reaction')) return 'reactions';
    if (sub.includes('emotion') || sub.includes('wholesome')) return 'emotions';
    if (sub.includes('action')) return 'actions';
    if (sub.includes('animal')) return 'animals';
    if (sub.includes('anime')) return 'anime';
    if (sub.includes('cartoon')) return 'cartoons';
    if (sub.includes('celebrity')) return 'celebrities';
    if (sub.includes('food')) return 'food';
    if (sub.includes('gaming') || sub.includes('game')) return 'gaming';
    if (sub.includes('movie')) return 'movies';
    if (sub.includes('music')) return 'music';
    if (sub.includes('sport')) return 'sports';
    if (sub.includes('tv') || sub.includes('television')) return 'tv';
    return null;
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
