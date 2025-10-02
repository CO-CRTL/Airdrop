import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSharedValue, useAnimatedStyle, withRepeat, withTiming, interpolateColor } from 'react-native-worklets';

interface RainbowMineButtonProps {
  state: 'READY' | 'LOADING' | 'AD_READY' | 'MINING' | 'COMPLETED' | 'ERROR';
  onPress: () => void;
  disabled?: boolean;
  countdown?: number;
  reward?: number;
  error?: string;
  isSecondClick?: boolean;
}

const RainbowMineButton: React.FC<RainbowMineButtonProps> = ({
  state,
  onPress,
  disabled = false,
  countdown = 0,
  reward = 0,
  error = '',
  isSecondClick = false,
}) => {
  const rainbowValue = useSharedValue(0);
  const scaleValue = useSharedValue(1);

  // Rainbow colors for second click
  const rainbowColors = [
    '#DC2626', // Red
    '#F59E0B', // Yellow
    '#10B981', // Teal
    '#3B82F6', // Blue
    '#8B5CF6', // Purple
    '#EF4444', // Red (brighter)
    '#FCD34D', // Yellow (brighter)
    '#06B6D4', // Light Blue
  ];

  useEffect(() => {
    if (isSecondClick && state === 'READY') {
      // Start smooth rainbow animation using worklets
      rainbowValue.value = withRepeat(
        withTiming(1, { duration: 2000 }),
        -1, // infinite repeat
        true // reverse
      );
      
      // Add subtle scale animation
      scaleValue.value = withRepeat(
        withTiming(1.05, { duration: 1000 }),
        -1,
        true
      );
    } else {
      rainbowValue.value = 0;
      scaleValue.value = 1;
    }
  }, [isSecondClick, state]);

  const animatedStyle = useAnimatedStyle(() => {
    'worklet';
    if (isSecondClick && state === 'READY') {
      return {
        backgroundColor: interpolateColor(
          rainbowValue.value,
          [0, 1],
          rainbowColors
        ),
        transform: [
          { scale: scaleValue.value }
        ]
      };
    }
    return {};
  });

  const getButtonContent = () => {
    switch (state) {
      case 'LOADING':
        return (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        );
      
      case 'AD_READY':
        return (
          <View style={styles.adContainer}>
            <Ionicons name="play" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>Watch Ad to Mine</Text>
          </View>
        );
      
      case 'MINING':
        return (
          <View style={styles.miningContainer}>
            <Ionicons name="diamond" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {countdown > 0 ? `Mining... ${countdown}s` : 'Mining...'}
            </Text>
          </View>
        );
      
      case 'COMPLETED':
        return (
          <View style={styles.completedContainer}>
            <Ionicons name="checkmark-circle" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {reward > 0 ? `+${reward.toFixed(2)} CO Earned!` : 'Mining Complete!'}
            </Text>
          </View>
        );
      
      case 'ERROR':
        return (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {error || 'Mining Failed'}
            </Text>
          </View>
        );
      
      default:
        return (
          <View style={styles.readyContainer}>
            <Ionicons name="diamond" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {isSecondClick ? 'Mine Again!' : 'Start Mining'}
            </Text>
          </View>
        );
    }
  };

  const getButtonStyle = () => {
    // Default colors based on state
    switch (state) {
      case 'LOADING':
        return [styles.button, styles.loadingButton];
      case 'AD_READY':
        return [styles.button, styles.adButton];
      case 'MINING':
        return [styles.button, styles.miningButton];
      case 'COMPLETED':
        return [styles.button, styles.completedButton];
      case 'ERROR':
        return [styles.button, styles.errorButton];
      default:
        return [styles.button, styles.readyButton];
    }
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[getButtonStyle(), animatedStyle]}>
        <TouchableOpacity
          style={styles.touchable}
          onPress={onPress}
          disabled={disabled || state === 'LOADING' || state === 'MINING'}
          activeOpacity={0.8}
        >
          {getButtonContent()}
        </TouchableOpacity>
      </Animated.View>
      
      {isSecondClick && state === 'READY' && (
        <View style={styles.rainbowIndicator}>
          <Ionicons name="flash" size={16} color="#F59E0B" />
          <Text style={styles.rainbowText}>Second Click - Sign Transaction</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 16,
  },
  button: {
    width: '100%',
    height: 60,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  touchable: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  readyButton: {
    backgroundColor: '#3B82F6',
  },
  loadingButton: {
    backgroundColor: '#6B7280',
  },
  adButton: {
    backgroundColor: '#F59E0B',
  },
  miningButton: {
    backgroundColor: '#10B981',
  },
  completedButton: {
    backgroundColor: '#059669',
  },
  errorButton: {
    backgroundColor: '#EF4444',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  adContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  miningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  completedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  readyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  rainbowIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 6,
  },
  rainbowText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F59E0B',
  },
});

export default RainbowMineButton;