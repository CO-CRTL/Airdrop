import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useClickManager } from '../hooks/useClickManager';

interface MiningButtonProps {
  onMiningClick: (clickCount: number) => void;
  isVerified: boolean;
  maxClicksPerSecond?: number;
  isMining?: boolean;
  onStartMining?: () => void;
  onStopMining?: () => void;
}

export const MiningButton: React.FC<MiningButtonProps> = ({
  onMiningClick,
  isVerified,
  maxClicksPerSecond = 1,
  isMining = false,
  onStartMining,
  onStopMining
}) => {
  const { 
    canClick, 
    clickCount, 
    handleClick, 
    timeUntilNextClick, 
    isRateLimited,
    progressToNextReward,
    clicksToNextReward,
    currentReward
  } = useClickManager(maxClicksPerSecond);

  const [periodicAdAvailable, setPeriodicAdAvailable] = useState(false);
  const [timeUntilNextAd, setTimeUntilNextAd] = useState(0);

  // Initialize periodic ad system for web
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const initializePeriodicAds = async () => {
      try {
        const PeriodicAdService = (await import('../services/PeriodicAdService')).default;
        const periodicAdService = PeriodicAdService.getInstance();
        
        // Check initial ad availability
        setPeriodicAdAvailable(periodicAdService.isAdAvailable());
        
        // Update time until next ad
        const updateTimeUntilNextAd = () => {
          const timeLeft = periodicAdService.getTimeUntilNextAd();
          setTimeUntilNextAd(timeLeft);
        };
        
        updateTimeUntilNextAd();
        const interval = setInterval(updateTimeUntilNextAd, 1000);
        
        // Listen for periodic ad availability
        const handleAdAvailable = () => {
          setPeriodicAdAvailable(true);
        };
        
        if (typeof window !== 'undefined') {
          window.addEventListener('periodicAdAvailable', handleAdAvailable);
        }
        
        return () => {
          clearInterval(interval);
          if (typeof window !== 'undefined') {
            window.removeEventListener('periodicAdAvailable', handleAdAvailable);
          }
        };
      } catch (error) {
        console.error('Error initializing periodic ads:', error);
      }
    };

    initializePeriodicAds();
  }, []);

  const handleMiningClick = () => {
    if (!isVerified) {
      Alert.alert('Verification Required', 'Please verify with ad first!');
      return;
    }

    // Try to process click
    const wasProcessed = handleClick();
    
    if (wasProcessed) {
      onMiningClick(clickCount);
    }
    // If not processed, silently ignore (no warning)
  };

  const handleStartMining = () => {
    if (onStartMining) {
      onStartMining();
    }
  };

  const handleStopMining = () => {
    if (onStopMining) {
      onStopMining();
    }
  };

  const getButtonText = () => {
    if (!isVerified) return 'Verify First';
    if (!isMining) return 'Start Mining';
    if (canClick) return 'Click to Mine';
    return `Wait ${timeUntilNextClick}s`;
  };

  const formatTimeUntilNextAd = (milliseconds: number) => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!isMining) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          style={[
            styles.startButton,
            !isVerified && styles.disabledButton
          ]}
          onPress={handleStartMining}
          disabled={!isVerified}
        >
          <Text style={[
            styles.startButtonText,
            !isVerified && styles.disabledButtonText
          ]}>
            {getButtonText()}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.miningContainer}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill,
              { width: `${progressToNextReward}%` }
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {clicksToNextReward} clicks to next 0.1 CO
        </Text>
      </View>

      {/* Mining Area */}
      <TouchableOpacity
        style={[
          styles.miningArea,
          isRateLimited && styles.rateLimitedArea,
          !canClick && styles.disabledMiningArea
        ]}
        onPress={handleMiningClick}
        disabled={!canClick}
      >
        <View style={styles.miningContent}>
          <Text style={styles.miningIcon}>⛏️</Text>
          <Text style={styles.miningButtonText}>{getButtonText()}</Text>
          {isRateLimited && (
            <Text style={styles.rateLimitText}>⏱️ Too fast!</Text>
          )}
        </View>
      </TouchableOpacity>

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Clicks</Text>
          <Text style={styles.statValue}>{clickCount}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Rewards</Text>
          <Text style={styles.statValue}>{currentReward.toFixed(1)} CO</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Progress</Text>
          <Text style={styles.statValue}>{progressToNextReward.toFixed(1)}%</Text>
        </View>
      </View>

      {/* Periodic Ad Container (Web only) */}
      {Platform.OS === 'web' && (
        <View style={styles.adContainer}>
          <Text style={styles.adTitle}>Periodic Ad (Every 10-30 mins)</Text>
          
          {periodicAdAvailable ? (
            <View style={styles.adAvailable}>
              <Text style={styles.adAvailableText}>
                ✅ Ad Available! Click to earn extra rewards
              </Text>
            </View>
          ) : (
            <View style={styles.adUnavailable}>
              <Text style={styles.adUnavailableText}>
                ⏰ Next ad in: {formatTimeUntilNextAd(timeUntilNextAd)}
              </Text>
            </View>
          )}
          
          <View style={styles.adPlaceholder}>
            <Text style={styles.adPlaceholderText}>
              {periodicAdAvailable ? 'Ad will appear here when clicked' : 'Ad not available yet'}
            </Text>
          </View>
        </View>
      )}

      {/* Stop Button */}
      <TouchableOpacity
        style={styles.stopButton}
        onPress={handleStopMining}
      >
        <Text style={styles.stopButtonText}>Stop Mining</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center'
  },
  startButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 200
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center'
  },
  disabledButton: {
    backgroundColor: '#ccc',
    opacity: 0.6
  },
  disabledButtonText: {
    color: '#999'
  },
  miningContainer: {
    alignItems: 'center',
    gap: 16,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  progressContainer: {
    width: '100%',
    maxWidth: 300
  },
  progressBar: {
    width: '100%',
    height: 20,
    backgroundColor: '#e9ecef',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 8
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#28a745',
    borderRadius: 10
  },
  progressText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500'
  },
  miningArea: {
    width: 200,
    height: 200,
    backgroundColor: '#007AFF',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8
  },
  rateLimitedArea: {
    backgroundColor: '#ff6b6b',
    transform: [{ scale: 0.95 }]
  },
  disabledMiningArea: {
    opacity: 0.8
  },
  miningContent: {
    alignItems: 'center'
  },
  miningIcon: {
    fontSize: 48,
    marginBottom: 8
  },
  miningButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4
  },
  rateLimitText: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    maxWidth: 300
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  statLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF'
  },
  adContainer: {
    width: '100%',
    maxWidth: 400,
    marginTop: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  adTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#495057',
    marginBottom: 8,
    textAlign: 'center'
  },
  adAvailable: {
    padding: 8,
    backgroundColor: '#d4edda',
    borderRadius: 4,
    marginBottom: 8
  },
  adAvailableText: {
    color: '#155724',
    textAlign: 'center',
    fontSize: 14
  },
  adUnavailable: {
    padding: 8,
    backgroundColor: '#f8d7da',
    borderRadius: 4,
    marginBottom: 8
  },
  adUnavailableText: {
    color: '#721c24',
    textAlign: 'center',
    fontSize: 14
  },
  adPlaceholder: {
    width: '100%',
    minHeight: 100,
    backgroundColor: '#f8f9fa',
    borderRadius: 4,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#dee2e6',
    alignItems: 'center',
    justifyContent: 'center'
  },
  adPlaceholderText: {
    color: '#6c757d',
    fontSize: 14
  },
  stopButton: {
    backgroundColor: '#dc3545',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  }
});