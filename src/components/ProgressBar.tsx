import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface ProgressBarProps {
  current: number;
  max: number;
  showPercentage?: boolean;
  label?: string;
  progressColor?: string;
}

const getProgressColor = (percentage: number) => {
  if (percentage >= 71) return '#8B5CF6'; // Purple for Strong
  if (percentage >= 57) return '#10B981'; // Green for Good
  return '#F59E0B'; // Yellow for Weak
};

const getProgressStatus = (percentage: number) => {
  if (percentage >= 71) return 'Strong';
  if (percentage >= 57) return 'Good';
  return 'Weak';
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  max,
  showPercentage = true,
  label,
  progressColor
}) => {
  const percentage = (current / max) * 100;
  const color = progressColor || getProgressColor(percentage);
  const status = getProgressStatus(percentage);

  return (
    <View style={styles.progressContainer}>
      <View style={styles.progressBarContainer}>
        <View 
          style={[
            styles.progressBar, 
            { 
              width: `${percentage}%`,
              backgroundColor: color 
            }
          ]} 
        />
      </View>
      <View style={styles.progressLabels}>
        <View style={styles.progressLeftLabels}>
          <Text style={styles.progressCount}>{current}/{max}</Text>
          <Text style={[styles.progressStatus, { color }]}>{status}</Text>
        </View>
        {label && (
          <Text style={[styles.progressLabel, { color }]}>
            {showPercentage ? `${percentage.toFixed(2)}% ${label}` : label}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  progressContainer: {
    marginVertical: 16,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  progressLeftLabels: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B5563',
    marginRight: 8,
  },
  progressStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default ProgressBar; 