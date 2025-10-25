import { Platform } from 'react-native';
import Constants from 'expo-constants';

// 🎵 MUSIC STREAMING PLATFORMS INTERFACES

export interface SpotifyUserData {
  id: string;
  display_name: string;
  email: string;
  country: string;
  followers: { total: number };
  images: Array<{ url: string; height: number; width: number }>;
  product: string; // premium, free, etc.
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  description: string;
  tracks: { total: number };
  images: Array<{ url: string }>;
  owner: { display_name: string };
}

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: Array<{ name: string }>;
  album: { name: string; images: Array<{ url: string }> };
  duration_ms: number;
  popularity: number;
}

export interface SoundCloudUserData {
  id: number;
  username: string;
  full_name: string;
  avatar_url: string;
  followers_count: number;
  followings_count: number;
  public_favorites_count: number;
  track_count: number;
  playlist_count: number;
}

export interface SoundCloudTrack {
  id: number;
  title: string;
  description: string;
  duration: number;
  playback_count: number;
  favoritings_count: number;
  comment_count: number;
  artwork_url: string;
  user: { username: string; avatar_url: string };
}

export interface LastfmUserData {
  name: string;
  realname: string;
  url: string;
  image: Array<{ '#text': string; size: string }>;
  country: string;
  age: string;
  gender: string;
  subscriber: string;
  playcount: string;
  playlists: string;
  bootstrap: string;
  registered: { unixtime: string; '#text': string };
}

export interface LastfmTrack {
  name: string;
  artist: { name: string };
  album: { '#text': string };
  date: { uts: string; '#text': string };
  url: string;
  image: Array<{ '#text': string; size: string }>;
}

export interface BandcampUserData {
  id: number;
  name: string;
  url: string;
  location: string;
  bio: string;
  profile_image_url: string;
  fan_count: number;
  track_count: number;
  album_count: number;
}

export interface MusicPlatformConnection {
  platform: string;
  userId: string;
  username: string;
  displayName: string;
  profileImageUrl: string;
  isConnected: boolean;
  connectedAt: Date;
  lastSyncAt?: Date;
  stats: {
    playlists?: number;
    tracks?: number;
    followers?: number;
    following?: number;
    playCount?: number;
  };
}

export interface MusicListeningSession {
  id: string;
  platform: string;
  trackId: string;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  playedAt: Date;
  isCompleted: boolean;
  playTime: number; // in seconds
}

export interface MusicMission {
  id: string;
  title: string;
  description: string;
  category: 'listening' | 'creation' | 'discovery' | 'social' | 'integration';
  platform: string;
  difficulty: 'easy' | 'medium' | 'hard';
  baseReward: number;
  requirements: Array<{
    type: string;
    value: number;
    description: string;
  }>;
  isCompleted: boolean;
  progress: number;
  cooldownHours: number;
  unlockedAt?: Date;
  completedAt?: Date;
}

export interface MusicAchievement {
  id: string;
  name: string;
  description: string;
  category: 'listening' | 'creation' | 'discovery' | 'social' | 'integration';
  platform: string;
  difficulty: 'easy' | 'medium' | 'hard';
  requirements: {
    type: string;
    value: number;
    description: string;
  };
  isEarned: boolean;
  earnedAt?: Date;
  rewards: Array<{
    type: 'credits' | 'ed_points' | 'badge';
    value: number;
    description: string;
  }>;
}

class MusicStreamingService {
  private static instance: MusicStreamingService;
  private musicConnections: Map<string, MusicPlatformConnection[]> = new Map();
  private listeningSessions: Map<string, MusicListeningSession[]> = new Map();
  private musicMissions: Map<string, MusicMission[]> = new Map();
  private musicAchievements: Map<string, MusicAchievement[]> = new Map();

  private constructor() {
    this.initializeMusicMissions();
    this.initializeMusicAchievements();
  }

  public static getInstance(): MusicStreamingService {
    if (!MusicStreamingService.instance) {
      MusicStreamingService.instance = new MusicStreamingService();
    }
    return MusicStreamingService.instance;
  }

