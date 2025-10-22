/**
 * Fair Airdrop Progress Chart
 * Circular progress chart showing PY distribution and queue status
 * 
 * Features:
 * - Circular progress visualization
 * - Real-time updates
 * - Queue position display
 * - PY distribution tracking
 * - Windows score integration
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';
import ActiveSignService from '../services/ActiveSignService';
import FairAirdropQueueService from '../services/FairAirdropQueueService';

const { width } = Dimensions.get('window');
const CHART_SIZE = Math.min(width * 0.8, 300);
const STROKE_WIDTH = 20;
const RADIUS = (CHART_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface FairAirdropProgressChartProps {
  userId: string;
  onProgressUpdate?: (progress: number) => void;
}

const FairAirdropProgressChart: React.FC<FairAirdropProgressChartProps> = ({
  userId,
  onProgressUpdate
}) => {
  const [progress, setProgress] = useState(0);
  const [queuePosition, setQueuePosition] = useState(-1);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [isOnline, setIsOnline] = useState(false);
  const [pyEarned, setPyEarned] = useState(0);
  const [windowsScore, setWindowsScore] = useState(0);
  const [animatedProgress] = useState(new Animated.Value(0));

  useEffect(() => {
    loadProgressData();
    const interval = setInterval(loadProgressData, 5000); // Update every 5 seconds
    return () => clearInterval(interval);
  }, [userId]);

  const loadProgressData = async () => {
    try {
      const activeService = ActiveSignService.getInstance();
      const queueService = FairAirdropQueueService.getInstance();

      // Get Active sign stats
      const stats = await activeService.getActiveStats(userId);
      setPyEarned(stats.totalPyDistributed);
      setWindowsScore(stats.windowsScore);
      setIsOnline(stats.isOnline);

      // Get queue position
      const position = await queueService.getPlayerPosition(userId);
      setQueuePosition(position.position);
      setTotalPlayers(position.totalPlayers);

      // Calculate progress (inverse of queue position)
      const progressValue = totalPlayers > 0 ? Math.max(0, (totalPlayers - position.position) / totalPlayers) : 0;
      setProgress(progressValue);

      // Animate progress
      Animated.timing(animatedProgress, {
        toValue: progressValue,
        duration: 1000,
        useNativeDriver: false,
      }).start();

      // Notify parent component
      onProgressUpdate?.(progressValue);
    } catch (error) {
      console.error('Error loading progress data:', error);
    }
  };

  const strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
  const strokeDashoffset = CIRCUMFERENCE - (progress * CIRCUMFERENCE);

  return (
    <View style={styles.container}>
      <Svg width={CHART_SIZE} height={CHART_SIZE} style={styles.chart}>
        <G>
          {/* Background circle */}
          <Circle
            cx={CHART_SIZE / 2}
            cy={CHART_SIZE / 2}
            r={RADIUS}
            stroke="#E5E7EB"
            strokeWidth={STROKE_WIDTH}
            fill="none"
          />
          
          {/* Progress circle */}
          <Circle
            cx={CHART_SIZE / 2}
            cy={CHART_SIZE / 2}
            r={RADIUS}
            stroke="#10B981"
            strokeWidth={STROKE_WIDTH}
            fill="none"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${CHART_SIZE / 2} ${CHART_SIZE / 2})`}
          />
          
          {/* Center content */}
          <SvgText
            x={CHART_SIZE / 2}
            y={CHART_SIZE / 2 - 20}
            fontSize="24"
            fontWeight="bold"
            textAnchor="middle"
            fill="#1F2937"
          >
            {Math.round(progress * 100)}%
          </SvgText>
          
          <SvgText
            x={CHART_SIZE / 2}
            y={CHART_SIZE / 2 + 10}
            fontSize="14"
            textAnchor="middle"
            fill="#6B7280"
          >
            PY Progress
          </SvgText>
        </G>
      </Svg>

      {/* Status information */}
      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Queue Position:</Text>
          <Text style={[styles.statusValue, queuePosition === -1 && styles.inactiveText]}>
            {queuePosition === -1 ? 'Not in queue' : `${queuePosition + 1} of ${totalPlayers}`}
          </Text>
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Status:</Text>
          <Text style={[styles.statusValue, isOnline ? styles.onlineText : styles.offlineText]}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>PY Earned:</Text>
          <Text style={styles.statusValue}>{pyEarned.toFixed(2)} PY</Text>
        </View>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Windows Score:</Text>
          <Text style={styles.statusValue}>{windowsScore.toLocaleString()}</Text>
        </View>
      </View>

      {/* Progress description */}
      <View style={styles.descriptionContainer}>
        <Text style={styles.descriptionText}>
          {progress === 0 
            ? 'Sign Active to join the airdrop queue and start earning PY!'
            : progress < 0.5
            ? 'You\'re in the queue! Keep your Active status to maintain your position.'
            : progress < 0.9
            ? 'Great progress! You\'re getting closer to receiving airdrops.'
            : 'Almost there! You\'re near the front of the queue.'
          }
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
  },
  chart: {
    marginBottom: 20,
  },
  statusContainer: {
    width: '100%',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  onlineText: {
    color: '#10B981',
  },
  offlineText: {
    color: '#EF4444',
  },
  inactiveText: {
    color: '#6B7280',
  },
  descriptionContainer: {
    width: '100%',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 12,
  },
  descriptionText: {
    fontSize: 14,
    color: '#1E40AF',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default FairAirdropProgressChart;
