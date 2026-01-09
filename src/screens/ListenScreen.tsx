import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Listen - Music/Audio/Podcasts

interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration: number;
  coverUrl?: string;
  isPlaying?: boolean;
}

interface Playlist {
  id: string;
  name: string;
  trackCount: number;
  coverUrl?: string;
  creator?: string;
}

const ListenScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recentTracks, setRecentTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    // Mock data
    setRecentTracks([
      { id: '1', title: 'Crypto Dreams', artist: 'Blockchain Beats', duration: 234 },
      { id: '2', title: 'Digital Gold', artist: 'The Miners', duration: 187 },
      { id: '3', title: 'Decentralized', artist: 'Node Orchestra', duration: 312 },
    ]);

    setPlaylists([
      { id: '1', name: 'Focus Mode', trackCount: 24, creator: 'AI Generated' },
      { id: '2', name: 'Workout Mix', trackCount: 18, creator: 'Community' },
      { id: '3', name: 'Chill Vibes', trackCount: 32, creator: 'You' },
    ]);
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayTrack = (track: Track) => {
    setCurrentTrack(track);
    setIsPlaying(true);
  };

  const renderMiniPlayer = () => {
    if (!currentTrack) return null;

    return (
      <View style={[styles.miniPlayer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.miniPlayerInfo}>
          <View style={[styles.miniCover, { backgroundColor: theme.colors.primary }]}>
            <Ionicons name="musical-notes" size={20} color="#fff" />
          </View>
          <View style={styles.miniText}>
            <Text style={[styles.miniTitle, { color: theme.colors.text }]} numberOfLines={1}>
              {currentTrack.title}
            </Text>
            <Text style={[styles.miniArtist, { color: theme.colors.textSecondary }]} numberOfLines={1}>
              {currentTrack.artist}
            </Text>
          </View>
        </View>
        <View style={styles.miniControls}>
          <TouchableOpacity>
            <Ionicons name="play-skip-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setIsPlaying(!isPlaying)}>
            <Ionicons 
              name={isPlaying ? 'pause-circle' : 'play-circle'} 
              size={40} 
              color={theme.colors.primary} 
            />
          </TouchableOpacity>
          <TouchableOpacity>
            <Ionicons name="play-skip-forward" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderTrackItem = (track: Track) => (
    <TouchableOpacity
      key={track.id}
      style={[styles.trackItem, { backgroundColor: theme.colors.surface }]}
      onPress={() => handlePlayTrack(track)}
    >
      <View style={[styles.trackCover, { backgroundColor: theme.colors.primary + '20' }]}>
        <Ionicons name="musical-notes" size={24} color={theme.colors.primary} />
      </View>
      <View style={styles.trackInfo}>
        <Text style={[styles.trackTitle, { color: theme.colors.text }]}>{track.title}</Text>
        <Text style={[styles.trackArtist, { color: theme.colors.textSecondary }]}>{track.artist}</Text>
      </View>
      <Text style={[styles.trackDuration, { color: theme.colors.textSecondary }]}>
        {formatDuration(track.duration)}
      </Text>
    </TouchableOpacity>
  );

  const renderPlaylistCard = (playlist: Playlist) => (
    <TouchableOpacity
      key={playlist.id}
      style={[styles.playlistCard, { backgroundColor: theme.colors.surface }]}
    >
      <View style={[styles.playlistCover, { backgroundColor: theme.colors.primary }]}>
        <Ionicons name="musical-notes" size={32} color="#fff" />
      </View>
      <Text style={[styles.playlistName, { color: theme.colors.text }]} numberOfLines={1}>
        {playlist.name}
      </Text>
      <Text style={[styles.playlistInfo, { color: theme.colors.textSecondary }]}>
        {playlist.trackCount} tracks
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Listen" userPYBalance={0} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity style={[styles.quickAction, { backgroundColor: theme.colors.primary }]}>
            <Ionicons name="shuffle" size={20} color="#fff" />
            <Text style={styles.quickActionText}>Shuffle All</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickAction, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="heart" size={20} color={theme.colors.primary} />
            <Text style={[styles.quickActionText, { color: theme.colors.text }]}>Liked</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.quickAction, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="radio" size={20} color={theme.colors.primary} />
            <Text style={[styles.quickActionText, { color: theme.colors.text }]}>Radio</Text>
          </TouchableOpacity>
        </View>

        {/* Playlists */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Your Playlists</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {playlists.map(renderPlaylistCard)}
          </ScrollView>
        </View>

        {/* Recent Tracks */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Recently Played</Text>
          {recentTracks.map(renderTrackItem)}
        </View>

        {/* Spacer for mini player */}
        {currentTrack && <View style={{ height: 80 }} />}
      </ScrollView>

      {/* Mini Player */}
      {renderMiniPlayer()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  playlistCard: {
    width: 140,
    padding: 12,
    borderRadius: 12,
    marginRight: 12,
  },
  playlistCover: {
    width: 116,
    height: 116,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  playlistName: {
    fontSize: 14,
    fontWeight: '600',
  },
  playlistInfo: {
    fontSize: 12,
    marginTop: 2,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  trackCover: {
    width: 48,
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackInfo: {
    flex: 1,
    marginLeft: 12,
  },
  trackTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  trackArtist: {
    fontSize: 14,
    marginTop: 2,
  },
  trackDuration: {
    fontSize: 14,
  },
  miniPlayer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  miniPlayerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  miniCover: {
    width: 48,
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniText: {
    marginLeft: 12,
    flex: 1,
  },
  miniTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  miniArtist: {
    fontSize: 12,
  },
  miniControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
});

export default ListenScreen;

