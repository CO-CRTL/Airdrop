import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import ProgressBar from '../ProgressBar';

interface Booster {
  name: string;
  description: string;
  isActive: boolean;
  timeRemaining?: number;
  boostAmount: number;
  icon: string;
  color: string;
  onActivate?: () => void;
  onViewDetails?: () => void;
}

interface BoostersCardProps {
  boosters: Booster[];
  onActivateBooster: (boosterName: string) => void;
  onViewBoosterDetails: (boosterName: string) => void;
}

const BoostersCard: React.FC<BoostersCardProps> = ({
  boosters,
  onActivateBooster,
  onViewBoosterDetails,
}) => {
  const formatTimeRemaining = (seconds: number) => {
    if (!seconds || seconds <= 0) return '';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const getBoosterStatus = (booster: Booster) => {
    if (booster.isActive && booster.timeRemaining) {
      return `Active • ${formatTimeRemaining(booster.timeRemaining)} remaining`;
    }
    return 'Available';
  };

  const getBoosterStatusColor = (booster: Booster) => {
    if (booster.isActive) return '#10B981';
    return '#6B7280';
  };

  return (
    <Card title="Mining Boosters">
      <View style={styles.container}>
        {boosters.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="rocket-outline" size={48} color="#6B7280" />
            <Text style={styles.emptyTitle}>No Boosters Available</Text>
            <Text style={styles.emptyDescription}>
              Complete activities to unlock mining boosters
            </Text>
          </View>
        ) : (
          boosters.map((booster) => (
            <View key={booster.name} style={styles.boosterItem}>
              <View style={styles.boosterInfo}>
                <View style={[styles.boosterIcon, { backgroundColor: booster.color + '20' }]}>
                  <Ionicons name={booster.icon as any} size={24} color={booster.color} />
                </View>
                
                <View style={styles.boosterDetails}>
                  <Text style={styles.boosterName}>{booster.name}</Text>
                  <Text style={styles.boosterDescription}>{booster.description}</Text>
                  <Text style={[
                    styles.boosterStatus,
                    { color: getBoosterStatusColor(booster) }
                  ]}>
                    {getBoosterStatus(booster)}
                  </Text>
                </View>
              </View>

              <View style={styles.boosterActions}>
                <View style={styles.boosterRate}>
                  <Text style={styles.boosterRateText}>
                    +{booster.boostAmount} CO/h
                  </Text>
                </View>

                {booster.isActive ? (
                  <TouchableOpacity
                    style={styles.viewDetailsButton}
                    onPress={() => onViewBoosterDetails(booster.name)}
                  >
                    <Ionicons name="eye-outline" size={16} color="#3154A5" />
                    <Text style={styles.viewDetailsText}>Details</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.activateButton}
                    onPress={() => onActivateBooster(booster.name)}
                  >
                    <Ionicons name="play" size={16} color="#FFFFFF" />
                    <Text style={styles.activateText}>Activate</Text>
                  </TouchableOpacity>
                )}
              </View>

              {booster.isActive && booster.timeRemaining && (
                <View style={styles.progressContainer}>
                  <ProgressBar
                    current={Math.max(0, Math.min(3600, 3600 - booster.timeRemaining))}
                    max={3600}
                    showPercentage={false}
                    progressColor={booster.color}
                  />
                </View>
              )}
            </View>
          ))
        )}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    // Container styles
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  boosterItem: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  boosterInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  boosterIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  boosterDetails: {
    flex: 1,
  },
  boosterName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  boosterDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 4,
  },
  boosterStatus: {
    fontSize: 12,
    fontWeight: '500',
  },
  boosterActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  boosterRate: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  boosterRateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
  activateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  activateText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  viewDetailsText: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  progressContainer: {
    marginTop: 12,
  },
});

export default BoostersCard;