  // 🎵 SPOTIFY INTEGRATION
  async getSpotifyUserData(accessToken: string): Promise<SpotifyUserData | null> {
    try {
      const response = await fetch('https://api.spotify.com/v1/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Spotify user data');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching Spotify user data:', error);
      return null;
    }
  }

  async getSpotifyPlaylists(accessToken: string): Promise<SpotifyPlaylist[]> {
    try {
      const response = await fetch('https://api.spotify.com/v1/me/playlists', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Spotify playlists');
      }

      const data = await response.json();
      return data.items || [];
    } catch (error) {
      console.error('Error fetching Spotify playlists:', error);
      return [];
    }
  }

  async getSpotifyTopTracks(accessToken: string, timeRange: 'short_term' | 'medium_term' | 'long_term' = 'medium_term'): Promise<SpotifyTrack[]> {
    try {
      const response = await fetch(`https://api.spotify.com/v1/me/top/tracks?time_range=${timeRange}&limit=50`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Spotify top tracks');
      }

      const data = await response.json();
      return data.items || [];
    } catch (error) {
      console.error('Error fetching Spotify top tracks:', error);
      return [];
    }
  }

  async getSpotifyRecentlyPlayed(accessToken: string): Promise<SpotifyTrack[]> {
    try {
      const response = await fetch('https://api.spotify.com/v1/me/player/recently-played?limit=50', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Spotify recently played');
      }

      const data = await response.json();
      return data.items?.map((item: any) => item.track) || [];
    } catch (error) {
      console.error('Error fetching Spotify recently played:', error);
      return [];
    }
  }

