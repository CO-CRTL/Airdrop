import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePhishingProtection } from './PhishingProtectionProvider';
import { useAuth } from '../context/UnifiedAuthContext';

interface PhishingCodeRefreshButtonProps {
  onCodeRefreshed?: (newCode: string) => void;
}

const PhishingCodeRefreshButton: React.FC<PhishingCodeRefreshButtonProps> = ({
  onCodeRefreshed,
}) => {
  const { user } = useAuth();
  const {
    isInitialized,
    currentPhishingCode,
    canRefreshCode,
    refreshPhishingCode,
  } = usePhishingProtection();
  
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const spinValue = new Animated.Value(0);
  const scaleValue = new Animated.Value(1);

  // Check if user has connected email
  const hasConnectedEmail = user?.email && user.email.includes('@') && !user.email.includes('@wallet.cardano.local');

  const handleLongPress = async () => {
    if (!isInitialized || !canRefreshCode || isRefreshing) return;

    setIsRefreshing(true);
    
    // Start loading animation
    Animated.parallel([
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ),
      Animated.sequence([
        Animated.timing(scaleValue, {
          toValue: 1.1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleValue, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ])
    ]).start();

    try {
      await refreshPhishingCode();
      
      if (currentPhishingCode) {
        onCodeRefreshed?.(currentPhishingCode);
        
        // Show success feedback
        Alert.alert(
          'Code Refreshed',
          `Your new phishing protection code is: ${currentPhishingCode}`,
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error refreshing code:', error);
      Alert.alert(
        'Error',
        'Failed to refresh phishing code',
        [{ text: 'OK' }]
      );
    } finally {
      setIsRefreshing(false);
      spinValue.setValue(0);
      scaleValue.setValue(1);
    }
  };

  const getButtonStyle = () => {
    if (isRefreshing) {
      return [styles.button, styles.buttonRefreshing];
    }
    if (!canRefreshCode) {
      return [styles.button, styles.buttonDisabled];
    }
    return [styles.button, styles.buttonEnabled];
  };

  const getIconColor = () => {
    if (isRefreshing) return '#3154A5';
    if (!canRefreshCode) return '#9CA3AF';
    return '#3154A5';
  };

  const getTextColor = () => {
    if (isRefreshing) return '#3154A5';
    if (!canRefreshCode) return '#9CA3AF';
    return '#3154A5';
  };

  const getButtonText = () => {
    if (isRefreshing) return 'Refreshing...';
    return 'Refresh Code';
  };

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Only show for users with connected email
  if (!isInitialized || !hasConnectedEmail) return null;

  return (
    <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
        <TouchableOpacity
          style={getButtonStyle()}
          onLongPress={handleLongPress}
          disabled={!canRefreshCode || isRefreshing}
          activeOpacity={0.7}
        >
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Ionicons
              name={isRefreshing ? "refresh" : "shield-checkmark"}
              size={20}
              color={getIconColor()}
            />
          </Animated.View>
          <Text style={[styles.buttonText, { color: getTextColor() }]}>
            {getButtonText()}
          </Text>
          {currentPhishingCode && (
            <Text style={styles.codeText}>
              {currentPhishingCode}
            </Text>
          )}
        </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 40,
  },
  buttonEnabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  buttonRefreshing: {
    backgroundColor: '#EBF8FF',
    borderColor: '#3154A5',
  },
  buttonDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
    fontFamily: 'monospace',
  },
});

export default PhishingCodeRefreshButton;
