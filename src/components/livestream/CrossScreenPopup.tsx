import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Image
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface CrossScreenPopupProps {
  streamId: string;
  streamTitle: string;
  streamUsername: string;
  streamThumbnail?: string;
  currentScreen: 'feed' | 'watch' | 'listen';
  onJoin: () => void;
  onDismiss: () => void;
  onViewProfile: () => void;
}

const { width: screenWidth } = Dimensions.get('window');

const CrossScreenPopup: React.FC<CrossScreenPopupProps> = ({
  streamId,
  streamTitle,
  streamUsername,
  streamThumbnail,
  currentScreen,
  onJoin,
  onDismiss,
  onViewProfile
}) => {
  const { theme } = useTheme();
  const [isVisible, setIsVisible] = useState(true);
  const [slideAnimation] = useState(new Animated.Value(screenWidth));

  useEffect(() => {
    // Slide in animation
    Animated.timing(slideAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Auto-dismiss after 10 seconds
    const timer = setTimeout(() => {
      handleDismiss();
    }, 10000);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    Animated.timing(slideAnimation, {
      toValue: screenWidth,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsVisible(false);
      onDismiss();
    });
  };

  const handleJoin = () => {
    onJoin();
    handleDismiss();
  };

  const getScreenIcon = (screen: string) => {
    switch (screen) {
      case 'feed': return '📱';
      case 'watch': return '👀';
      case 'listen': return '🎧';
      default: return '📱';
    }
  };

  const getScreenName = (screen: string) => {
    switch (screen) {
      case 'feed': return 'Feed';
      case 'watch': return 'Watch';
      case 'listen': return 'Listen';
      default: return 'Feed';
    }
  };

  if (!isVisible) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.primary,
          transform: [{ translateX: slideAnimation }]
        }
      ]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.liveIcon}>🔴</Text>
          <Text style={[styles.liveText, { color: theme.colors.primary }]}>
            LIVE
          </Text>
        </View>
        <TouchableOpacity onPress={handleDismiss} style={styles.closeButton}>
          <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>
            ✕
          </Text>
        </TouchableOpacity>
      </View>

      {/* Stream Info */}
      <View style={styles.streamInfo}>
        <View style={styles.thumbnailContainer}>
          {streamThumbnail ? (
            <Image source={{ uri: streamThumbnail }} style={styles.thumbnail} />
          ) : (
            <View style={[styles.thumbnailPlaceholder, { backgroundColor: theme.colors.background }]}>
              <Text style={styles.thumbnailIcon}>📺</Text>
            </View>
          )}
          <View style={[styles.liveBadge, { backgroundColor: theme.colors.primary }]}>
            <Text style={[styles.liveBadgeText, { color: theme.colors.background }]}>
              LIVE
            </Text>
          </View>
        </View>

        <View style={styles.streamDetails}>
          <Text style={[styles.streamTitle, { color: theme.colors.text }]} numberOfLines={2}>
            {streamTitle}
          </Text>
          <Text style={[styles.streamUsername, { color: theme.colors.textSecondary }]}>
            by {streamUsername}
          </Text>
          <View style={styles.screenInfo}>
            <Text style={styles.screenIcon}>
              {getScreenIcon(currentScreen)}
            </Text>
            <Text style={[styles.screenText, { color: theme.colors.textSecondary }]}>
              Streaming on {getScreenName(currentScreen)}
            </Text>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.joinButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleJoin}
        >
          <Text style={[styles.joinButtonText, { color: theme.colors.background }]}>
            Join Stream
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.profileButton, { borderColor: theme.colors.border }]}
          onPress={onViewProfile}
        >
          <Text style={[styles.profileButtonText, { color: theme.colors.text }]}>
            View Profile
          </Text>
        </TouchableOpacity>
      </View>

      {/* Cross-Screen Info */}
      <View style={[styles.crossScreenInfo, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.crossScreenText, { color: theme.colors.textSecondary }]}>
          💡 This stream is available across all screens - Feed, Watch, and Listen
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    borderRadius: 12,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  liveText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  streamInfo: {
    flexDirection: 'row',
    padding: 16,
  },
  thumbnailContainer: {
    position: 'relative',
    marginRight: 12,
  },
  thumbnail: {
    width: 80,
    height: 60,
    borderRadius: 8,
  },
  thumbnailPlaceholder: {
    width: 80,
    height: 60,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailIcon: {
    fontSize: 24,
  },
  liveBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  streamDetails: {
    flex: 1,
  },
  streamTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  streamUsername: {
    fontSize: 14,
    marginBottom: 8,
  },
  screenInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  screenIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  screenText: {
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  joinButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  profileButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  crossScreenInfo: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  crossScreenText: {
    fontSize: 12,
    textAlign: 'center',
  },
});

export default CrossScreenPopup;

