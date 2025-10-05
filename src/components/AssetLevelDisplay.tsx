import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AssetLevelService from '../services/AssetLevelService';

interface AssetLevelDisplayProps {
  policyId: string;
  tokenName: string;
  currentLevel: number;
  totalAdaDispensed: number;
  totalPlayers: number;
  onLevelPress?: (level: number) => void;
}

const AssetLevelDisplay: React.FC<AssetLevelDisplayProps> = ({
  policyId,
  tokenName,
  currentLevel,
  totalAdaDispensed,
  totalPlayers,
  onLevelPress
}) => {
  const assetLevelService = AssetLevelService;
  
  // Get current level info
  const currentLevelInfo = assetLevelService.getLevel(currentLevel);
  const progressInfo = assetLevelService.getProgressToNextLevel(currentLevel, totalAdaDispensed);
  
  // Get all visible levels for display
  const visibleLevels = assetLevelService.getVisibleLevels();
  
  const getLevelColor = (level: number) => {
    if (level <= currentLevel) return '#10B981'; // Green for achieved
    if (level === currentLevel + 1) return '#F59E0B'; // Orange for next
    return '#6B7280'; // Gray for future
  };
  
  const getLevelIcon = (level: number) => {
    if (level <= currentLevel) return 'checkmark-circle';
    if (level === currentLevel + 1) return 'arrow-forward-circle';
    return 'ellipse-outline';
  };

  return (
    <View style={styles.container}>
      {/* Current Level Badge */}
      <View style={styles.currentLevelBadge}>
        <Text style={styles.levelText}>
          {assetLevelService.getLevelDisplayName(currentLevel)}
        </Text>
        <Text style={styles.levelDescription}>
          {currentLevelInfo?.description}
        </Text>
      </View>

      {/* Progress to Next Level */}
      {progressInfo.nextLevel && (
        <View style={styles.progressContainer}>
          <Text style={styles.progressLabel}>
            Progress to {progressInfo.nextLevel.name}:
          </Text>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${progressInfo.percentage}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            {progressInfo.current.toLocaleString()} / {progressInfo.target.toLocaleString()} ADA
          </Text>
        </View>
      )}

      {/* Level Requirements */}
      <View style={styles.requirementsContainer}>
        <Text style={styles.requirementsTitle}>Level Requirements:</Text>
        {visibleLevels.map((level) => (
          <TouchableOpacity
            key={level.level}
            style={[
              styles.levelItem,
              { borderColor: getLevelColor(level.level) }
            ]}
            onPress={() => onLevelPress?.(level.level)}
            disabled={level.level > currentLevel + 1}
          >
            <View style={styles.levelItemHeader}>
              <Ionicons 
                name={getLevelIcon(level.level)} 
                size={20} 
                color={getLevelColor(level.level)} 
              />
              <Text style={[
                styles.levelItemName,
                { color: getLevelColor(level.level) }
              ]}>
                {level.name}
              </Text>
              {level.level <= currentLevel && (
                <Text style={styles.achievedText}>✓</Text>
              )}
            </View>
            <Text style={styles.levelItemDescription}>
              {level.description}
            </Text>
            {level.level === currentLevel + 1 && (
              <Text style={styles.nextLevelText}>
                Next Level - {level.minAdaRequired.toLocaleString()} ADA minimum daily
              </Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Special PLAYFUL Level Achievement */}
      {currentLevel >= 7 && (
        <View style={styles.playfulPlusContainer}>
          <Text style={styles.playfulPlusTitle}>🎉 PLAYFUL Level Achieved!</Text>
          <Text style={styles.playfulPlusDescription}>
            This token has reached the highest level and is now fully decentralized!
          </Text>
        </View>
      )}

      {/* Token Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalAdaDispensed.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total ADA Dispensed</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalPlayers}</Text>
          <Text style={styles.statLabel}>Total Players</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {currentLevelInfo?.minAdaRequired.toLocaleString() || 0}
          </Text>
          <Text style={styles.statLabel}>Min Daily ADA</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  currentLevelBadge: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  levelDescription: {
    color: '#FFFFFF',
    fontSize: 12,
    opacity: 0.9,
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  requirementsContainer: {
    marginBottom: 16,
  },
  requirementsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  levelItem: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  levelItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  levelItemName: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  achievedText: {
    color: '#10B981',
    fontSize: 16,
    fontWeight: 'bold',
  },
  levelItemDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 28,
  },
  nextLevelText: {
    fontSize: 11,
    color: '#F59E0B',
    marginLeft: 28,
    marginTop: 4,
    fontWeight: '500',
  },
  playfulPlusContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  playfulPlusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#7C3AED',
    marginBottom: 4,
  },
  playfulPlusDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#374151',
  },
  statLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 2,
  },
});

export default AssetLevelDisplay;
