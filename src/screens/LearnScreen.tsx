import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ProgressBarAndroid,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Learn - Educational content and courses

interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  lessons: number;
  completedLessons: number;
  duration: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  reward?: { type: string; value: number };
}

interface Lesson {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  type: 'video' | 'article' | 'quiz' | 'interactive';
}

const LearnScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    // Mock data
    setCourses([
      {
        id: '1',
        title: 'Blockchain Fundamentals',
        description: 'Learn the basics of blockchain technology',
        category: 'crypto',
        lessons: 12,
        completedLessons: 4,
        duration: '2h 30m',
        difficulty: 'beginner',
        reward: { type: 'REAL', value: 10 },
      },
      {
        id: '2',
        title: 'Smart Contract Development',
        description: 'Build your first smart contract',
        category: 'development',
        lessons: 18,
        completedLessons: 0,
        duration: '4h 15m',
        difficulty: 'intermediate',
        reward: { type: 'CQ', value: 50 },
      },
      {
        id: '3',
        title: 'DeFi Strategies',
        description: 'Advanced decentralized finance techniques',
        category: 'finance',
        lessons: 10,
        completedLessons: 10,
        duration: '1h 45m',
        difficulty: 'advanced',
      },
      {
        id: '4',
        title: 'NFT Creation & Trading',
        description: 'Create and trade digital collectibles',
        category: 'creative',
        lessons: 8,
        completedLessons: 2,
        duration: '1h 20m',
        difficulty: 'beginner',
        reward: { type: 'ADA', value: 5 },
      },
    ]);
  };

  const categories = [
    { key: 'all', label: 'All', icon: 'apps' },
    { key: 'crypto', label: 'Crypto', icon: 'logo-bitcoin' },
    { key: 'development', label: 'Dev', icon: 'code-slash' },
    { key: 'finance', label: 'Finance', icon: 'trending-up' },
    { key: 'creative', label: 'Creative', icon: 'color-palette' },
  ];

  const getDifficultyColor = (difficulty: Course['difficulty']): string => {
    switch (difficulty) {
      case 'beginner': return '#10B981';
      case 'intermediate': return '#F59E0B';
      case 'advanced': return '#EF4444';
    }
  };

  const renderCategoryTabs = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.categoryContainer}
    >
      {categories.map(cat => (
        <TouchableOpacity
          key={cat.key}
          style={[
            styles.categoryTab,
            { backgroundColor: activeCategory === cat.key ? theme.colors.primary : theme.colors.surface },
          ]}
          onPress={() => setActiveCategory(cat.key)}
        >
          <Ionicons
            name={cat.icon as any}
            size={16}
            color={activeCategory === cat.key ? '#fff' : theme.colors.text}
          />
          <Text
            style={[
              styles.categoryText,
              { color: activeCategory === cat.key ? '#fff' : theme.colors.text },
            ]}
          >
            {cat.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderCourseCard = (course: Course) => {
    const progress = course.lessons > 0 ? course.completedLessons / course.lessons : 0;
    const isCompleted = progress === 1;

    return (
      <TouchableOpacity
        key={course.id}
        style={[styles.courseCard, { backgroundColor: theme.colors.surface }]}
      >
        <View style={styles.courseHeader}>
          <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(course.difficulty) + '20' }]}>
            <Text style={[styles.difficultyText, { color: getDifficultyColor(course.difficulty) }]}>
              {course.difficulty}
            </Text>
          </View>
          {course.reward && (
            <View style={[styles.rewardBadge, { backgroundColor: theme.colors.primary + '20' }]}>
              <Ionicons name="gift" size={12} color={theme.colors.primary} />
              <Text style={[styles.rewardText, { color: theme.colors.primary }]}>
                +{course.reward.value} {course.reward.type}
              </Text>
            </View>
          )}
        </View>

        <Text style={[styles.courseTitle, { color: theme.colors.text }]}>{course.title}</Text>
        <Text style={[styles.courseDescription, { color: theme.colors.textSecondary }]}>
          {course.description}
        </Text>

        <View style={styles.courseMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="book" size={14} color={theme.colors.textSecondary} />
            <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
              {course.lessons} lessons
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="time" size={14} color={theme.colors.textSecondary} />
            <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
              {course.duration}
            </Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: theme.colors.background }]}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${progress * 100}%`,
                  backgroundColor: isCompleted ? '#10B981' : theme.colors.primary,
                }
              ]} 
            />
          </View>
          <Text style={[styles.progressText, { color: theme.colors.textSecondary }]}>
            {course.completedLessons}/{course.lessons}
          </Text>
        </View>

        {isCompleted && (
          <View style={styles.completedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={styles.completedText}>Completed</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const filteredCourses = activeCategory === 'all' 
    ? courses 
    : courses.filter(c => c.category === activeCategory);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Learn" userPYBalance={0} />

      {/* Stats */}
      <View style={[styles.statsContainer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>4</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Courses</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>16</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Lessons</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.colors.primary }]}>65</Text>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>REAL Earned</Text>
        </View>
      </View>

      {/* Categories */}
      {renderCategoryTabs()}

      {/* Courses */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {filteredCourses.map(renderCourseCard)}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    margin: 16,
    borderRadius: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
  },
  categoryContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  courseCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  rewardText: {
    fontSize: 12,
    fontWeight: '600',
  },
  courseTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  courseDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  courseMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    minWidth: 40,
    textAlign: 'right',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 4,
  },
  completedText: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default LearnScreen;

