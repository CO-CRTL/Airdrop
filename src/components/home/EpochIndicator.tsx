import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import BlockfrostService from '../../services/BlockfrostService';

interface EpochIndicatorProps {
  isAuthenticated: boolean;
  onPress: () => void;
}

const EpochIndicator: React.FC<EpochIndicatorProps> = ({ isAuthenticated, onPress }) => {
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState(0);

  useEffect(() => {
    let interval: any;
    const loadEpoch = async () => {
      try {
        const bf: any = BlockfrostService.getInstance ? BlockfrostService.getInstance() : BlockfrostService;
        const latest = await bf.getLatestEpoch();
        if (latest) {
          setEpochNumber(latest.epoch);
          const startMs = latest.start_time * 1000;
          const endMs = latest.end_time * 1000;
          const total = endMs - startMs;
          const update = () => {
            const now = Date.now();
            const remaining = Math.max(0, endMs - now);
            setEpochProgress(total > 0 ? remaining / total : 0);
            if (remaining === 0) loadEpoch();
          };
          update();
          clearInterval(interval);
          interval = setInterval(update, 1000);
        }
      } catch (e) {}
    };
    if (isAuthenticated) loadEpoch();
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  return (
    <TouchableOpacity onPress={onPress} style={styles.button}>
      <Text style={styles.buttonText}>
        {isAuthenticated ? `Epoch ${epochNumber ?? '-'}` : 'Login'}
      </Text>
      {isAuthenticated && (
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(1 - epochProgress) * 100}%` }]} />
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#3154A5',
    borderRadius: 6,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  progressBar: {
    marginTop: 4,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
  },
  progressFill: {
    height: 3,
    backgroundColor: '#fff',
  },
});

export default EpochIndicator;
