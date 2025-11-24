/**
 * Video Preview Player Component
 * Shows a small video player in the corner of Watch screen
 * Can be expanded to full screen, maintains pause state
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { useTheme } from '../../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PREVIEW_WIDTH = 200;
const PREVIEW_HEIGHT = 112; // 16:9 aspect ratio
const CORNER_PADDING = 16;

interface VideoPreviewPlayerProps {
  videoUrl: string;
  thumbnailUrl?: string;
  title?: string;
  autoPlay?: boolean;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

interface VideoPlaybackState {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isLoaded: boolean;
}

const VideoPreviewPlayer: React.FC<VideoPreviewPlayerProps> = ({
  videoUrl,
  thumbnailUrl,
  title,
  autoPlay = true,
  position = 'bottom-right',
}) => {
  const { theme } = useTheme();
  const videoRef = useRef<Video>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [playbackState, setPlaybackState] = useState<VideoPlaybackState>({
    currentTime: 0,
    duration: 0,
    isPlaying: false,
    isLoaded: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const STORAGE_KEY = `video_playback_state_${videoUrl}`;

  useEffect(() => {
    loadPlaybackState();
    return () => {
      savePlaybackState();
    };
  }, []);

  useEffect(() => {
    if (playbackState.isLoaded && autoPlay && !isExpanded) {
      // Auto-play when loaded (if enabled)
      handlePlay();
    }
  }, [playbackState.isLoaded, autoPlay, isExpanded]);

  const loadPlaybackState = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const state = JSON.parse(stored);
        setPlaybackState((prev) => ({
          ...prev,
          currentTime: state.currentTime || 0,
        }));
      }
    } catch (error) {
      console.error('Error loading playback state:', error);
    }
  };

  const savePlaybackState = async () => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentTime: playbackState.currentTime,
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.error('Error saving playback state:', error);
    }
  };

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      setPlaybackState({
        currentTime: status.positionMillis / 1000,
        duration: status.durationMillis ? status.durationMillis / 1000 : 0,
        isPlaying: status.isPlaying,
        isLoaded: true,
      });

      // Save state periodically
      if (status.positionMillis % 5000 < 100) {
        // Every ~5 seconds
        savePlaybackState();
      }
    } else if (status.error) {
      setHasError(true);
      setIsLoading(false);
      console.error('Video playback error:', status.error);
    }
  };

  const handlePlay = async () => {
    try {
      if (videoRef.current) {
        if (playbackState.currentTime > 0) {
          // Resume from saved position
          await videoRef.current.setPositionAsync(playbackState.currentTime * 1000);
        }
        await videoRef.current.playAsync();
      }
    } catch (error) {
      console.error('Error playing video:', error);
    }
  };

  const handlePause = async () => {
    try {
      if (videoRef.current) {
        await videoRef.current.pauseAsync();
        savePlaybackState();
      }
    } catch (error) {
      console.error('Error pausing video:', error);
    }
  };

  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
    if (!isExpanded) {
      // When expanding, ensure video is playing
      handlePlay();
    }
  };

  const handleLoadStart = () => {
    setIsLoading(true);
    setHasError(false);
  };

  const handleLoad = () => {
    setIsLoading(false);
    setPlaybackState((prev) => ({ ...prev, isLoaded: true }));
    // Seek to saved position if available
    if (playbackState.currentTime > 0 && videoRef.current) {
      videoRef.current.setPositionAsync(playbackState.currentTime * 1000);
    }
  };

  const getPositionStyle = () => {
    switch (position) {
      case 'bottom-right':
        return {
          bottom: CORNER_PADDING,
          right: CORNER_PADDING,
        };
      case 'bottom-left':
        return {
          bottom: CORNER_PADDING,
          left: CORNER_PADDING,
        };
      case 'top-right':
        return {
          top: CORNER_PADDING,
          right: CORNER_PADDING,
        };
      case 'top-left':
        return {
          top: CORNER_PADDING,
          left: CORNER_PADDING,
        };
      default:
        return {
          bottom: CORNER_PADDING,
          right: CORNER_PADDING,
        };
    }
  };

  const styles = createStyles(theme);

  if (hasError) {
    return null; // Don't show player if there's an error
  }

  return (
    <>
      {/* Preview Player (Corner) */}
      <View style={[styles.previewContainer, getPositionStyle()]}>
        <TouchableOpacity
          style={styles.previewTouchable}
          onPress={handleToggleExpand}
          activeOpacity={0.8}
        >
          <Video
            ref={videoRef}
            source={{ uri: videoUrl }}
            style={styles.previewVideo}
            resizeMode={ResizeMode.COVER}
            isLooping={false}
            isMuted={true} // Muted in preview
            shouldPlay={autoPlay && playbackState.isLoaded}
            onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
            onLoadStart={handleLoadStart}
            onLoad={handleLoad}
            useNativeControls={false}
          />

          {/* Overlay Controls */}
          <View style={styles.previewOverlay}>
            {isLoading && (
              <ActivityIndicator size="small" color="#FFFFFF" />
            )}
            {!isLoading && (
              <TouchableOpacity
                style={styles.playPauseButton}
                onPress={(e) => {
                  e.stopPropagation();
                  if (playbackState.isPlaying) {
                    handlePause();
                  } else {
                    handlePlay();
                  }
                }}
              >
                <Ionicons
                  name={playbackState.isPlaying ? 'pause' : 'play'}
                  size={24}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            )}
          </View>

          {/* Expand Indicator */}
          <View style={styles.expandIndicator}>
            <Ionicons name="expand" size={16} color="#FFFFFF" />
          </View>

          {/* Title (if provided) */}
          {title && (
            <View style={styles.previewTitleContainer}>
              <Text style={styles.previewTitle} numberOfLines={1}>
                {title}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Expanded Modal */}
      <Modal
        visible={isExpanded}
        animationType="fade"
        transparent={false}
        onRequestClose={handleToggleExpand}
      >
        <View style={styles.expandedContainer}>
          {/* Header */}
          <View style={styles.expandedHeader}>
            <TouchableOpacity
              onPress={handleToggleExpand}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={28} color={theme.colors.text} />
            </TouchableOpacity>
            {title && (
              <Text style={styles.expandedTitle} numberOfLines={1}>
                {title}
              </Text>
            )}
            <View style={styles.placeholder} />
          </View>

          {/* Video Player */}
          <View style={styles.expandedVideoContainer}>
            <Video
              ref={videoRef}
              source={{ uri: videoUrl }}
              style={styles.expandedVideo}
              resizeMode={ResizeMode.CONTAIN}
              isLooping={false}
              isMuted={false} // Unmuted when expanded
              shouldPlay={true}
              onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
              useNativeControls={true}
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    previewContainer: {
      position: 'absolute',
      width: PREVIEW_WIDTH,
      height: PREVIEW_HEIGHT,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: '#000000',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
      zIndex: 1000,
    },
    previewTouchable: {
      width: '100%',
      height: '100%',
    },
    previewVideo: {
      width: '100%',
      height: '100%',
    },
    previewOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    playPauseButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    expandIndicator: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    previewTitleContainer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    previewTitle: {
      fontSize: 11,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    expandedContainer: {
      flex: 1,
      backgroundColor: '#000000',
    },
    expandedHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
    },
    closeButton: {
      padding: 4,
    },
    expandedTitle: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
      marginHorizontal: 16,
    },
    placeholder: {
      width: 36,
    },
    expandedVideoContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    expandedVideo: {
      width: SCREEN_WIDTH,
      height: SCREEN_HEIGHT * 0.8,
    },
  });

export default VideoPreviewPlayer;

