import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MiningVerificationToggle from '../MiningVerificationToggle';

interface MiningButtonProps {
  state: 'READY' | 'LOADING' | 'AD_READY' | 'MINING' | 'COMPLETED' | 'ERROR';
  onPress: () => void;
  disabled?: boolean;
  countdown?: number;
  reward?: number;
  error?: string;
  verificationMethod: 'online' | 'onchain';
  onToggleVerification: (method: 'online' | 'onchain') => void;
}

const MiningButton: React.FC<MiningButtonProps> = ({
  state,
  onPress,
  disabled = false,
  countdown = 0,
  reward = 0,
  error = '',
  verificationMethod,
  onToggleVerification,
}) => {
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
            <Text style={styles.buttonText}>Mining...</Text>
            {countdown > 0 && (
              <Text style={styles.countdownText}>{countdown}s</Text>
            )}
          </View>
        );
      
      case 'COMPLETED':
        return (
          <View style={styles.completedContainer}>
            <Ionicons name="checkmark-circle" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>Mining Complete!</Text>
            {reward > 0 && (
              <Text style={styles.rewardText}>+{reward.toFixed(2)} CO</Text>
            )}
          </View>
        );
      
      case 'ERROR':
        return (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>Error</Text>
            {error && (
              <Text style={styles.errorText}>{error}</Text>
            )}
          </View>
        );
      
      default: // READY
        return (
          <View style={styles.readyContainer}>
            <Ionicons name="diamond" size={32} color="#FFFFFF" />
            <Text style={styles.buttonText}>Start Mining</Text>
          </View>
        );
    }
  };

  const getButtonStyle = () => {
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
      <TouchableOpacity
        style={getButtonStyle()}
        onPress={onPress}
        disabled={disabled || state === 'LOADING'}
        activeOpacity={0.8}
      >
        {getButtonContent()}
      </TouchableOpacity>
      
      {/* Verification Method Toggle */}
      <View style={styles.toggleContainer}>
        <MiningVerificationToggle
          verificationMethod={verificationMethod as 'online' | 'onchain'}
          onToggle={onToggleVerification}
          size="small"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  button: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  toggleContainer: {
    marginTop: 16,
  },
  readyButton: {
    backgroundColor: '#3154A5',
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
    backgroundColor: '#8B5CF6',
  },
  errorButton: {
    backgroundColor: '#EF4444',
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
  },
  adContainer: {
    alignItems: 'center',
  },
  miningContainer: {
    alignItems: 'center',
  },
  completedContainer: {
    alignItems: 'center',
  },
  errorContainer: {
    alignItems: 'center',
  },
  readyContainer: {
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
  },
  countdownText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  rewardText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
});

export default MiningButton;
