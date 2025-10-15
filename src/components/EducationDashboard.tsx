import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import EducationSystemService from '../services/EducationSystemService';
import { Course, CourseProgress, EducationRank } from '../types/educationSystem';

interface EducationDashboardProps {
  onCoursePress?: (course: Course) => void;
  onAITutorPress?: () => void;
  onCreateCoursePress?: () => void;
}

const EducationDashboard: React.FC<EducationDashboardProps> = ({
  onCoursePress,
  onAITutorPress,
  onCreateCoursePress,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<CourseProgress[]>([]);
  const [educationRank, setEducationRank] = useState<EducationRank | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'enrolled' | 'completed'>('all');

  useEffect(() => {
    if (user?.userId) {
      loadEducationData();
    }
  }, [user?.userId]);

  const loadEducationData = async () => {
    try {
      setIsLoading(true);
      const educationService = EducationSystemService.getInstance();
      
      const [coursesData, progressData, rankData] = await Promise.all([
        educationService.getCourses(),
        educationService.getCourseProgresses(user!.userId),
        educationService.getEducationRank(user!.userId),
      ]);
      
      setCourses(coursesData.filter(course => course.isActive && course.isApproved));
      setEnrolledCourses(progressData);
      setEducationRank(rankData);
    } catch (error) {
      console.error('Error loading education data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnrollCourse = async (course: Course) => {
    try {
      const educationService = EducationSystemService.getInstance();
      const result = await educationService.enrollInCourse(user!.userId, course.id);
      
      if (result.success) {
        Alert.alert('Success', `Enrolled in ${course.title}!`);
        await loadEducationData();
      } else {
        Alert.alert('Error', result.error || 'Failed to enroll in course');
      }
    } catch (error) {
      console.error('Error enrolling in course:', error);
      Alert.alert('Error', 'Failed to enroll in course');
    }
  };

  const getFilteredCourses = (): Course[] => {
    switch (activeTab) {
      case 'enrolled':
        return courses.filter(course => 
          enrolledCourses.some(progress => progress.courseId === course.id)
        );
      case 'completed':
        return courses.filter(course => 
          enrolledCourses.some(progress => 
            progress.courseId === course.id && progress.isCompleted
          )
        );
      default:
        return courses;
    }
  };

  const getCourseProgress = (courseId: string): CourseProgress | null => {
    return enrolledCourses.find(progress => progress.courseId === courseId) || null;
  };

  const getTierColor = (tier: string): string => {
    const colors = {
      'I': '#10B981',
      'II': '#3B82F6',
      'III': '#8B5CF6',
      'IV': '#F59E0B',
      'V': '#EF4444',
    };
    return colors[tier as keyof typeof colors] || theme.colors.text;
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      backgroundColor: theme.colors.card,
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 8,
    },
    rankContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    rankInfo: {
      flex: 1,
    },
    rankLevel: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    rankName: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    edPointsContainer: {
      alignItems: 'center',
    },
    edPointsValue: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.text,
    },
    edPointsLabel: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    progressBar: {
      height: 6,
      backgroundColor: theme.colors.border,
      borderRadius: 3,
      marginTop: 8,
    },
    progressFill: {
      height: '100%',
      backgroundColor: theme.colors.primary,
      borderRadius: 3,
    },
    tabContainer: {
      flexDirection: 'row',
      backgroundColor: theme.colors.card,
      margin: 16,
      borderRadius: 8,
      padding: 4,
    },
    tab: {
      flex: 1,
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 6,
      alignItems: 'center',
    },
    activeTab: {
      backgroundColor: theme.colors.primary,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.textSecondary,
    },
    activeTabText: {
      color: '#FFFFFF',
    },
    quickActions: {
      flexDirection: 'row',
      paddingHorizontal: 16,
      marginBottom: 16,
      gap: 12,
    },
    quickActionButton: {
      flex: 1,
      backgroundColor: theme.colors.card,
      padding: 16,
      borderRadius: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    quickActionIcon: {
      marginBottom: 8,
    },
    quickActionText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      textAlign: 'center',
    },
    coursesContainer: {
      padding: 16,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    courseCard: {
      backgroundColor: theme.colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    courseHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    courseTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      flex: 1,
    },
    tierBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
      marginLeft: 8,
    },
    tierText: {
      fontSize: 12,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    courseDescription: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      lineHeight: 20,
      marginBottom: 12,
    },
    courseMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    courseInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    courseInfoItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    courseInfoText: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginLeft: 4,
    },
    progressContainer: {
      marginBottom: 12,
    },
    progressText: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginBottom: 4,
    },
    courseActions: {
      flexDirection: 'row',
      gap: 8,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    buttonText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    loadingContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingText: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      marginTop: 16,
    },
    emptyState: {
      alignItems: 'center',
      padding: 32,
    },
    emptyStateIcon: {
      fontSize: 48,
      marginBottom: 16,
    },
    emptyStateText: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: 24,
    },
  });

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading education data...</Text>
        </View>
      </View>
    );
  }

  const filteredCourses = getFilteredCourses();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Education Dashboard</Text>
        {educationRank && (
          <View style={styles.rankContainer}>
            <View style={styles.rankInfo}>
              <Text style={styles.rankLevel}>Level {educationRank.level}</Text>
              <Text style={styles.rankName}>{educationRank.rankName}</Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${(educationRank.edPoints / educationRank.edPointsToNext) * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>
            <View style={styles.edPointsContainer}>
              <Text style={styles.edPointsValue}>{educationRank.totalEdPoints}</Text>
              <Text style={styles.edPointsLabel}>ED Points</Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={onAITutorPress}
        >
          <Ionicons
            name="chatbubble"
            size={24}
            color={theme.colors.primary}
            style={styles.quickActionIcon}
          />
          <Text style={styles.quickActionText}>AI Tutor</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={onCreateCoursePress}
        >
          <Ionicons
            name="add-circle"
            size={24}
            color={theme.colors.secondary}
            style={styles.quickActionIcon}
          />
          <Text style={styles.quickActionText}>Create Course</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'all' && styles.activeTab]}
          onPress={() => setActiveTab('all')}
        >
          <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>
            All Courses
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'enrolled' && styles.activeTab]}
          onPress={() => setActiveTab('enrolled')}
        >
          <Text style={[styles.tabText, activeTab === 'enrolled' && styles.activeTabText]}>
            Enrolled
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'completed' && styles.activeTab]}
          onPress={() => setActiveTab('completed')}
        >
          <Text style={[styles.tabText, activeTab === 'completed' && styles.activeTabText]}>
            Completed
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.coursesContainer} showsVerticalScrollIndicator={false}>
        {filteredCourses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="book-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={styles.emptyStateText}>
              {activeTab === 'all' 
                ? 'No courses available yet. Check back later!'
                : activeTab === 'enrolled'
                ? 'You haven\'t enrolled in any courses yet.'
                : 'You haven\'t completed any courses yet.'
              }
            </Text>
          </View>
        ) : (
          filteredCourses.map((course) => {
            const progress = getCourseProgress(course.id);
            const tierColor = getTierColor(course.tier);
            
            return (
              <View key={course.id} style={styles.courseCard}>
                <View style={styles.courseHeader}>
                  <Text style={styles.courseTitle}>{course.title}</Text>
                  <View style={[styles.tierBadge, { backgroundColor: tierColor }]}>
                    <Text style={styles.tierText}>Tier {course.tier}</Text>
                  </View>
                </View>

                <Text style={styles.courseDescription}>{course.description}</Text>

                <View style={styles.courseMeta}>
                  <View style={styles.courseInfo}>
                    <View style={styles.courseInfoItem}>
                      <Ionicons name="time" size={16} color={theme.colors.textSecondary} />
                      <Text style={styles.courseInfoText}>{course.duration} min</Text>
                    </View>
                    <View style={styles.courseInfoItem}>
                      <Ionicons name="diamond" size={16} color={theme.colors.textSecondary} />
                      <Text style={styles.courseInfoText}>{course.edPoints} ED</Text>
                    </View>
                    <View style={styles.courseInfoItem}>
                      <Ionicons name="book" size={16} color={theme.colors.textSecondary} />
                      <Text style={styles.courseInfoText}>{course.lessons.length} lessons</Text>
                    </View>
                  </View>
                </View>

                {progress && (
                  <View style={styles.progressContainer}>
                    <Text style={styles.progressText}>
                      Progress: {progress.completedLessons.length}/{course.lessons.length} lessons
                    </Text>
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${(progress.completedLessons.length / course.lessons.length) * 100}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                )}

                <View style={styles.courseActions}>
                  {progress ? (
                    <>
                      <TouchableOpacity
                        style={[styles.actionButton, styles.primaryButton]}
                        onPress={() => onCoursePress?.(course)}
                      >
                        <Text style={styles.buttonText}>
                          {progress.isCompleted ? 'Review' : 'Continue'}
                        </Text>
                      </TouchableOpacity>
                      {!progress.isCompleted && (
                        <TouchableOpacity
                          style={[styles.actionButton, styles.secondaryButton]}
                          onPress={() => onAITutorPress?.()}
                        >
                          <Text style={styles.buttonText}>AI Help</Text>
                        </TouchableOpacity>
                      )}
                    </>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionButton, styles.primaryButton]}
                      onPress={() => handleEnrollCourse(course)}
                    >
                      <Text style={styles.buttonText}>Enroll</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

export default EducationDashboard;