  // 🎤 SOUNDCLOUD INTEGRATION
  async getSoundCloudUserData(accessToken: string): Promise<SoundCloudUserData | null> {
    try {
      const response = await fetch('https://api.soundcloud.com/me', {
        headers: {
          'Authorization': `OAuth ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch SoundCloud user data');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching SoundCloud user data:', error);
      return null;
    }
  }

  async getSoundCloudTracks(accessToken: string): Promise<SoundCloudTrack[]> {
    try {
      const response = await fetch('https://api.soundcloud.com/me/tracks', {
        headers: {
          'Authorization': `OAuth ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch SoundCloud tracks');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching SoundCloud tracks:', error);
      return [];
    }
  }

  async getSoundCloudLikes(accessToken: string): Promise<SoundCloudTrack[]> {
    try {
      const response = await fetch('https://api.soundcloud.com/me/favorites', {
        headers: {
          'Authorization': `OAuth ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch SoundCloud likes');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching SoundCloud likes:', error);
      return [];
    }
  }

  // 🔍 LAST.FM INTEGRATION
  async getLastfmUserData(apiKey: string, username: string): Promise<LastfmUserData | null> {
    try {
      const response = await fetch(`https://ws.audioscrobbler.com/2.0/?method=user.getinfo&user=${username}&api_key=${apiKey}&format=json`);

      if (!response.ok) {
        throw new Error('Failed to fetch Last.fm user data');
      }

      const data = await response.json();
      return data.user || null;
    } catch (error) {
      console.error('Error fetching Last.fm user data:', error);
      return null;
    }
  }

  async getLastfmRecentTracks(apiKey: string, username: string, limit: number = 50): Promise<LastfmTrack[]> {
    try {
      const response = await fetch(`https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${username}&api_key=${apiKey}&limit=${limit}&format=json`);

      if (!response.ok) {
        throw new Error('Failed to fetch Last.fm recent tracks');
      }

      const data = await response.json();
      return data.recenttracks?.track || [];
    } catch (error) {
      console.error('Error fetching Last.fm recent tracks:', error);
      return [];
    }
  }

  async getLastfmTopTracks(apiKey: string, username: string, period: '7day' | '1month' | '3month' | '6month' | '12month' | 'overall' = '1month'): Promise<LastfmTrack[]> {
    try {
      const response = await fetch(`https://ws.audioscrobbler.com/2.0/?method=user.gettoptracks&user=${username}&api_key=${apiKey}&period=${period}&format=json`);

      if (!response.ok) {
        throw new Error('Failed to fetch Last.fm top tracks');
      }

      const data = await response.json();
      return data.toptracks?.track || [];
    } catch (error) {
      console.error('Error fetching Last.fm top tracks:', error);
      return [];
    }
  }

  // 🎤 BANDCAMP INTEGRATION
  async getBandcampUserData(accessToken: string): Promise<BandcampUserData | null> {
    try {
      const response = await fetch('https://bandcamp.com/api/account/1/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Bandcamp user data');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching Bandcamp user data:', error);
      return null;
    }
  }

  // 📊 MUSIC CONNECTIONS MANAGEMENT
  async connectMusicPlatform(
    userId: string,
    platform: string,
    platformData: any,
    accessToken: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const connection: MusicPlatformConnection = {
        platform,
        userId: platformData.id || platformData.user_id,
        username: platformData.username || platformData.display_name,
        displayName: platformData.display_name || platformData.full_name,
        profileImageUrl: platformData.images?.[0]?.url || platformData.avatar_url || platformData.profile_image_url,
        isConnected: true,
        connectedAt: new Date(),
        lastSyncAt: new Date(),
        stats: {
          playlists: platformData.playlist_count || 0,
          tracks: platformData.track_count || 0,
          followers: platformData.followers?.total || platformData.followers_count || 0,
          following: platformData.followings_count || 0,
          playCount: platformData.playcount || 0
        }
      };

      const userConnections = this.musicConnections.get(userId) || [];
      const existingIndex = userConnections.findIndex(conn => conn.platform === platform);
      
      if (existingIndex >= 0) {
        userConnections[existingIndex] = connection;
      } else {
        userConnections.push(connection);
      }

      this.musicConnections.set(userId, userConnections);

      // Check for connection missions
      await this.checkMusicMissions(userId, 'platform_connected', 1, { platform });

      return { success: true };
    } catch (error) {
      console.error('Error connecting music platform:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to connect platform' };
    }
  }

  async getMusicConnections(userId: string): Promise<MusicPlatformConnection[]> {
    return this.musicConnections.get(userId) || [];
  }

  async disconnectMusicPlatform(userId: string, platform: string): Promise<{ success: boolean; error?: string }> {
    try {
      const userConnections = this.musicConnections.get(userId) || [];
      const filteredConnections = userConnections.filter(conn => conn.platform !== platform);
      this.musicConnections.set(userId, filteredConnections);

      return { success: true };
    } catch (error) {
      console.error('Error disconnecting music platform:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to disconnect platform' };
    }
  }

  // 🎧 LISTENING SESSIONS
  async recordListeningSession(
    userId: string,
    platform: string,
    trackData: any
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const session: MusicListeningSession = {
        id: `${userId}_${Date.now()}`,
        platform,
        trackId: trackData.id,
        trackName: trackData.name || trackData.title,
        artistName: trackData.artists?.[0]?.name || trackData.artist?.name,
        albumName: trackData.album?.name || trackData.album?.['#text'],
        duration: trackData.duration_ms || trackData.duration,
        playedAt: new Date(),
        isCompleted: false,
        playTime: 0
      };

      const userSessions = this.listeningSessions.get(userId) || [];
      userSessions.push(session);
      this.listeningSessions.set(userId, userSessions);

      // Check for listening missions
      await this.checkMusicMissions(userId, 'tracks_played', 1, { platform });

      return { success: true };
    } catch (error) {
      console.error('Error recording listening session:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Failed to record session' };
    }
  }

  async getListeningSessions(userId: string, platform?: string): Promise<MusicListeningSession[]> {
    const userSessions = this.listeningSessions.get(userId) || [];
    if (platform) {
      return userSessions.filter(session => session.platform === platform);
    }
    return userSessions;
  }

  // 🎯 MUSIC MISSIONS
  private initializeMusicMissions(): void {
    const missions: MusicMission[] = [
      // SPOTIFY MISSIONS
      {
        id: 'spotify_listener_bronze',
        title: 'Music Explorer',
        description: 'Listen to 100 songs on Spotify',
        category: 'listening',
        platform: 'spotify',
        difficulty: 'easy',
        baseReward: 5,
        requirements: [{ type: 'spotify_songs_played', value: 100, description: 'Play 100 songs' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'spotify_playlist_creator',
        title: 'Playlist Curator',
        description: 'Create 5 playlists on Spotify',
        category: 'creation',
        platform: 'spotify',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'spotify_playlists_created', value: 5, description: 'Create 5 playlists' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },
      {
        id: 'spotify_genre_explorer',
        title: 'Genre Explorer',
        description: 'Listen to 10 different genres on Spotify',
        category: 'discovery',
        platform: 'spotify',
        difficulty: 'medium',
        baseReward: 10,
        requirements: [{ type: 'spotify_genres_explored', value: 10, description: 'Listen to 10 genres' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 72
      },

      // SOUNDCLOUD MISSIONS
      {
        id: 'soundcloud_artist_supporter',
        title: 'Artist Supporter',
        description: 'Like 50 tracks on SoundCloud',
        category: 'social',
        platform: 'soundcloud',
        difficulty: 'easy',
        baseReward: 5,
        requirements: [{ type: 'soundcloud_tracks_liked', value: 50, description: 'Like 50 tracks' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 24
      },
      {
        id: 'soundcloud_creator',
        title: 'SoundCloud Creator',
        description: 'Upload 3 tracks to SoundCloud',
        category: 'creation',
        platform: 'soundcloud',
        difficulty: 'hard',
        baseReward: 15,
        requirements: [{ type: 'soundcloud_tracks_uploaded', value: 3, description: 'Upload 3 tracks' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 168 // 1 week
      },

      // LAST.FM MISSIONS
      {
        id: 'lastfm_scrobbler',
        title: 'Music Scrobbler',
        description: 'Scrobble 500 tracks on Last.fm',
        category: 'listening',
        platform: 'lastfm',
        difficulty: 'medium',
        baseReward: 8,
        requirements: [{ type: 'lastfm_tracks_scrobbled', value: 500, description: 'Scrobble 500 tracks' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },

      // CROSS-PLATFORM MISSIONS
      {
        id: 'music_platform_master',
        title: 'Music Platform Master',
        description: 'Connect to 3 music platforms',
        category: 'integration',
        platform: 'cross-platform',
        difficulty: 'medium',
        baseReward: 12,
        requirements: [{ type: 'music_platforms_connected', value: 3, description: 'Connect 3 platforms' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 48
      },
      {
        id: 'music_discovery_expert',
        title: 'Music Discovery Expert',
        description: 'Discover 100 new tracks across all platforms',
        category: 'discovery',
        platform: 'cross-platform',
        difficulty: 'hard',
        baseReward: 20,
        requirements: [{ type: 'new_tracks_discovered', value: 100, description: 'Discover 100 new tracks' }],
        isCompleted: false,
        progress: 0,
        cooldownHours: 168
      }
    ];

    this.musicMissions.set('default', missions);
  }

  async getMusicMissions(userId: string): Promise<MusicMission[]> {
    return this.musicMissions.get('default') || [];
  }

  async checkMusicMissions(
    userId: string,
    type: string,
    value: number,
    metadata?: any
  ): Promise<MusicMission[]> {
    try {
      const missions = await this.getMusicMissions(userId);
      const unlockedMissions: MusicMission[] = [];

      for (const mission of missions) {
        if (mission.isCompleted) continue;

        for (const requirement of mission.requirements) {
          if (requirement.type === type) {
            mission.progress = Math.min(mission.progress + value, requirement.value);
            
            if (mission.progress >= requirement.value && !mission.isCompleted) {
              mission.isCompleted = true;
              mission.completedAt = new Date();
              unlockedMissions.push(mission);

              // Award rewards
              console.log(`Music mission completed: ${mission.title}`);
            }
          }
        }
      }

      if (unlockedMissions.length > 0) {
        this.musicMissions.set('default', missions);
      }

      return unlockedMissions;
    } catch (error) {
      console.error('Error checking music missions:', error);
      return [];
    }
  }

  // 🏆 MUSIC ACHIEVEMENTS
  private initializeMusicAchievements(): void {
    const achievements: MusicAchievement[] = [
      {
        id: 'spotify_premium_user',
        name: 'Spotify Premium',
        description: 'Connect your Spotify Premium account',
        category: 'integration',
        platform: 'spotify',
        difficulty: 'easy',
        requirements: { type: 'spotify_premium_connected', value: 1, description: 'Connect Premium account' },
        isEarned: false,
        rewards: [{ type: 'credits', value: 10, description: 'Premium user bonus' }]
      },
      {
        id: 'soundcloud_artist',
        name: 'SoundCloud Artist',
        description: 'Upload your first track to SoundCloud',
        category: 'creation',
        platform: 'soundcloud',
        difficulty: 'medium',
        requirements: { type: 'soundcloud_track_uploaded', value: 1, description: 'Upload first track' },
        isEarned: false,
        rewards: [{ type: 'credits', value: 15, description: 'Artist creation bonus' }]
      },
      {
        id: 'lastfm_scrobbler_master',
        name: 'Scrobbling Master',
        description: 'Scrobble 1000 tracks on Last.fm',
        category: 'listening',
        platform: 'lastfm',
        difficulty: 'hard',
        requirements: { type: 'lastfm_tracks_scrobbled', value: 1000, description: 'Scrobble 1000 tracks' },
        isEarned: false,
        rewards: [{ type: 'credits', value: 25, description: 'Scrobbling mastery bonus' }]
      },
      {
        id: 'music_platform_collector',
        name: 'Platform Collector',
        description: 'Connect to 5 different music platforms',
        category: 'integration',
        platform: 'cross-platform',
        difficulty: 'hard',
        requirements: { type: 'music_platforms_connected', value: 5, description: 'Connect 5 platforms' },
        isEarned: false,
        rewards: [{ type: 'credits', value: 30, description: 'Platform mastery bonus' }]
      }
    ];

    this.musicAchievements.set('default', achievements);
  }

  async getMusicAchievements(userId: string): Promise<MusicAchievement[]> {
    return this.musicAchievements.get('default') || [];
  }

  async checkMusicAchievements(
    userId: string,
    type: string,
    value: number
  ): Promise<MusicAchievement[]> {
    try {
      const achievements = await this.getMusicAchievements(userId);
      const unlockedAchievements: MusicAchievement[] = [];

      for (const achievement of achievements) {
        if (achievement.isEarned) continue;

        if (achievement.requirements.type === type && value >= achievement.requirements.value) {
          achievement.isEarned = true;
          achievement.earnedAt = new Date();
          unlockedAchievements.push(achievement);

          console.log(`Music achievement unlocked: ${achievement.name}`);
        }
      }

      if (unlockedAchievements.length > 0) {
        this.musicAchievements.set('default', achievements);
      }

      return unlockedAchievements;
    } catch (error) {
      console.error('Error checking music achievements:', error);
      return [];
    }
  }

  // 📊 MUSIC ANALYTICS
  async getMusicStats(userId: string): Promise<{
    totalListeningTime: number;
    platformsConnected: number;
    tracksPlayed: number;
    missionsCompleted: number;
    achievementsEarned: number;
  }> {
    const connections = await this.getMusicConnections(userId);
    const sessions = await this.getListeningSessions(userId);
    const missions = await this.getMusicMissions(userId);
    const achievements = await this.getMusicAchievements(userId);

    const totalListeningTime = sessions.reduce((total, session) => total + session.playTime, 0);
    const tracksPlayed = sessions.length;
    const missionsCompleted = missions.filter(mission => mission.isCompleted).length;
    const achievementsEarned = achievements.filter(achievement => achievement.isEarned).length;

    return {
      totalListeningTime,
      platformsConnected: connections.length,
      tracksPlayed,
      missionsCompleted,
      achievementsEarned
    };
  }
}

export default MusicStreamingService;
