import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EducationService, { Quest, Achievement, CourseProgress, EducationRank } from '../services/EducationService';

interface EducationProfileSectionProps {
  userId: string;
}

const EducationProfileSection: React.FC<EducationProfileSectionProps> = ({ userId }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'quests' | 'achievements' | 'courses'>('overview');
  const [quests, setQuests] = useState<Quest[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [courseProgress, setCourseProgress] = useState<CourseProgress[]>([]);
  const [educationRank, setEducationRank] = useState<EducationRank | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadEducationData();
  }, [userId]);

  const loadEducationData = async () => {
    try {
      setIsLoading(true);
      const educationService = EducationService.getInstance();

      // Load all education data
      const [questsData, achievementsData, rankData] = await Promise.all([
        educationService.getDailyQuests(userId),
        educationService.getAchievements(userId),
        educationService.getEducationRank(userId),
      ]);

      setQuests(questsData);
      setAchievements(achievementsData);
      setEducationRank(rankData);

      // Load course progress (simplified for demo)
      setCourseProgress([]);
    } catch (error) {
      console.error('Error loading education data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderOverview = () => (
    <View style={styles.tabContent}>
      {/* Education Rank */}
      {educationRank && (
        <View style={styles.rankSection}>
          <Text style={styles.sectionTitle}>Education Rank</Text>
          <View style={styles.rankCard}>
            <View style={styles.rankInfo}>
              <Text style={styles.rankNumber}>#{educationRank.currentRank}</Text>
              <Text style={styles.rankLabel}>Current Rank</Text>
            </View>
            <View style={styles.rankProgress}>
              <Text style={styles.edPoints}>{educationRank.totalEdPoints} ED Points</Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${(educationRank.rankProgress / 100) * 100}%` }
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>
                {educationRank.nextRankPoints} points to next rank
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Quick Stats */}
      <View style={styles.statsSection}>
        <Text style={styles.sectionTitle}>Quick Stats</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="trophy" size={24} color="#F59E0B" />
            <Text style={styles.statNumber}>{achievements.filter(a => a.isUnlocked).length}</Text>
            <Text style={styles.statLabel}>Achievements</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={styles.statNumber}>{quests.filter(q => q.isCompleted).length}</Text>
            <Text style={styles.statLabel}>Quests Done</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="book" size={24} color="#3154A5" />
            <Text style={styles.statNumber}>{courseProgress.length}</Text>
            <Text style={styles.statLabel}>Courses</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="star" size={24} color="#8B5CF6" />
            <Text style={styles.statNumber}>
              {courseProgress.reduce((sum, course) => sum + course.edPointsEarned, 0)}
            </Text>
            <Text style={styles.statLabel}>ED Points</Text>
          </View>
        </View>
      </View>

      {/* Recent Activity */}
      <View style={styles.activitySection}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <View style={styles.activityList}>
          {quests.filter(q => q.isCompleted).slice(0, 3).map((quest) => (
            <View key={quest.id} style={styles.activityItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>{quest.title}</Text>
                <Text style={styles.activityDescription}>
                  Completed • +{quest.reward} PY
                </Text>
              </View>
            </View>
          ))}
          {achievements.filter(a => a.isUnlocked).slice(0, 2).map((achievement) => (
            <View key={achievement.id} style={styles.activityItem}>
              <Text style={styles.achievementIcon}>{achievement.icon}</Text>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>{achievement.title}</Text>
                <Text style={styles.activityDescription}>
                  Achievement Unlocked • {achievement.rarity}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  const renderQuests = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Daily Quests</Text>
      {quests.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="trophy-outline" size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No quests available</Text>
          <Text style={styles.emptyStateSubtext}>
            Complete educational content to unlock quests
          </Text>
        </View>
      ) : (
        <FlatList
          data={quests}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.questCard}>
              <View style={styles.questHeader}>
                <View style={styles.questInfo}>
                  <Text style={styles.questTitle}>{item.title}</Text>
                  <Text style={styles.questDescription}>{item.description}</Text>
                </View>
                <View style={styles.questReward}>
                  <Text style={styles.rewardAmount}>+{item.reward} PY</Text>
                </View>
              </View>
              <View style={styles.questFooter}>
                <View style={[
                  styles.difficultyBadge,
                  { backgroundColor: getDifficultyColor(item.difficulty) }
                ]}>
                  <Text style={styles.difficultyText}>
                    {item.difficulty.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.questStatus}>
                  {item.isCompleted ? (
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  ) : (
                    <Ionicons name="time" size={20} color="#6B7280" />
                  )}
                  <Text style={styles.statusText}>
                    {item.isCompleted ? 'Completed' : 'Pending'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );

  const renderAchievements = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Achievements</Text>
      {achievements.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="trophy-outline" size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No achievements yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Complete quests and courses to unlock achievements
          </Text>
        </View>
      ) : (
        <FlatList
          data={achievements}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[
              styles.achievementCard,
              !item.isUnlocked && styles.achievementCardLocked
            ]}>
              <View style={styles.achievementHeader}>
                <Text style={[
                  styles.achievementIcon,
                  !item.isUnlocked && styles.achievementIconLocked
                ]}>
                  {item.isUnlocked ? item.icon : '🔒'}
                </Text>
                <View style={styles.achievementInfo}>
                  <Text style={[
                    styles.achievementTitle,
                    !item.isUnlocked && styles.achievementTitleLocked
                  ]}>
                    {item.title}
                  </Text>
                  <Text style={[
                    styles.achievementDescription,
                    !item.isUnlocked && styles.achievementDescriptionLocked
                  ]}>
                    {item.description}
                  </Text>
                </View>
              </View>
              <View style={styles.achievementFooter}>
                <View style={[
                  styles.rarityBadge,
                  { backgroundColor: getRarityColor(item.rarity) }
                ]}>
                  <Text style={styles.rarityText}>{item.rarity.toUpperCase()}</Text>
                </View>
                {item.isUnlocked && item.unlockedAt && (
                  <Text style={styles.unlockedDate}>
                    Unlocked {item.unlockedAt.toLocaleDateString()}
                  </Text>
                )}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );

  const renderCourses = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Course Progress</Text>
      {courseProgress.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="book-outline" size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No courses started</Text>
          <Text style={styles.emptyStateSubtext}>
            Browse available courses to start learning
          </Text>
        </View>
      ) : (
        <FlatList
          data={courseProgress}
          keyExtractor={(item) => item.courseId}
          renderItem={({ item }) => (
            <View style={styles.courseCard}>
              <View style={styles.courseHeader}>
                <Text style={styles.courseTitle}>Course {item.courseId}</Text>
                {item.grade && (
                  <View style={[
                    styles.gradeBadge,
                    { backgroundColor: getGradeColor(item.grade) }
                  ]}>
                    <Text style={styles.gradeText}>{item.grade}</Text>
                  </View>
                )}
              </View>
              <View style={styles.courseProgress}>
                <Text style={styles.progressText}>
                  {item.completedLessons.length} / {item.currentLesson} lessons completed
                </Text>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { width: `${(item.completedLessons.length / item.currentLesson) * 100}%` }
                    ]} 
                  />
                </View>
              </View>
              <View style={styles.courseFooter}>
                <Text style={styles.edPointsEarned}>
                  {item.edPointsEarned} ED Points
                </Text>
                {item.completedAt && (
                  <Text style={styles.completedDate}>
                    Completed {item.completedAt.toLocaleDateString()}
                  </Text>
                )}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#10B981';
      case 'medium': return '#F59E0B';
      case 'hard': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return '#6B7280';
      case 'rare': return '#3154A5';
      case 'epic': return '#8B5CF6';
      case 'legendary': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A*': return '#10B981';
      case 'A': return '#3154A5';
      case 'B': return '#8B5CF6';
      case 'C': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading education data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
          onPress={() => setActiveTab('overview')}
        >
          <Ionicons 
            name="grid" 
            size={20} 
            color={activeTab === 'overview' ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>
            Overview
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'quests' && styles.activeTab]}
          onPress={() => setActiveTab('quests')}
        >
          <Ionicons 
            name="trophy" 
            size={20} 
            color={activeTab === 'quests' ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'quests' && styles.activeTabText]}>
            Quests
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'achievements' && styles.activeTab]}
          onPress={() => setActiveTab('achievements')}
        >
          <Ionicons 
            name="medal" 
            size={20} 
            color={activeTab === 'achievements' ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'achievements' && styles.activeTabText]}>
            Achievements
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'courses' && styles.activeTab]}
          onPress={() => setActiveTab('courses')}
        >
          <Ionicons 
            name="book" 
            size={20} 
            color={activeTab === 'courses' ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'courses' && styles.activeTabText]}>
            Courses
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content}>
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'quests' && renderQuests()}
        {activeTab === 'achievements' && renderAchievements()}
        {activeTab === 'courses' && renderCourses()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    gap: 8,
  },
  activeTab: {
    backgroundColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  rankSection: {
    marginBottom: 24,
  },
  rankCard: {
    backgroundColor: '#F0F9FF',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3154A5',
  },
  rankInfo: {
    alignItems: 'center',
    marginBottom: 16,
  },
  rankNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: '#3154A5',
  },
  rankLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  rankProgress: {
    alignItems: 'center',
  },
  edPoints: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
  },
  statsSection: {
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  activitySection: {
    marginBottom: 24,
  },
  activityList: {
    gap: 12,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activityContent: {
    marginLeft: 12,
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  activityDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  achievementIcon: {
    fontSize: 24,
  },
  achievementIconLocked: {
    opacity: 0.5,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 4,
  },
  questCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  questHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  questInfo: {
    flex: 1,
  },
  questTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  questDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  questReward: {
    alignItems: 'flex-end',
  },
  rewardAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  questFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  questStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    color: '#6B7280',
  },
  achievementCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  achievementCardLocked: {
    opacity: 0.6,
  },
  achievementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  achievementInfo: {
    marginLeft: 12,
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  achievementTitleLocked: {
    color: '#6B7280',
  },
  achievementDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  achievementDescriptionLocked: {
    color: '#9CA3AF',
  },
  achievementFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    color: '#6B7280',
  },
  courseCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  gradeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  gradeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  courseProgress: {
    marginBottom: 12,
  },
  courseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  edPointsEarned: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  completedDate: {
    fontSize: 12,
    color: '#6B7280',
  },
});

export default EducationProfileSection;
