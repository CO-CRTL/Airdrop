/**
 * Sports Platform Integration Service
 * Aggregates sports data from NFL, NBA, MLB, FIFA, ESPN, Strava, etc.
 */

export interface SportsEvent {
  id: string;
  sport: string;
  league: string;
  homeTeam: Team;
  awayTeam: Team;
  startTime: string;
  endTime?: string;
  status: 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled';
  score: {
    home: number;
    away: number;
    period?: string;
  };
  venue: {
    name: string;
    city: string;
    country: string;
    capacity: number;
  };
  broadcast: {
    channels: string[];
    streaming: string[];
    radio: string[];
  };
  odds?: {
    home: number;
    away: number;
    draw?: number;
    overUnder?: number;
  };
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  isLive: boolean;
  highlights?: string[];
}

export interface Team {
  id: string;
  name: string;
  abbreviation: string;
  logo: string;
  city: string;
  colors: {
    primary: string;
    secondary: string;
  };
  record: {
    wins: number;
    losses: number;
    ties?: number;
    winPercentage: number;
  };
  stats: {
    pointsPerGame: number;
    pointsAllowed: number;
    homeRecord: string;
    awayRecord: string;
  };
}

export interface Player {
  id: string;
  name: string;
  position: string;
  team: Team;
  jerseyNumber: number;
  height: string;
  weight: string;
  age: number;
  stats: {
    [key: string]: number;
  };
  photo: string;
  status: 'active' | 'injured' | 'suspended' | 'retired';
}

export interface SportsNews {
  id: string;
  title: string;
  summary: string;
  content: string;
  author: string;
  publishedAt: string;
  imageUrl: string;
  source: string;
  tags: string[];
  sport: string;
  league: string;
  platformRank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
}

export interface SportsPlatform {
  id: string;
  name: string;
  icon: string;
  color: string;
  apiEndpoint: string;
  enabled: boolean;
  rank: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  trustScore: number;
  sports: string[];
  features: string[];
  supportedRegions: string[];
}

export interface SportsSearchResult {
  events: SportsEvent[];
  news: SportsNews[];
  players: Player[];
  teams: Team[];
  totalResults: number;
  platformBreakdown: { [platform: string]: number };
}

class SportsPlatformService {
  private static instance: SportsPlatformService;
  private platforms: Map<string, SportsPlatform> = new Map();
  private liveEvents: Map<string, SportsEvent> = new Map();

  private constructor() {
    this.initializePlatforms();
  }

  public static getInstance(): SportsPlatformService {
    if (!SportsPlatformService.instance) {
      SportsPlatformService.instance = new SportsPlatformService();
    }
    return SportsPlatformService.instance;
  }

  /**
   * Initialize sports platforms
   */
  private initializePlatforms(): void {
    const platformConfigs = [
      {
        id: 'nfl',
        name: 'NFL',
        icon: '🏈',
        color: '#013369',
        apiEndpoint: 'https://api.nfl.com',
        enabled: true,
        rank: 'diamond',
        trustScore: 95,
        sports: ['football'],
        features: ['Live Scores', 'Player Stats', 'Team Stats', 'Schedules'],
        supportedRegions: ['US', 'CA']
      },
      {
        id: 'nba',
        name: 'NBA',
        icon: '🏀',
        color: '#C8102E',
        apiEndpoint: 'https://api.nba.com',
        enabled: true,
        rank: 'diamond',
        trustScore: 95,
        sports: ['basketball'],
        features: ['Live Scores', 'Player Stats', 'Team Stats', 'Schedules'],
        supportedRegions: ['US', 'CA']
      },
      {
        id: 'mlb',
        name: 'MLB',
        icon: '⚾',
        color: '#132448',
        apiEndpoint: 'https://api.mlb.com',
        enabled: true,
        rank: 'diamond',
        trustScore: 95,
        sports: ['baseball'],
        features: ['Live Scores', 'Player Stats', 'Team Stats', 'Schedules'],
        supportedRegions: ['US', 'CA']
      },
      {
        id: 'fifa',
        name: 'FIFA',
        icon: '⚽',
        color: '#003366',
        apiEndpoint: 'https://api.fifa.com',
        enabled: true,
        rank: 'platinum',
        trustScore: 90,
        sports: ['soccer'],
        features: ['World Cup', 'Player Stats', 'Team Stats', 'Rankings'],
        supportedRegions: ['Global']
      },
      {
        id: 'espn',
        name: 'ESPN',
        icon: '📺',
        color: '#ff0033',
        apiEndpoint: 'https://api.espn.com',
        enabled: true,
        rank: 'platinum',
        trustScore: 90,
        sports: ['all'],
        features: ['News', 'Scores', 'Highlights', 'Analysis'],
        supportedRegions: ['US', 'CA', 'UK', 'AU']
      },
      {
        id: 'strava',
        name: 'Strava',
        icon: '🏃',
        color: '#fc4c02',
        apiEndpoint: 'https://api.strava.com',
        enabled: true,
        rank: 'gold',
        trustScore: 80,
        sports: ['running', 'cycling', 'swimming'],
        features: ['Activity Tracking', 'Segments', 'Challenges', 'Social'],
        supportedRegions: ['Global']
      },
      {
        id: 'nhl',
        name: 'NHL',
        icon: '🏒',
        color: '#000000',
        apiEndpoint: 'https://api.nhl.com',
        enabled: true,
        rank: 'gold',
        trustScore: 85,
        sports: ['hockey'],
        features: ['Live Scores', 'Player Stats', 'Team Stats', 'Schedules'],
        supportedRegions: ['US', 'CA']
      },
      {
        id: 'pga',
        name: 'PGA Tour',
        icon: '⛳',
        color: '#2e7d32',
        apiEndpoint: 'https://api.pgatour.com',
        enabled: true,
        rank: 'silver',
        trustScore: 75,
        sports: ['golf'],
        features: ['Tournament Scores', 'Player Stats', 'Leaderboard'],
        supportedRegions: ['US', 'CA', 'EU']
      }
    ];

    platformConfigs.forEach(config => {
      this.platforms.set(config.id, config as SportsPlatform);
    });
  }

