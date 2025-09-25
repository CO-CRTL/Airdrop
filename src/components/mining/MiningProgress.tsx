import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MiningProgressProps {
  miningState: 'READY' | 'LOADING' | 'AD_READY' | 'MINING' | 'COMPLETED' | 'ERROR';
  countdown: number;
  error: string;
  adStatus: string;
}

const MiningProgress: React.FC<MiningProgressProps> = ({
  miningState,
  countdown,
  error,
  adStatus,
}) => {
  const getStatusIcon = () => {
    switch (miningState) {
      case 'LOADING':
        return <ActivityIndicator size="large" color="#3154A5" />;
      case 'AD_READY':
        return <Ionicons name="play-circle" size={48} color="#10B981" />;
      case 'MINING':
        return <Ionicons name="flash" size={48} color="#F59E0B" />;
      case 'COMPLETED':
        return <Ionicons name="checkmark-circle" size={48} color="#10B981" />;
      case 'ERROR':
        return <Ionicons name="alert-circle" size={48} color="#EF4444" />;
      default:
        return <Ionicons name="diamond-outline" size={48} color="#6B7280" />;
    }
  };

  const getStatusText = () => {
    switch (miningState) {
      case 'LOADING':
        return 'Initializing mining...';
      case 'AD_READY':
        return 'Ready to mine!';
      case 'MINING':
        return `Mining in progress... ${countdown}s`;
      case 'COMPLETED':
        return 'Mining completed!';
      case 'ERROR':
        return error || 'Mining failed';
      default:
        return 'Ready to start mining';
    }
  };

  const getStatusColor = () => {
    switch (miningState) {
      case 'LOADING':
        return '#3154A5';
      case 'AD_READY':
        return '#10B981';
      case 'MINING':
        return '#F59E0B';
      case 'COMPLETED':
        return '#10B981';
      case 'ERROR':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.statusContainer}>
        {getStatusIcon()}
        <Text style={[styles.statusText, { color: getStatusColor() }]}>
          {getStatusText()}
        </Text>
        
        {miningState === 'MINING' && countdown > 0 && (
          <View style={styles.countdownContainer}>
            <Text style={styles.countdownText}>{countdown}</Text>
          </View>
        )}
        
        {adStatus && miningState !== 'ERROR' && (
          <Text style={styles.adStatusText}>
            Ad Status: {adStatus}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  statusContainer: {
    alignItems: 'center',
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  countdownContainer: {
    marginTop: 16,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  adStatusText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default MiningProgress;
