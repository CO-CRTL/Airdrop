import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface EnhancedPlayButtonProps {
  onConnect: () => void;
  onActive: () => void;
  isConnected: boolean;
  isActive: boolean;
  isQueued: boolean;
  coinsEarned: number;
  totalCoins: number;
  isInfiniteMode: boolean;
  onInfiniteToggle: () => void;
}

const EnhancedPlayButton: React.FC<EnhancedPlayButtonProps> = ({
  onConnect,
  onActive,
  isConnected,
  isActive,
  isQueued,
  coinsEarned,
  totalCoins,
  isInfiniteMode,
  onInfiniteToggle
}) => {
  const { theme } = useTheme();
  const [isAnimating, setIsAnimating] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const [isTreasuryComplete, setIsTreasuryComplete] = useState(false);
  
  const rainbowAnimation = useRef(new Animated.Value(0)).current;
  const coinAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isQueued || isInfiniteMode) {
      startRainbowAnimation();
    } else {
      stopRainbowAnimation();
    }
  }, [isQueued, isInfiniteMode]);

  useEffect(() => {
    if (coinsEarned > 0) {
      showCoinAnimation();
    }
    
    // Stop when $0.01 is reached for user friendliness
    if (coinsEarned >= 0.01) {
      setIsTreasuryComplete(true);
      stopRainbowAnimation();
    }
  }, [coinsEarned]);

  const startRainbowAnimation = () => {
    setIsAnimating(true);
    Animated.loop(
      Animated.sequence([
        Animated.timing(rainbowAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: false,
        }),
        Animated.timing(rainbowAnimation, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: false,
        }),
      ])
    ).start();
  };

  const stopRainbowAnimation = () => {
    setIsAnimating(false);
    rainbowAnimation.setValue(0);
  };

  const showCoinAnimation = () => {
    setShowCoins(true);
    Animated.sequence([
      Animated.timing(coinAnimation, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(coinAnimation, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowCoins(false);
    });
  };

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopPulseAnimation = () => {
    pulseAnimation.setValue(1);
  };

  const getButtonStyle = () => {
    if (isInfiniteMode) {
      return {
        backgroundColor: '#1E40AF', // Dark blue for infinite mode
        borderColor: '#3B82F6',
      };
    } else if (isQueued) {
      return {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
      };
    } else if (isConnected) {
      return {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
      };
    } else {
      return {
        backgroundColor: '#87CEEB', // Baby blue
        borderColor: '#87CEEB',
      };
    }
  };

  const getButtonText = () => {
    if (isTreasuryComplete) {
      return 'Complete!';
    } else if (isInfiniteMode) {
      return 'Infinite Mode';
    } else if (isQueued) {
      return 'Processing...';
    } else if (isActive) {
      return 'Active';
    } else if (isConnected) {
      return 'Connect';
    } else {
      return 'Connect';
    }
  };

  const getButtonIcon = () => {
    if (isInfiniteMode) {
      return 'infinite';
    } else if (isQueued) {
      return 'hourglass';
    } else if (isActive) {
      return 'play';
    } else {
      return 'play-circle';
    }
  };

  const handlePress = () => {
    if (isTreasuryComplete) {
      return; // Do nothing when treasury is complete
    } else if (isInfiniteMode) {
      onInfiniteToggle();
    } else if (isQueued) {
      return; // Do nothing while queued
    } else if (isConnected && !isActive) {
      onActive();
    } else if (!isConnected) {
      onConnect();
    }
  };

  const rainbowColors = [
    '#FF0000', '#FF7F00', '#FFFF00', '#00FF00', 
    '#0000FF', '#4B0082', '#9400D3'
  ];

  const interpolatedColor = rainbowAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: rainbowColors,
  });

  return (
    <View style={styles.container}>
      {/* Rainbow background for queued state */}
      {isQueued && (
        <Animated.View
          style={[
            styles.rainbowBackground,
            {
              backgroundColor: interpolatedColor,
              opacity: 0.3,
            }
          ]}
        />
      )}

      {/* Main button */}
      <TouchableOpacity
        style={[
          styles.button,
          getButtonStyle(),
          isAnimating && styles.animatedButton,
        ]}
        onPress={handlePress}
        disabled={isQueued}
      >
        <Animated.View
          style={[
            styles.buttonContent,
            {
              transform: [{ scale: pulseAnimation }],
            }
          ]}
        >
          <Ionicons
            name={getButtonIcon() as any}
            size={32}
            color={isInfiniteMode ? '#FFFFFF' : theme.colors.background}
          />
          <Text
            style={[
              styles.buttonText,
              {
                color: isInfiniteMode ? '#FFFFFF' : theme.colors.background,
              }
            ]}
          >
            {getButtonText()}
          </Text>
        </Animated.View>
      </TouchableOpacity>

      {/* Coins display */}
      <View style={styles.coinsContainer}>
        <Text style={[styles.coinsText, { color: theme.colors.text }]}>
          Coins: {coinsEarned.toFixed(2)} / {totalCoins.toFixed(2)}
        </Text>
        <View style={styles.coinsBar}>
          <View
            style={[
              styles.coinsProgress,
              {
                width: `${(coinsEarned / totalCoins) * 100}%`,
                backgroundColor: theme.colors.primary,
              }
            ]}
          />
        </View>
      </View>

      {/* Infinite mode toggle */}
      {isConnected && !isQueued && (
        <TouchableOpacity
          style={[
            styles.infiniteToggle,
            {
              backgroundColor: isInfiniteMode ? theme.colors.primary : theme.colors.surface,
              borderColor: theme.colors.border,
            }
          ]}
          onPress={onInfiniteToggle}
        >
          <Ionicons
            name="infinite"
            size={16}
            color={isInfiniteMode ? theme.colors.background : theme.colors.text}
          />
          <Text
            style={[
              styles.infiniteText,
              {
                color: isInfiniteMode ? theme.colors.background : theme.colors.text,
              }
            ]}
          >
            Infinite Mode
          </Text>
        </TouchableOpacity>
      )}

      {/* Coin animation overlay */}
      {showCoins && (
        <Animated.View
          style={[
            styles.coinOverlay,
            {
              opacity: coinAnimation,
              transform: [
                {
                  translateY: coinAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -50],
                  }),
                },
              ],
            }
          ]}
        >
          <Text style={styles.coinText}>+{coinsEarned.toFixed(2)}</Text>
        </Animated.View>
      )}

      {/* Status indicator */}
      <View style={styles.statusContainer}>
        {isConnected && (
          <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
        )}
        {isActive && (
          <View style={[styles.statusDot, { backgroundColor: '#F59E0B' }]} />
        )}
        {isQueued && (
          <View style={[styles.statusDot, { backgroundColor: '#3B82F6' }]} />
        )}
        {isInfiniteMode && (
          <View style={[styles.statusDot, { backgroundColor: '#8B5CF6' }]} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    position: 'relative',
  },
  rainbowBackground: {
    position: 'absolute',
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    borderRadius: 60,
    zIndex: -1,
  },
  button: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  animatedButton: {
    shadowColor: '#FFD700',
    shadowOpacity: 0.5,
  },
  buttonContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 4,
    textAlign: 'center',
  },
  coinsContainer: {
    marginTop: 20,
    alignItems: 'center',
    width: 200,
  },
  coinsText: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  coinsBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  coinsProgress: {
    height: '100%',
    borderRadius: 4,
  },
  infiniteToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 15,
  },
  infiniteText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  coinOverlay: {
    position: 'absolute',
    top: -30,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  coinText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  statusContainer: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});

export default EnhancedPlayButton;
