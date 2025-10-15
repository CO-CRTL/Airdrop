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
import { Quest } from '../types/pySystem';

interface QuestDisplayProps {
  showCompleted?: boolean;
  onQuestComplete?: (quest: Quest, reward: number) => void;
}

const QuestDisplay: React.FC<QuestDisplayProps> = ({
  showCompleted = true,
  onQuestComplete,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [quests, setQuests] = useState<Quest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [questProgress, setQuestProgress] = useState({
    completedToday: 0,
    totalQuests: 0,
    successRate: 0,
  });

  useEffect(() => {
    if (user?.userId) {
      loadQuests();
    }
  }, [user?.userId]);

  const loadQuests = async () => {
    try {
      setIsLoading(true);
      const questService = QuestSystemService.getInstance();
      const progress = await questService.getQuestProgress(user!.userId);
      
      setQuests(progress.dailyQuests);
      setQuestProgress({
        completedToday: progress.completedToday,
        totalQuests: progress.totalQuests,
        successRate: progress.successRate,
      });
    } catch (error) {
      console.error('Error loading quests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getDifficultyColor = (difficulty: Quest['difficulty']): string => {
    const difficulties = QuestSystemService.getInstance().getQuestDifficulties();
    const diff = difficulties.find(d => d.id === difficulty);
    return diff?.color || theme.colors.text;
  };

  const getDifficultyName = (difficulty: Quest['difficulty']): string => {
    const difficulties = QuestSystemService.getInstance().getQuestDifficulties();
    const diff = difficulties.find(d => d.id === difficulty);
    return diff?.name || difficulty;
  };

  const getProgressPercentage = (quest: Quest): number => {
    if (quest.requirements.length === 0) return 0;
    const totalRequired = quest.requirements.reduce((sum, req) => sum + req.value, 0);
    const totalCurrent = quest.requirements.reduce((sum, req) => sum + req.current, 0);
    return Math.min((totalCurrent / totalRequired) * 100, 100);
  };

  const getTimeRemaining = (expiresAt: Date): string => {
    const now = new Date();
    const timeLeft = expiresAt.getTime() - now.getTime();
    
    if (timeLeft <= 0) return 'Expired';
    
    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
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
    progressStats: {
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
    questList: {
      gap: 12,
    },
    questCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    completedQuest: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary + '10',
    },
    questHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    questTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      flex: 1,
    },
    questReward: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.primary,
    },
    questDescription: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginBottom: 8,
    },
    questMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    difficultyBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
    },
    difficultyText: {
      fontSize: 12,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    timeRemaining: {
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
          <Text style={styles.loadingText}>Loading quests...</Text>
        </View>
      </View>
    );
  }

  const filteredQuests = showCompleted 
    ? quests 
    : quests.filter(quest => !quest.isCompleted);

  if (filteredQuests.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="trophy-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.emptyText}>
            {showCompleted ? 'No quests available' : 'No active quests'}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Daily Quests</Text>
        <View style={styles.progressStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{questProgress.completedToday}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{questProgress.totalQuests}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{questProgress.successRate.toFixed(0)}%</Text>
            <Text style={styles.statLabel}>Success</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.questList} showsVerticalScrollIndicator={false}>
        {filteredQuests.map((quest) => {
          const progressPercentage = getProgressPercentage(quest);
          const difficultyColor = getDifficultyColor(quest.difficulty);
          const difficultyName = getDifficultyName(quest.difficulty);
          const timeRemaining = getTimeRemaining(quest.expiresAt);

          return (
            <View
              key={quest.id}
              style={[
                styles.questCard,
                quest.isCompleted && styles.completedQuest,
              ]}
            >
              <View style={styles.questHeader}>
                <Text style={styles.questTitle}>{quest.title}</Text>
                <Text style={styles.questReward}>{quest.reward} Py</Text>
              </View>

              <Text style={styles.questDescription}>{quest.description}</Text>

              <View style={styles.questMeta}>
                <View style={[styles.difficultyBadge, { backgroundColor: difficultyColor }]}>
                  <Text style={styles.difficultyText}>{difficultyName}</Text>
                </View>
                <Text style={styles.timeRemaining}>
                  {quest.isCompleted ? 'Completed' : `Expires in ${timeRemaining}`}
                </Text>
              </View>

              {!quest.isCompleted && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${progressPercentage}%`,
                          backgroundColor: difficultyColor,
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
                {quest.requirements.map((requirement, index) => (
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
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default QuestDisplay;
