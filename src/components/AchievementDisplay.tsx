import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import QuestSystemService from '../services/QuestSystemService';
import { Achievement } from '../types/pySystem';

interface AchievementDisplayProps {
  showHidden?: boolean;
  onAchievementUnlock?: (achievement: Achievement, reward: number) => void;
}

const AchievementDisplay: React.FC<AchievementDisplayProps> = ({
  showHidden = false,
  onAchievementUnlock,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRarity, setSelectedRarity] = useState<string | null>(null);

  useEffect(() => {
    if (user?.userId) {
      loadAchievements();
    }
  }, [user?.userId]);

  const loadAchievements = async () => {
    try {
      setIsLoading(true);
      const questService = QuestSystemService.getInstance();
      const achievementData = await questService.getAchievements(user!.userId);
      
      // Filter achievements based on showHidden prop
      const filteredAchievements = showHidden 
        ? achievementData 
        : achievementData.filter(achievement => !achievement.isHidden);
      
      setAchievements(filteredAchievements);
    } catch (error) {
      console.error('Error loading achievements:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRarityColor = (rarity: Achievement['rarity']): string => {
    const rarities = QuestSystemService.getInstance().getAchievementRarities();
    const rarityData = rarities.find(r => r.id === rarity);
    return rarityData?.color || theme.colors.text;
  };

  const getRarityName = (rarity: Achievement['rarity']): string => {
    const rarities = QuestSystemService.getInstance().getAchievementRarities();
    const rarityData = rarities.find(r => r.id === rarity);
    return rarityData?.name || rarity;
  };

  const getProgressPercentage = (achievement: Achievement): number => {
    if (achievement.requirements.length === 0) return 0;
    const totalRequired = achievement.requirements.reduce((sum, req) => sum + req.value, 0);
    const totalCurrent = achievement.requirements.reduce((sum, req) => sum + req.current, 0);
    return Math.min((totalCurrent / totalRequired) * 100, 100);
  };

  const getFilteredAchievements = (): Achievement[] => {
    if (!selectedRarity) return achievements;
    return achievements.filter(achievement => achievement.rarity === selectedRarity);
  };

  const getAchievementStats = () => {
    const unlocked = achievements.filter(a => a.isUnlocked).length;
    const total = achievements.length;
    const hidden = achievements.filter(a => a.isHidden).length;
    
    return { unlocked, total, hidden };
  };

  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.card,
      borderRadius: 12,
      padding: 16,
      marginVertical: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    title: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
    },
    statsContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    statItem: {
      alignItems: 'center',
    },
    statValue: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    statLabel: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    filterContainer: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 16,
    },
    filterButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    activeFilter: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    filterText: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.text,
    },
    activeFilterText: {
      color: '#FFFFFF',
    },
    achievementList: {
      gap: 12,
    },
    achievementCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    unlockedAchievement: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary + '10',
    },
    hiddenAchievement: {
      borderColor: theme.colors.secondary,
      backgroundColor: theme.colors.secondary + '10',
    },
    achievementHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    achievementTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      flex: 1,
    },
    achievementReward: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.primary,
    },
    achievementDescription: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginBottom: 8,
    },
    achievementMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    rarityBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
    },
    rarityText: {
      fontSize: 12,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    unlockedDate: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    progressContainer: {
      marginBottom: 8,
    },
    progressBar: {
      height: 6,
      backgroundColor: theme.colors.border,
      borderRadius: 3,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 3,
    },
    progressText: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 4,
    },
    requirementsList: {
      gap: 4,
    },
    requirementItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    requirementText: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    requirementProgress: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.text,
    },
    completedIcon: {
      marginLeft: 8,
    },
    hiddenIcon: {
      marginLeft: 8,
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 20,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
    emptyState: {
      alignItems: 'center',
      padding: 20,
    },
    emptyText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
  });

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading achievements...</Text>
        </View>
      </View>
    );
  }

  const filteredAchievements = getFilteredAchievements();
  const stats = getAchievementStats();

  if (filteredAchievements.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="trophy-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.emptyText}>
            {selectedRarity ? `No ${selectedRarity} achievements` : 'No achievements available'}
          </Text>
        </View>
      </View>
    );
  }

  const rarities = QuestSystemService.getInstance().getAchievementRarities();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Achievements</Text>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.unlocked}</Text>
            <Text style={styles.statLabel}>Unlocked</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          {showHidden && (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.hidden}</Text>
              <Text style={styles.statLabel}>Hidden</Text>
            </View>
          )}
        </View>
      </View>

      {/* Rarity Filter */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, !selectedRarity && styles.activeFilter]}
          onPress={() => setSelectedRarity(null)}
        >
          <Text style={[styles.filterText, !selectedRarity && styles.activeFilterText]}>
            All
          </Text>
        </TouchableOpacity>
        {rarities.map((rarity) => (
          <TouchableOpacity
            key={rarity.id}
            style={[
              styles.filterButton,
              selectedRarity === rarity.id && styles.activeFilter,
            ]}
            onPress={() => setSelectedRarity(selectedRarity === rarity.id ? null : rarity.id)}
          >
            <Text style={[
              styles.filterText,
              selectedRarity === rarity.id && styles.activeFilterText,
            ]}>
              {rarity.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.achievementList} showsVerticalScrollIndicator={false}>
        {filteredAchievements.map((achievement) => {
          const progressPercentage = getProgressPercentage(achievement);
          const rarityColor = getRarityColor(achievement.rarity);
          const rarityName = getRarityName(achievement.rarity);

          return (
            <View
              key={achievement.id}
              style={[
                styles.achievementCard,
                achievement.isUnlocked && styles.unlockedAchievement,
                achievement.isHidden && styles.hiddenAchievement,
              ]}
            >
              <View style={styles.achievementHeader}>
                <Text style={styles.achievementTitle}>{achievement.title}</Text>
                <Text style={styles.achievementReward}>{achievement.pyReward} Py</Text>
              </View>

              <Text style={styles.achievementDescription}>{achievement.description}</Text>

              <View style={styles.achievementMeta}>
                <View style={[styles.rarityBadge, { backgroundColor: rarityColor }]}>
                  <Text style={styles.rarityText}>{rarityName}</Text>
                </View>
                {achievement.isUnlocked && achievement.unlockedAt && (
                  <Text style={styles.unlockedDate}>
                    Unlocked {achievement.unlockedAt.toLocaleDateString()}
                  </Text>
                )}
              </View>

              {!achievement.isUnlocked && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${progressPercentage}%`,
                          backgroundColor: rarityColor,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {progressPercentage.toFixed(0)}% Complete
                  </Text>
                </View>
              )}

              <View style={styles.requirementsList}>
                {achievement.requirements.map((requirement, index) => (
                  <View key={index} style={styles.requirementItem}>
                    <Text style={styles.requirementText}>
                      {requirement.type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={styles.requirementProgress}>
                        {requirement.current}/{requirement.value}
                      </Text>
                      {requirement.current >= requirement.value && (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={theme.colors.primary}
                          style={styles.completedIcon}
                        />
                      )}
                    </View>
                  </View>
                ))}
              </View>

              {achievement.isHidden && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                  <Ionicons
                    name="eye-off"
                    size={16}
                    color={theme.colors.secondary}
                    style={styles.hiddenIcon}
                  />
                  <Text style={[styles.requirementText, { color: theme.colors.secondary }]}>
                    Hidden Achievement
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default AchievementDisplay;
