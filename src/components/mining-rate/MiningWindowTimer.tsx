import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import ProgressBar from '../ProgressBar';
import { useEpoch } from '../../context/EpochContext';

const MiningWindowTimer: React.FC = () => {
  const { epochData, timeRemaining, progress, loading } = useEpoch();
  
  // Format time remaining
  const formatTime = () => {
    if (!timeRemaining) return '00:00:00';
    const { days, hours, minutes, seconds } = timeRemaining;
    const totalHours = (days * 24) + hours;
    return `${totalHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <Card title="Mining Window">
      {loading ? (
        <Text>Loading...</Text>
      ) : (
        <>
          <View style={styles.timerSection}>
            <Ionicons name="time-outline" size={24} color="#3154A5" />
            <View style={styles.timerInfo}>
              <Text style={styles.timerLabel}>Current Epoch</Text>
              <Text style={styles.timerValue}>{epochData?.epoch ?? '-'}</Text>
            </View>
          </View>
          
          <View style={styles.timerSection}>
            <Ionicons name="hourglass-outline" size={24} color="#F59E0B" />
            <View style={styles.timerInfo}>
              <Text style={styles.timerLabel}>Time Until End</Text>
              <Text style={styles.timerValue}>{formatTime()}</Text>
            </View>
          </View>

          <View style={styles.progressSection}>
            <Text style={styles.progressLabel}>Epoch Progress</Text>
            <ProgressBar current={progress * 100} max={100} progressColor="#3154A5" />
          </View>
        </>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  timerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  timerInfo: {
    marginLeft: 12,
  },
  timerLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 4,
  },
  timerValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  progressSection: {
    marginTop: 8,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
  },
});

export default MiningWindowTimer;
