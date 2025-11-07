/**
 * Gaming Platform Integration Service
 * Aggregates games from Xbox, PlayStation, Steam, Epic Games, Nintendo, etc.
 */

export interface Game {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  coverUrl: string;
  platforms: string[];
  genres: string[];
  releaseDate: string;
  developer: string;
  publisher: string;
  rating: {
    average: number;
    count: number;
    platform: string;
  };
  price: {
    current: number;
    original: number;
    currency: string;
    discount?: number;
  };
  availability: {
    isAvailable: boolean;
    platforms: { [platform: string]: boolean };
    crossPlatform: boolean;
    multiplayer: boolean;
    online: boolean;
  };
  metadata: {
    ageRating: string;
    languages: string[];
    features: string[];
    systemRequirements?: {
      minimum: any;
      recommended: any;
    };
  };
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  // No trust scores - platform is the index, humans validate locally
  isCrossPlatform: boolean;
  crossPlatformGames?: string[];
}

export interface GamingPlatform {
  id: string;
  name: string;
  icon: string;
  color: string;
  apiEndpoint: string;
  enabled: boolean;
  rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  // No trust scores - platform is the index, humans validate locally
  features: string[];
  supportedRegions: string[];
}

export interface GameSearchResult {
  games: Game[];
  totalResults: number;
  nextPageToken?: string;
  platformBreakdown: { [platform: string]: number };
  crossPlatformGames: Game[];
}

export interface CrossPlatformMatch {
  game: Game;
  availableOn: string[];
  friendsPlaying: string[];
  crossPlay: boolean;
  sharedAchievements: boolean;
}

class GamingPlatformService {
  private static instance: GamingPlatformService;
  private platforms: Map<string, GamingPlatform> = new Map();
  private userGames: Map<string, Game[]> = new Map();
  private crossPlatformGames: Map<string, string[]> = new Map();

  private constructor() {
    this.initializePlatforms();
  }

  public static getInstance(): GamingPlatformService {
    if (!GamingPlatformService.instance) {
      GamingPlatformService.instance = new GamingPlatformService();
    }
    return GamingPlatformService.instance;
  }

  /**
   * Initialize gaming platforms
   */
  private initializePlatforms(): void {
    const platformConfigs = [
      {
        id: 'xbox',
        name: 'Xbox',
        icon: '🎮',
        color: '#107C10',
        apiEndpoint: 'https://api.xbox.com',
        enabled: true,
        rank: 'diamond',
        // No trust scores - platform is the index
        features: ['Game Pass', 'Xbox Live', 'Cross Play', 'Cloud Gaming'],
        supportedRegions: ['US', 'EU', 'UK', 'CA', 'AU']
      },
      {
        id: 'playstation',
        name: 'PlayStation',
        icon: '🎯',
        color: '#003791',
        apiEndpoint: 'https://api.playstation.com',
        enabled: true,
        rank: 'diamond',
        // No trust scores - platform is the index
        features: ['PS Plus', 'PS Now', 'Cross Play', 'VR Support'],
        supportedRegions: ['US', 'EU', 'UK', 'JP', 'AU']
      },
      {
        id: 'steam',
        name: 'Steam',
        icon: '💨',
        color: '#171a21',
        apiEndpoint: 'https://api.steampowered.com',
        enabled: true,
        rank: 'platinum',
        // No trust scores - platform is the index
        features: ['Steam Workshop', 'Trading Cards', 'Achievements', 'Community'],
        supportedRegions: ['Global']
      },
      {
        id: 'epic',
        name: 'Epic Games',
        icon: '🏗️',
        color: '#0078f2',
        apiEndpoint: 'https://api.epicgames.com',
        enabled: true,
        rank: 'gold',
        // No trust scores - platform is the index
        features: ['Free Games', 'Unreal Engine', 'Fortnite', 'Cross Play'],
        supportedRegions: ['Global']
      },
      {
        id: 'nintendo',
        name: 'Nintendo',
        icon: '🍄',
        color: '#e60012',
        apiEndpoint: 'https://api.nintendo.com',
        enabled: true,
        rank: 'platinum',
        // No trust scores - platform is the index
        features: ['Nintendo Switch Online', 'Amiibo', 'Local Multiplayer'],
        supportedRegions: ['US', 'EU', 'JP', 'AU']
      },
      {
        id: 'gog',
        name: 'GOG',
        icon: '🎁',
        color: '#7200a4',
        apiEndpoint: 'https://api.gog.com',
        enabled: true,
        rank: 'silver',
        // No trust scores - platform is the index
        features: ['DRM Free', 'Classic Games', 'Good Old Games'],
        supportedRegions: ['Global']
      },
      {
        id: 'origin',
        name: 'Origin',
        icon: '🦅',
        color: '#f56c2d',
        apiEndpoint: 'https://api.origin.com',
        enabled: true,
        rank: 'gold',
        // No trust scores - platform is the index
        features: ['EA Play', 'Apex Legends', 'FIFA', 'Battlefield'],
        supportedRegions: ['Global']
      },
      {
        id: 'ubisoft',
        name: 'Ubisoft Connect',
        icon: '🏰',
        color: '#00a0e3',
        apiEndpoint: 'https://api.ubisoft.com',
        enabled: true,
        rank: 'gold',
        // No trust scores - platform is the index
        features: ['Ubisoft+', 'Assassin\'s Creed', 'Rainbow Six', 'Far Cry'],
        supportedRegions: ['Global']
      },
      {
        id: 'gala',
        name: 'Gala Games',
        icon: '🎮',
        color: '#00D4AA',
        apiEndpoint: 'https://api.gala.games',
        enabled: true,
        rank: 'platinum',
        // No trust scores - platform is the index
        features: ['Blockchain Gaming', 'NFT Assets', 'Town Star', 'Spider Tanks', 'Mirandus', 'Gala Music'],
        supportedRegions: ['Global']
      }
    ];

    platformConfigs.forEach(config => {
      this.platforms.set(config.id, config as GamingPlatform);
    });
  }

