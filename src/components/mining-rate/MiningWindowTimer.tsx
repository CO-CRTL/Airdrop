import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';

const MiningWindowTimer: React.FC = () => {
  const [timeUntilReset, setTimeUntilReset] = useState<string>('');

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const utcNow = new Date(now.getTime() + (now.getTimezoneOffset() * 60000));
      
      // Next reset at 02:00 UTC
      const nextReset = new Date(utcNow);
      nextReset.setUTCHours(2, 0, 0, 0);
      
      // If it's already past 02:00 UTC today, set to tomorrow
      if (utcNow.getUTCHours() >= 2) {
        nextReset.setUTCDate(nextReset.getUTCDate() + 1);
      }
      
      const timeDiff = nextReset.getTime() - utcNow.getTime();
      
      if (timeDiff > 0) {
        const hours = Math.floor(timeDiff / (1000 * 60 * 60));
        const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);
        
        setTimeUntilReset(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      } else {
        setTimeUntilReset('00:00:00');
      }
    };

    // Update immediately
    updateTimer();
    
    // Update every second
    const interval = setInterval(updateTimer, 1000);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <Card>
      <View style={styles.container}>
        <View style={styles.timerContent}>
          <Ionicons name="time-outline" size={20} color="#6B7280" />
          <Text style={styles.timerText}>
            {timeUntilReset} until next window
          </Text>
        </View>
        <Text style={styles.resetText}>
          (Resetting at 02:00 UTC)
        </Text>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  timerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  resetText: {
    fontSize: 12,
    color: '#6B7280',
  },
});

export default MiningWindowTimer;
