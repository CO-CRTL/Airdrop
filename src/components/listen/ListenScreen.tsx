import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import CrossScreenLivestreamService, { LiveStream, RadioChannel } from '../../services/CrossScreenLivestreamService';

interface ListenScreenProps {
  userId: string;
  onStreamJoin: (streamId: string) => void;
  onRadioChannelJoin: (channelId: string) => void;
}

const ListenScreen: React.FC<ListenScreenProps> = ({
  userId,
  onStreamJoin,
  onRadioChannelJoin
}) => {
  const { theme } = useTheme();
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [radioChannels, setRadioChannels] = useState<RadioChannel[]>([]);
  const [algorithm, setAlgorithm] = useState<string>('balanced');
  const [phoneClosedMinutes, setPhoneClosedMinutes] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const crossScreenService = CrossScreenLivestreamService.getInstance();

  useEffect(() => {
    loadListenFeed();
    startPhoneClosedTracking();
  }, [userId]);

  const loadListenFeed = async () => {
    try {
      setIsLoading(true);
      const feed = await crossScreenService.getPersonalizedListenFeed(
        userId,
        phoneClosedMinutes
      );
      
      setStreams(feed.streams);
      setRadioChannels(feed.radioChannels);
      setAlgorithm(feed.algorithm);
    } catch (error) {
      console.error('Error loading listen feed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const startPhoneClosedTracking = () => {
    // This would track when the phone is closed/opened
    // For now, simulating with random values
    const interval = setInterval(() => {
      setPhoneClosedMinutes(prev => prev + 1);
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadListenFeed();
    setRefreshing(false);
  };

  const handleStreamJoin = (streamId: string) => {
    onStreamJoin(streamId);
  };

  const handleRadioChannelJoin = (channelId: string) => {
    onRadioChannelJoin(channelId);
  };

  const getAlgorithmDescription = (algo: string) => {
    switch (algo) {
      case 'trending':
        return 'Showing trending content (you\'ve been away for 60+ minutes)';
      case 'personalized':
        return 'Showing personalized content (you\'ve been away for 30+ minutes)';
      case 'live':
        return 'Showing live and interactive content (you\'re active)';
      default:
        return 'Showing balanced content';
    }
  };

  const getAlgorithmIcon = (algo: string) => {
    switch (algo) {
      case 'trending':
        return '📈';
      case 'personalized':
        return '🎯';
      case 'live':
        return '🔴';
      default:
        return '⚖️';
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          🎧 Listen
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Audio-focused live content and radio channels
        </Text>
        
        {/* Algorithm Info */}
        <View style={[styles.algorithmInfo, { backgroundColor: theme.colors.background }]}>
          <Text style={styles.algorithmIcon}>
            {getAlgorithmIcon(algorithm)}
          </Text>
          <Text style={[styles.algorithmText, { color: theme.colors.textSecondary }]}>
            {getAlgorithmDescription(algorithm)}
          </Text>
        </View>
      </View>

      {/* Radio Channels */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          📻 Free Radio Channels
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          24/7 AI-generated content and live shows
        </Text>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {radioChannels.map((channel) => (
            <TouchableOpacity
              key={channel.id}
              style={[styles.radioChannelCard, { backgroundColor: theme.colors.surface }]}
              onPress={() => handleRadioChannelJoin(channel.id)}
            >
              <View style={styles.radioChannelHeader}>
                <Text style={styles.radioChannelIcon}>📻</Text>
                <Text style={[styles.radioChannelName, { color: theme.colors.text }]}>
                  {channel.name}
                </Text>
              </View>
              
              <Text style={[styles.radioChannelDescription, { color: theme.colors.textSecondary }]}>
                {channel.description}
              </Text>
              
              <View style={styles.radioChannelInfo}>
                <Text style={[styles.radioChannelShow, { color: theme.colors.primary }]}>
                  {channel.currentShow}
                </Text>
                <Text style={[styles.radioChannelDJ, { color: theme.colors.textSecondary }]}>
                  DJ: {channel.dj}
                </Text>
              </View>
              
              <View style={styles.radioChannelFooter}>
                <Text style={styles.liveIndicator}>🔴</Text>
                <Text style={[styles.listenerCount, { color: theme.colors.textSecondary }]}>
                  {channel.listenerCount} listeners
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Live Streams */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          🎵 Live Streams
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Audio-focused live content from the community
        </Text>
        
        {streams.map((stream) => (
          <TouchableOpacity
            key={stream.id}
            style={[styles.streamCard, { backgroundColor: theme.colors.surface }]}
            onPress={() => handleStreamJoin(stream.id)}
          >
            <View style={styles.streamHeader}>
              <View style={styles.streamTitleRow}>
                <Text style={styles.liveIndicator}>🔴</Text>
                <Text style={[styles.streamTitle, { color: theme.colors.text }]}>
                  {stream.title}
                </Text>
              </View>
              <Text style={[styles.streamUsername, { color: theme.colors.textSecondary }]}>
                by {stream.username}
              </Text>
            </View>
            
            <Text style={[styles.streamDescription, { color: theme.colors.textSecondary }]}>
              {stream.description}
            </Text>
            
            <View style={styles.streamFooter}>
              <View style={styles.streamInfo}>
                <Text style={styles.streamCategoryIcon}>
                  {stream.category === 'music' ? '🎵' : 
                   stream.category === 'talk' ? '💬' :
                   stream.category === 'gaming' ? '🎮' :
                   stream.category === 'education' ? '📚' :
                   stream.category === 'entertainment' ? '🎭' :
                   stream.category === 'news' ? '📰' :
                   stream.category === 'sports' ? '⚽' : '📱'}
                </Text>
                <Text style={[styles.streamCategory, { color: theme.colors.textSecondary }]}>
                  {stream.category}
                </Text>
              </View>
              
              <View style={styles.streamStats}>
                <Text style={[styles.viewerCount, { color: theme.colors.primary }]}>
                  {stream.viewerCount} listening
                </Text>
                {stream.phoneClosedListeners > 0 && (
                  <Text style={[styles.phoneClosedCount, { color: theme.colors.textSecondary }]}>
                    {stream.phoneClosedListeners} background
                  </Text>
                )}
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Phone Closed Info */}
      <View style={[styles.phoneInfo, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.phoneInfoTitle, { color: theme.colors.text }]}>
          📱 Phone Status
        </Text>
        <Text style={[styles.phoneInfoText, { color: theme.colors.textSecondary }]}>
          Closed for {phoneClosedMinutes} minutes
        </Text>
        <Text style={[styles.phoneInfoDescription, { color: theme.colors.textSecondary }]}>
          The algorithm adjusts content based on your phone usage patterns
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 16,
  },
  algorithmInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  algorithmIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  algorithmText: {
    fontSize: 14,
    flex: 1,
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
  },
  radioChannelCard: {
    width: 200,
    padding: 16,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  radioChannelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  radioChannelIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  radioChannelName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  radioChannelDescription: {
    fontSize: 12,
    marginBottom: 12,
  },
  radioChannelInfo: {
    marginBottom: 12,
  },
  radioChannelShow: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  radioChannelDJ: {
    fontSize: 12,
  },
  radioChannelFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveIndicator: {
    fontSize: 12,
  },
  listenerCount: {
    fontSize: 12,
  },
  streamCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  streamHeader: {
    marginBottom: 8,
  },
  streamTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  streamTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
    flex: 1,
  },
  streamUsername: {
    fontSize: 14,
  },
  streamDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  streamFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  streamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streamCategoryIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  streamCategory: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  streamStats: {
    alignItems: 'flex-end',
  },
  viewerCount: {
    fontSize: 12,
    fontWeight: '600',
  },
  phoneClosedCount: {
    fontSize: 10,
    marginTop: 2,
  },
  phoneInfo: {
    padding: 16,
    margin: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  phoneInfoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  phoneInfoText: {
    fontSize: 14,
    marginBottom: 8,
  },
  phoneInfoDescription: {
    fontSize: 12,
    textAlign: 'center',
  },
});

export default ListenScreen;

