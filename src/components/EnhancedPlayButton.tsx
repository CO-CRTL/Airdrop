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
  onActive: (chain: 'ada' | 'erg' | 'all') => void;
  isConnected: boolean;
  isActive: boolean;
  isQueued: boolean;
  coinsEarned: number;
  totalCoins: number;
  isInfiniteMode: boolean;
  onInfiniteToggle: () => void;
  queuePosition?: number;
  queuePositionADA?: number;
  queuePositionERG?: number;
  totalPlayers?: number;
  totalPlayersADA?: number;
  totalPlayersERG?: number;
  selectedChain: 'ada' | 'erg' | 'all';
  onChainSelect: (chain: 'ada' | 'erg' | 'all') => void;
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
  onInfiniteToggle,
  queuePosition,
  queuePositionADA,
  queuePositionERG,
  totalPlayers,
  totalPlayersADA,
  totalPlayersERG,
  selectedChain,
  onChainSelect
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
      return 'Airdrop';
    } else if (isActive) {
      return 'Active';
    } else if (isConnected) {
      return 'Sign Active';
    } else {
      return 'Play';
    }
  };

  const getButtonIcon = () => {
    if (isInfiniteMode) {
      return 'infinite';
    } else if (isQueued) {
      return 'gift';
    } else if (isActive) {
      return 'play';
    } else if (isConnected) {
      return 'finger-print'; // Sign Active icon
    } else {
      return 'play-circle'; // Play icon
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
      onActive(selectedChain);
    } else if (!isConnected) {
      onConnect();
    }
  };

  // Enhanced rainbow colors for happiness and joy - smoother transitions
  const rainbowColors = [
    '#FF0080', '#FF4DA6', '#FF7FCC', '#FF99D9', 
    '#FFB3E6', '#FFCCF2', '#FFE5F9', '#FFFFFF',
    '#FFE5F9', '#FFCCF2', '#FFB3E6', '#FF99D9',
    '#FF7FCC', '#FF4DA6', '#FF0080', '#FF0066'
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

      {/* Chain Selection - Show when connected but not queued */}
      {isConnected && !isQueued && !isActive && (
        <View style={styles.chainSelectionContainer}>
          <Text style={[styles.chainSelectionLabel, { color: theme.colors.textSecondary }]}>Select Chain:</Text>
          <View style={styles.chainButtons}>
            <TouchableOpacity
              style={[
                styles.chainButton,
                selectedChain === 'ada' && styles.chainButtonActive,
                { 
                  borderColor: selectedChain === 'ada' ? '#0047FF' : theme.colors.border,
                  backgroundColor: selectedChain === 'ada' ? theme.colors.background : theme.colors.surface
                }
              ]}
              onPress={() => onChainSelect('ada')}
            >
              <Ionicons 
                name="logo-bitcoin" 
                size={16} 
                color={selectedChain === 'ada' ? '#0047FF' : theme.colors.textSecondary} 
              />
              <Text style={[
                styles.chainButtonText,
                selectedChain === 'ada' && styles.chainButtonTextActive,
                { color: selectedChain === 'ada' ? theme.colors.text : theme.colors.textSecondary }
              ]}>
                ADA
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.chainButton,
                selectedChain === 'erg' && styles.chainButtonActive,
                { 
                  borderColor: selectedChain === 'erg' ? '#FF6B35' : theme.colors.border,
                  backgroundColor: selectedChain === 'erg' ? theme.colors.background : theme.colors.surface
                }
              ]}
              onPress={() => onChainSelect('erg')}
            >
              <Ionicons 
                name="flash" 
                size={16} 
                color={selectedChain === 'erg' ? '#FF6B35' : theme.colors.textSecondary} 
              />
              <Text style={[
                styles.chainButtonText,
                selectedChain === 'erg' && styles.chainButtonTextActive,
                { color: selectedChain === 'erg' ? theme.colors.text : theme.colors.textSecondary }
              ]}>
                ERG
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.chainButton,
                selectedChain === 'all' && styles.chainButtonActive,
                { 
                  borderColor: selectedChain === 'all' ? '#8A2BE2' : theme.colors.border,
                  backgroundColor: selectedChain === 'all' ? theme.colors.background : theme.colors.surface
                }
              ]}
              onPress={() => onChainSelect('all')}
            >
              <Ionicons 
                name="apps" 
                size={16} 
                color={selectedChain === 'all' ? '#8A2BE2' : theme.colors.textSecondary} 
              />
              <Text style={[
                styles.chainButtonText,
                selectedChain === 'all' && styles.chainButtonTextActive,
                { color: selectedChain === 'all' ? theme.colors.text : theme.colors.textSecondary }
              ]}>
                ALL
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Queue Position Display */}
      {isQueued && (
        <Animated.View style={styles.queuePositionContainer}>
          {selectedChain === 'all' && queuePositionADA !== undefined && queuePositionERG !== undefined && (
            <>
              <Animated.Text style={[styles.queuePositionText, { color: '#0047FF' }]}>
                ADA: {queuePositionADA} / {totalPlayersADA || totalPlayers}
              </Animated.Text>
              <Animated.Text style={[styles.queuePositionText, { color: '#FF6B35' }]}>
                ERG: {queuePositionERG} / {totalPlayersERG || totalPlayers}
              </Animated.Text>
            </>
          )}
          {selectedChain === 'ada' && queuePositionADA !== undefined && totalPlayersADA !== undefined && (
            <Animated.Text style={[styles.queuePositionText, { color: interpolatedColor }]}>
              ADA: {queuePositionADA} / {totalPlayersADA}
            </Animated.Text>
          )}
          {selectedChain === 'erg' && queuePositionERG !== undefined && totalPlayersERG !== undefined && (
            <Animated.Text style={[styles.queuePositionText, { color: interpolatedColor }]}>
              ERG: {queuePositionERG} / {totalPlayersERG}
            </Animated.Text>
          )}
          {selectedChain === 'all' && queuePosition !== undefined && totalPlayers !== undefined && (
            <Animated.Text style={[styles.queuePositionText, { color: interpolatedColor }]}>
              Total: {queuePosition} / {totalPlayers}
            </Animated.Text>
          )}
        </Animated.View>
      )}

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
  chainSelectionContainer: {
    marginTop: 16,
    alignItems: 'center',
    width: 280,
  },
  chainSelectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  chainButtons: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    justifyContent: 'center',
  },
  chainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    gap: 6,
  },
  chainButtonActive: {},
  chainButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chainButtonTextActive: {
    fontWeight: '700',
  },
  queuePositionContainer: {
    marginTop: 12,
    alignItems: 'center',
    gap: 4,
  },
  queuePositionText: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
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