  /**
   * Search sports content across all platforms
   */
  public async searchSportsContent(
    query: string,
    sport?: string,
    platforms?: string[],
    maxResults: number = 25
  ): Promise<SportsSearchResult> {
    try {
      const enabledPlatforms = platforms || Array.from(this.platforms.values())
        .filter(platform => platform.enabled)
        .map(platform => platform.id);

      const searchPromises = enabledPlatforms.map(platformId => 
        this.searchPlatformContent(platformId, query, sport, maxResults)
      );

      const results = await Promise.allSettled(searchPromises);
      const allEvents: SportsEvent[] = [];
      const allNews: SportsNews[] = [];
      const allPlayers: Player[] = [];
      const allTeams: Team[] = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          allEvents.push(...result.value.events);
          allNews.push(...result.value.news);
          allPlayers.push(...result.value.players);
          allTeams.push(...result.value.teams);
        }
      });

      // Remove duplicates and sort
      const uniqueEvents = this.removeDuplicateEvents(allEvents);
      const uniqueNews = this.removeDuplicateNews(allNews);
      const uniquePlayers = this.removeDuplicatePlayers(allPlayers);
      const uniqueTeams = this.removeDuplicateTeams(allTeams);

      const platformBreakdown = this.calculatePlatformBreakdown([
        ...uniqueEvents,
        ...uniqueNews,
        ...uniquePlayers,
        ...uniqueTeams
      ]);

      return {
        events: uniqueEvents.slice(0, maxResults),
        news: uniqueNews.slice(0, maxResults),
        players: uniquePlayers.slice(0, maxResults),
        teams: uniqueTeams.slice(0, maxResults),
        totalResults: uniqueEvents.length + uniqueNews.length + uniquePlayers.length + uniqueTeams.length,
        platformBreakdown
      };

    } catch (error) {
      console.error('Sports content search error:', error);
      throw new Error('Failed to search sports content');
    }
  }

  /**
   * Search content on specific platform
   */
  private async searchPlatformContent(
    platformId: string,
    query: string,
    sport?: string,
    maxResults: number
  ): Promise<SportsSearchResult> {
    const platform = this.platforms.get(platformId);
    if (!platform) return { events: [], news: [], players: [], teams: [], totalResults: 0, platformBreakdown: {} };

    switch (platformId) {
      case 'nfl':
        return this.searchNFLContent(query, sport, maxResults);
      case 'nba':
        return this.searchNBAContent(query, sport, maxResults);
      case 'mlb':
        return this.searchMLBContent(query, sport, maxResults);
      case 'fifa':
        return this.searchFIFAContent(query, sport, maxResults);
      case 'espn':
        return this.searchESPNContent(query, sport, maxResults);
      case 'strava':
        return this.searchStravaContent(query, sport, maxResults);
      case 'nhl':
        return this.searchNHLContent(query, sport, maxResults);
      case 'pga':
        return this.searchPGAContent(query, sport, maxResults);
      default:
        return this.generateMockSportsContent(platformId, query, sport, maxResults);
    }
  }

  /**
   * Search NFL content
   */
  private async searchNFLContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock NFL API integration
    return this.generateMockSportsContent('nfl', query, sport, maxResults);
  }

  /**
   * Search NBA content
   */
  private async searchNBAContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock NBA API integration
    return this.generateMockSportsContent('nba', query, sport, maxResults);
  }

  /**
   * Search MLB content
   */
  private async searchMLBContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock MLB API integration
    return this.generateMockSportsContent('mlb', query, sport, maxResults);
  }

  /**
   * Search FIFA content
   */
  private async searchFIFAContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock FIFA API integration
    return this.generateMockSportsContent('fifa', query, sport, maxResults);
  }

  /**
   * Search ESPN content
   */
  private async searchESPNContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock ESPN API integration
    return this.generateMockSportsContent('espn', query, sport, maxResults);
  }

  /**
   * Search Strava content
   */
  private async searchStravaContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock Strava API integration
    return this.generateMockSportsContent('strava', query, sport, maxResults);
  }

  /**
   * Search NHL content
   */
  private async searchNHLContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock NHL API integration
    return this.generateMockSportsContent('nhl', query, sport, maxResults);
  }

  /**
   * Search PGA content
   */
  private async searchPGAContent(query: string, sport?: string, maxResults: number): Promise<SportsSearchResult> {
    // Mock PGA API integration
    return this.generateMockSportsContent('pga', query, sport, maxResults);
  }

  /**
   * Generate mock sports content
   */
  private generateMockSportsContent(
    platformId: string,
    query: string,
    sport?: string,
    maxResults: number
  ): SportsSearchResult {
    const platform = this.platforms.get(platformId);
    if (!platform) return { events: [], news: [], players: [], teams: [], totalResults: 0, platformBreakdown: {} };

    const events: SportsEvent[] = [];
    const news: SportsNews[] = [];
    const players: Player[] = [];
    const teams: Team[] = [];

    // Generate mock events
    for (let i = 0; i < Math.min(maxResults, 5); i++) {
      const event: SportsEvent = {
        id: `${platformId}_event_${i}`,
        sport: sport || platform.sports[0] || 'football',
        league: platform.name,
        homeTeam: this.generateMockTeam(`${platformId}_home_${i}`),
        awayTeam: this.generateMockTeam(`${platformId}_away_${i}`),
        startTime: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: ['scheduled', 'live', 'finished'][Math.floor(Math.random() * 3)] as any,
        score: {
          home: Math.floor(Math.random() * 50),
          away: Math.floor(Math.random() * 50),
          period: 'Q3'
        },
        venue: {
          name: `${platform.name} Stadium ${i + 1}`,
          city: 'New York',
          country: 'USA',
          capacity: Math.floor(Math.random() * 50000) + 20000
        },
        broadcast: {
          channels: ['ESPN', 'FOX Sports'],
          streaming: ['ESPN+', 'FuboTV'],
          radio: ['ESPN Radio']
        },
        odds: {
          home: Math.random() * 2 + 1,
          away: Math.random() * 2 + 1,
          overUnder: Math.random() * 20 + 40
        },
        platformRank: platform.rank,
        trustScore: platform.trustScore,
        isLive: Math.random() > 0.7,
        highlights: [`https://${platformId}.com/highlights/${i}`]
      };
      events.push(event);
    }

    // Generate mock news
    for (let i = 0; i < Math.min(maxResults, 3); i++) {
      const newsItem: SportsNews = {
        id: `${platformId}_news_${i}`,
        title: `${query} - ${platform.name} News ${i + 1}`,
        summary: `Breaking news about ${query} in ${platform.name}`,
        content: `Full article content about ${query}...`,
        author: `${platform.name} Reporter`,
        publishedAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString(),
        imageUrl: `https://via.placeholder.com/600x400?text=${platform.name}+News`,
        source: platform.name,
        tags: [query, platform.name, sport || 'sports'],
        sport: sport || platform.sports[0] || 'football',
        league: platform.name,
        platformRank: platform.rank,
        trustScore: platform.trustScore
      };
      news.push(newsItem);
    }

    // Generate mock players
    for (let i = 0; i < Math.min(maxResults, 3); i++) {
      const player: Player = {
        id: `${platformId}_player_${i}`,
        name: `Player ${i + 1}`,
        position: ['QB', 'RB', 'WR', 'TE', 'K'][Math.floor(Math.random() * 5)],
        team: this.generateMockTeam(`${platformId}_team_${i}`),
        jerseyNumber: Math.floor(Math.random() * 99) + 1,
        height: `${Math.floor(Math.random() * 12) + 5}'${Math.floor(Math.random() * 12)}"`,
        weight: `${Math.floor(Math.random() * 100) + 150} lbs`,
        age: Math.floor(Math.random() * 15) + 20,
        stats: {
          touchdowns: Math.floor(Math.random() * 20),
          yards: Math.floor(Math.random() * 2000),
          completions: Math.floor(Math.random() * 300)
        },
        photo: `https://via.placeholder.com/200x200?text=Player+${i + 1}`,
        status: 'active'
      };
      players.push(player);
    }

    // Generate mock teams
    for (let i = 0; i < Math.min(maxResults, 2); i++) {
      teams.push(this.generateMockTeam(`${platformId}_team_${i}`));
    }

    return {
      events,
      news,
      players,
      teams,
      totalResults: events.length + news.length + players.length + teams.length,
      platformBreakdown: { [platformId]: events.length + news.length + players.length + teams.length }
    };
  }

  /**
   * Generate mock team
   */
  private generateMockTeam(id: string): Team {
    const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'];
    const teamNames = ['Eagles', 'Giants', 'Cowboys', 'Patriots', 'Steelers'];
    
    const city = cities[Math.floor(Math.random() * cities.length)];
    const teamName = teamNames[Math.floor(Math.random() * teamNames.length)];
    
    return {
      id,
      name: `${city} ${teamName}`,
      abbreviation: teamName.substring(0, 3).toUpperCase(),
      logo: `https://via.placeholder.com/100x100?text=${teamName}`,
      city,
      colors: {
        primary: '#FF0000',
        secondary: '#0000FF'
      },
      record: {
        wins: Math.floor(Math.random() * 16),
        losses: Math.floor(Math.random() * 16),
        ties: Math.floor(Math.random() * 2),
        winPercentage: Math.random()
      },
      stats: {
        pointsPerGame: Math.random() * 30 + 15,
        pointsAllowed: Math.random() * 30 + 15,
        homeRecord: `${Math.floor(Math.random() * 8)}-${Math.floor(Math.random() * 8)}`,
        awayRecord: `${Math.floor(Math.random() * 8)}-${Math.floor(Math.random() * 8)}`
      }
    };
  }

  /**
   * Remove duplicate events
   */
  private removeDuplicateEvents(events: SportsEvent[]): SportsEvent[] {
    const seen = new Set<string>();
    return events.filter(event => {
      const key = `${event.homeTeam.name}_${event.awayTeam.name}_${event.startTime}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * Remove duplicate news
   */
  private removeDuplicateNews(news: SportsNews[]): SportsNews[] {
    const seen = new Set<string>();
    return news.filter(item => {
      if (seen.has(item.title)) return false;
      seen.add(item.title);
      return true;
    });
  }

  /**
   * Remove duplicate players
   */
  private removeDuplicatePlayers(players: Player[]): Player[] {
    const seen = new Set<string>();
    return players.filter(player => {
      if (seen.has(player.name)) return false;
      seen.add(player.name);
      return true;
    });
  }

  /**
   * Remove duplicate teams
   */
  private removeDuplicateTeams(teams: Team[]): Team[] {
    const seen = new Set<string>();
    return teams.filter(team => {
      if (seen.has(team.name)) return false;
      seen.add(team.name);
      return true;
    });
  }

  /**
   * Calculate platform breakdown
   */
  private calculatePlatformBreakdown(content: any[]): { [platform: string]: number } {
    const breakdown: { [platform: string]: number } = {};
    
    content.forEach(item => {
      const platform = item.platformRank || 'unknown';
      breakdown[platform] = (breakdown[platform] || 0) + 1;
    });

    return breakdown;
  }

  /**
   * Get live events
   */
  public async getLiveEvents(): Promise<SportsEvent[]> {
    try {
      const allEvents: SportsEvent[] = [];
      
      for (const platformId of this.platforms.keys()) {
        const result = await this.searchPlatformContent(platformId, 'live', undefined, 10);
        allEvents.push(...result.events.filter(event => event.isLive));
      }

      return allEvents;

    } catch (error) {
      console.error('Live events error:', error);
      throw new Error('Failed to get live events');
    }
  }

  /**
   * Get sports platforms
   */
  public getSportsPlatforms(): SportsPlatform[] {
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
}

export default SportsPlatformService;
