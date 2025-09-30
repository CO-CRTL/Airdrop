import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import ProgressBar from '../ProgressBar';
import BlockfrostService from '../../services/BlockfrostService';

const MiningWindowTimer: React.FC = () => {
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [timeUntilEnd, setTimeUntilEnd] = useState<string>('');
  const [progress, setProgress] = useState<number>(0); // 1 -> start of epoch, 0 -> end
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let interval: any;
    const loadEpoch = async () => {
      try {
        setLoading(true);
        const bf = (BlockfrostService as any).getInstance ? (BlockfrostService as any).getInstance() : new (BlockfrostService as any)();
        const latest = await bf.getLatestEpoch();
        if (latest) {
          setEpochNumber(latest.epoch);
          const startMs = latest.start_time * 1000;
          const endMs = latest.end_time * 1000;
          const total = endMs - startMs;
          const update = () => {
            const now = Date.now();
            const remaining = Math.max(0, endMs - now);
            const hours = Math.floor(remaining / (1000 * 60 * 60));
            const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
            setTimeUntilEnd(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
            setProgress(total > 0 ? remaining / total : 0);
            if (remaining === 0) {
              // epoch ended - reload next epoch
              loadEpoch();
            }
          };
          update();
          clearInterval(interval);
          interval = setInterval(update, 1000);
        }
      } finally {
        setLoading(false);
      }
    };
    loadEpoch();
    return () => clearInterval(interval);
  }, []);

  return null;
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  epochBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  epochText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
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
  progressWrapper: {
    width: '100%',
    paddingHorizontal: 8,
  },
});

export default MiningWindowTimer;