  /**
   * Search games across all platforms
   */
  public async searchGames(
    query: string,
    platforms?: string[],
    genres?: string[],
    maxResults: number = 25
  ): Promise<GameSearchResult> {
    try {
      const enabledPlatforms = platforms || Array.from(this.platforms.values())
        .filter(platform => platform.enabled)
        .map(platform => platform.id);

      const searchPromises = enabledPlatforms.map(platformId => 
        this.searchPlatformGames(platformId, query, maxResults)
      );

      const results = await Promise.allSettled(searchPromises);
      const allGames: Game[] = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          allGames.push(...result.value);
        } else {
          console.error(`Game search failed for platform ${enabledPlatforms[index]}:`, result);
        }
      });

      // Remove duplicates and sort by relevance
      const uniqueGames = this.removeDuplicateGames(allGames);
      const sortedGames = this.sortGamesByRelevance(uniqueGames, query);

      // Find cross-platform games
      const crossPlatformGames = this.findCrossPlatformGames(sortedGames);

      // Calculate platform breakdown
      const platformBreakdown = this.calculatePlatformBreakdown(sortedGames);

      return {
        games: sortedGames.slice(0, maxResults),
        totalResults: sortedGames.length,
        platformBreakdown,
        crossPlatformGames
      };

    } catch (error) {
      console.error('Game search error:', error);
      throw new Error('Failed to search games');
    }
  }

  /**
   * Search games on specific platform
   */
  private async searchPlatformGames(
    platformId: string,
    query: string,
    maxResults: number
  ): Promise<Game[]> {
    const platform = this.platforms.get(platformId);
    if (!platform) return [];

    switch (platformId) {
      case 'xbox':
        return this.searchXboxGames(query, maxResults);
      case 'playstation':
        return this.searchPlayStationGames(query, maxResults);
      case 'steam':
        return this.searchSteamGames(query, maxResults);
      case 'epic':
        return this.searchEpicGames(query, maxResults);
      case 'nintendo':
        return this.searchNintendoGames(query, maxResults);
      case 'gog':
        return this.searchGOGGames(query, maxResults);
      case 'origin':
        return this.searchOriginGames(query, maxResults);
      case 'ubisoft':
        return this.searchUbisoftGames(query, maxResults);
      default:
        return this.generateMockGames(platformId, query, maxResults);
    }
  }

  /**
   * Search Xbox games
   */
  private async searchXboxGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock Xbox API integration
    return this.generateMockGames('xbox', query, maxResults);
  }

  /**
   * Search PlayStation games
   */
  private async searchPlayStationGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock PlayStation API integration
    return this.generateMockGames('playstation', query, maxResults);
  }

  /**
   * Search Steam games
   */
  private async searchSteamGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock Steam API integration
    return this.generateMockGames('steam', query, maxResults);
  }

  /**
   * Search Epic Games
   */
  private async searchEpicGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock Epic Games API integration
    return this.generateMockGames('epic', query, maxResults);
  }

  /**
   * Search Nintendo games
   */
  private async searchNintendoGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock Nintendo API integration
    return this.generateMockGames('nintendo', query, maxResults);
  }

  /**
   * Search GOG games
   */
  private async searchGOGGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock GOG API integration
    return this.generateMockGames('gog', query, maxResults);
  }

  /**
   * Search Origin games
   */
  private async searchOriginGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock Origin API integration
    return this.generateMockGames('origin', query, maxResults);
  }

  /**
   * Search Ubisoft games
   */
  private async searchUbisoftGames(query: string, maxResults: number): Promise<Game[]> {
    // Mock Ubisoft API integration
    return this.generateMockGames('ubisoft', query, maxResults);
  }

  /**
   * Generate mock games for testing
   */
  private generateMockGames(platformId: string, query: string, maxResults: number): Game[] {
    const platform = this.platforms.get(platformId);
    if (!platform) return [];

    const games: Game[] = [];
    const gameTitles = [
      'Call of Duty', 'FIFA', 'Minecraft', 'Fortnite', 'Cyberpunk 2077',
      'The Witcher 3', 'Grand Theft Auto V', 'Red Dead Redemption 2',
      'Assassin\'s Creed', 'Battlefield', 'Apex Legends', 'Valorant',
      'League of Legends', 'Counter-Strike', 'Among Us', 'Fall Guys'
    ];

    for (let i = 0; i < Math.min(maxResults, 8); i++) {
      const title = gameTitles[Math.floor(Math.random() * gameTitles.length)];
      const game: Game = {
        id: `${platformId}_${title.toLowerCase().replace(/\s+/g, '_')}_${i}`,
        title: `${title} ${i + 1}`,
        description: `Experience the ultimate ${title} adventure with enhanced graphics and gameplay.`,
        thumbnailUrl: `https://via.placeholder.com/300x400?text=${title.replace(/\s+/g, '+')}`,
        coverUrl: `https://via.placeholder.com/600x800?text=${title.replace(/\s+/g, '+')}`,
        platforms: [platformId],
        genres: ['Action', 'Adventure', 'RPG'][Math.floor(Math.random() * 3)],
        releaseDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
        developer: `${platform.name} Studios`,
        publisher: `${platform.name} Games`,
        rating: {
          average: Math.random() * 2 + 3, // 3-5 stars
          count: Math.floor(Math.random() * 10000),
          platform: 'metacritic'
        },
        price: {
          current: Math.floor(Math.random() * 60) + 10,
          original: Math.floor(Math.random() * 80) + 20,
          currency: 'USD',
          discount: Math.random() > 0.5 ? Math.floor(Math.random() * 50) + 10 : undefined
        },
        availability: {
          isAvailable: true,
          platforms: { [platformId]: true },
          crossPlatform: Math.random() > 0.5,
          multiplayer: Math.random() > 0.3,
          online: Math.random() > 0.4
        },
        metadata: {
          ageRating: ['E', 'T', 'M'][Math.floor(Math.random() * 3)],
          languages: ['English', 'Spanish', 'French'],
          features: ['Single Player', 'Multiplayer', 'Online'],
          systemRequirements: {
            minimum: {
              os: 'Windows 10',
              processor: 'Intel Core i5',
              memory: '8 GB RAM',
              graphics: 'NVIDIA GTX 1060'
            },
            recommended: {
              os: 'Windows 11',
              processor: 'Intel Core i7',
              memory: '16 GB RAM',
              graphics: 'NVIDIA RTX 3070'
            }
          }
        },
        platformRank: platform.rank,
        // No trust scores - platform is the index
        isCrossPlatform: Math.random() > 0.5,
        crossPlatformGames: []
      };

      games.push(game);
    }

    return games;
  }

  /**
   * Find cross-platform games
   */
  private findCrossPlatformGames(games: Game[]): Game[] {
    const crossPlatformGames: Game[] = [];
    const gameMap = new Map<string, Game[]>();

    // Group games by title
    games.forEach(game => {
      const key = game.title.toLowerCase().replace(/\s+/g, '_');
      if (!gameMap.has(key)) {
        gameMap.set(key, []);
      }
      gameMap.get(key)!.push(game);
    });

    // Find games available on multiple platforms
    gameMap.forEach(gameList => {
      if (gameList.length > 1) {
        const crossPlatformGame = { ...gameList[0] };
        crossPlatformGame.platforms = gameList.map(g => g.platforms[0]);
        crossPlatformGame.isCrossPlatform = true;
        crossPlatformGame.crossPlatformGames = gameList.map(g => g.id);
        crossPlatformGames.push(crossPlatformGame);
      }
    });

    return crossPlatformGames;
  }

  /**
   * Remove duplicate games
   */
  private removeDuplicateGames(games: Game[]): Game[] {
    const seen = new Set<string>();
    return games.filter(game => {
      const key = `${game.title.toLowerCase()}_${game.platforms[0]}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Sort games by relevance
   */
  private sortGamesByRelevance(games: Game[], query: string): Game[] {
    return games.sort((a, b) => {
      // Exact title match first
      const aExactMatch = a.title.toLowerCase() === query.toLowerCase();
      const bExactMatch = b.title.toLowerCase() === query.toLowerCase();
      if (aExactMatch && !bExactMatch) return -1;
      if (!aExactMatch && bExactMatch) return 1;

      // Title contains query
      const aContains = a.title.toLowerCase().includes(query.toLowerCase());
      const bContains = b.title.toLowerCase().includes(query.toLowerCase());
      if (aContains && !bContains) return -1;
      if (!aContains && bContains) return 1;

      // Cross-platform games first
      if (a.isCrossPlatform && !b.isCrossPlatform) return -1;
      if (!a.isCrossPlatform && b.isCrossPlatform) return 1;

      // Sort by relevance and platform metrics (no trust scores)
      // Platform is the index - humans validate locally
      if (a.platformRank !== b.platformRank) {
        const rankOrder = { diamond: 4, platinum: 3, gold: 2, silver: 1, bronze: 0 };
        return (rankOrder[b.platformRank] || 0) - (rankOrder[a.platformRank] || 0);
      }

      // Higher rating
      return b.rating.average - a.rating.average;
    });
  }

  /**
   * Calculate platform breakdown
   */
  private calculatePlatformBreakdown(games: Game[]): { [platform: string]: number } {
    const breakdown: { [platform: string]: number } = {};
    
    games.forEach(game => {
      game.platforms.forEach(platform => {
        breakdown[platform] = (breakdown[platform] || 0) + 1;
      });
    });

    return breakdown;
  }

  /**
   * Get cross-platform matches for friends
   */
  public async getCrossPlatformMatches(
    userId: string,
    friendIds: string[]
  ): Promise<CrossPlatformMatch[]> {
    try {
      // Get user's games
      const userGames = this.userGames.get(userId) || [];
      
      // Get friends' games
      const friendGames = friendIds.map(id => this.userGames.get(id) || []).flat();
      
      // Find common games
      const commonGames = userGames.filter(userGame => 
        friendGames.some(friendGame => 
          friendGame.title.toLowerCase() === userGame.title.toLowerCase()
        )
      );

      // Create cross-platform matches
      const matches: CrossPlatformMatch[] = commonGames.map(game => ({
        game,
        availableOn: game.platforms,
        friendsPlaying: friendIds.filter(id => {
          const friendGameList = this.userGames.get(id) || [];
          return friendGameList.some(friendGame => 
            friendGame.title.toLowerCase() === game.title.toLowerCase()
          );
        }),
        crossPlay: game.availability.crossPlatform,
        sharedAchievements: true // Mock - would check actual achievement systems
      }));

      return matches;

    } catch (error) {
      console.error('Cross-platform match error:', error);
      throw new Error('Failed to get cross-platform matches');
    }
  }

  /**
   * Get user's games from a platform
   */
  public async getUserGames(
    userId: string,
    platformId: string
  ): Promise<Game[]> {
    try {
      // Mock implementation - would integrate with actual platform APIs
      const platformGames = this.generateMockGames(platformId, 'user library', 20);
      
      // Store user's games
      const existingGames = this.userGames.get(userId) || [];
      this.userGames.set(userId, [...existingGames, ...platformGames]);

      return platformGames;

    } catch (error) {
      console.error('Get user games error:', error);
      throw new Error('Failed to get user games');
    }
  }

  /**
   * Get gaming platforms
   */
  public getGamingPlatforms(): GamingPlatform[] {
    return Array.from(this.platforms.values());
  }

  /**
   * Toggle platform
   */
  public togglePlatform(platformId: string, enabled: boolean): void {
    const platform = this.platforms.get(platformId);
    if (platform) {
      platform.enabled = enabled;
      this.platforms.set(platformId, platform);
    }
  }

  /**
   * Update platform rank
   */
  public updatePlatformRank(
    platformId: string, 
    rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'
  ): void {
    const platform = this.platforms.get(platformId);
    if (platform) {
      platform.rank = rank;
      this.platforms.set(platformId, platform);
    }
  }

  /**
   * Get trending games
   */
  public async getTrendingGames(maxResults: number = 25): Promise<Game[]> {
    try {
      const trendingQueries = ['new releases', 'popular', 'trending', 'best sellers'];
      const randomQuery = trendingQueries[Math.floor(Math.random() * trendingQueries.length)];
      
      const result = await this.searchGames(randomQuery, undefined, undefined, maxResults);
      return result.games;

    } catch (error) {
      console.error('Trending games error:', error);
      throw new Error('Failed to get trending games');
    }
  }
}

export default GamingPlatformService;
