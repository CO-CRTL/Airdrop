import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import AppHeader from '../components/AppHeader';
import OAuthCourseService, { OAuthCourse, OAuthCourseProgress } from '../services/OAuthCourseService';
import NotionMessagingService from '../services/NotionMessagingService';
import AirtableMessagingService from '../services/AirtableMessagingService';
import ZoomCalendarService from '../services/ZoomCalendarService';
import YahooEmailService from '../services/YahooEmailService';
import SkypeMessagingService from '../services/SkypeMessagingService';

interface LearningScreenProps {}

type LearningTab = 'all' | 'notion' | 'airtable' | 'zoom' | 'yahoo' | 'skype' | 'my-courses' | 'progress';

const LearningScreen: React.FC<LearningScreenProps> = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<LearningTab>('all');
  const [courses, setCourses] = useState<OAuthCourse[]>([]);
  const [progress, setProgress] = useState<OAuthCourseProgress[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCourseCreator, setShowCourseCreator] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<OAuthCourse | null>(null);
  const [showCourseDetails, setShowCourseDetails] = useState(false);

  // OAuth Service instances
  const courseService = OAuthCourseService.getInstance();
  const notionService = NotionMessagingService.getInstance();
  const airtableService = AirtableMessagingService.getInstance();
  const zoomService = ZoomCalendarService.getInstance();
  const yahooService = YahooEmailService.getInstance();
  const skypeService = SkypeMessagingService.getInstance();

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'all') {
        await loadAllCourses();
      } else if (activeTab === 'my-courses') {
        await loadMyCourses();
      } else if (activeTab === 'progress') {
        await loadProgress();
      } else {
        await loadPlatformCourses(activeTab as 'notion' | 'airtable' | 'zoom' | 'yahoo' | 'skype');
      }
    } catch (error) {
      console.error('Error loading learning data:', error);
      Alert.alert('Error', 'Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab]);

  const loadAllCourses = async () => {
    try {
      const allCourses = await courseService.getCourses();
      setCourses(allCourses);
    } catch (error) {
      console.error('Error loading all courses:', error);
    }
  };

  const loadMyCourses = async () => {
    try {
      // Load courses created by current user
      const myCourses = courses.filter(course => course.creatorId === user?.id);
      setCourses(myCourses);
    } catch (error) {
      console.error('Error loading my courses:', error);
    }
  };

  const loadProgress = async () => {
    try {
      if (!user?.id) return;
      
      const userProgress: OAuthCourseProgress[] = [];
      for (const course of courses) {
        const courseProgress = await courseService.getCourseProgress(course.id, user.id);
        userProgress.push(courseProgress);
      }
      setProgress(userProgress);
    } catch (error) {
      console.error('Error loading progress:', error);
    }
  };

  const loadPlatformCourses = async (platform: 'notion' | 'airtable' | 'zoom' | 'yahoo' | 'skype') => {
    try {
      const platformCourses = await courseService.getCourses(platform);
      setCourses(platformCourses);
    } catch (error) {
      console.error(`Error loading ${platform} courses:`, error);
    }
  };

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  }, [loadData]);

  const handleCreateCourse = async (courseData: {
    title: string;
    description: string;
    category: string;
    difficulty: 'Primary' | 'Secondary' | 'College' | 'Uni' | 'Uni+';
    tier: 1 | 2 | 3 | 4 | 5;
  }) => {
    try {
      if (!user?.id) {
        Alert.alert('Error', 'Please log in to create a course');
        return;
      }

      const newCourse = await courseService.createCourse({
        title: courseData.title,
        description: courseData.description,
        creatorId: user.id,
        creatorName: user.name || 'Unknown',
        tier: courseData.tier,
        category: courseData.category,
        difficulty: courseData.difficulty,
        lessons: [],
        finalTest: {
          id: '',
          title: '',
          questions: [],
          timeLimit: 0
        }
      });

      setCourses(prev => [newCourse, ...prev]);
      setShowCourseCreator(false);
      Alert.alert('Success', 'Course created successfully!');
    } catch (error) {
      console.error('Error creating course:', error);
      Alert.alert('Error', 'Failed to create course');
    }
  };

  const handleJoinCourse = async (course: OAuthCourse) => {
    try {
      Alert.alert(
        'Join Course',
        `Would you like to join "${course.title}"? This will connect you to all platform integrations.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Join', 
            onPress: async () => {
              // Join course on all platforms
              if (course.notionPageId) {
                // Add user to Notion page
                console.log('Joining Notion course page:', course.notionPageId);
              }
              
              if (course.airtableBaseId) {
                // Add user to Airtable course
                console.log('Joining Airtable course:', course.airtableBaseId);
              }
              
              if (course.zoomMeetingId) {
                // Add user to Zoom meeting
                console.log('Joining Zoom meeting:', course.zoomMeetingId);
              }
              
              if (course.yahooGroupId) {
                // Add user to Yahoo group
                console.log('Joining Yahoo group:', course.yahooGroupId);
              }
              
              if (course.skypeChatId) {
                // Add user to Skype chat
                console.log('Joining Skype chat:', course.skypeChatId);
              }
              
              Alert.alert('Success', 'Successfully joined the course!');
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error joining course:', error);
      Alert.alert('Error', 'Failed to join course');
    }
  };

  const renderTabButton = (tab: LearningTab, label: string, icon: string) => (
    <TouchableOpacity
      key={tab}
      style={[
        styles.tabButton,
        { backgroundColor: activeTab === tab ? theme.colors.primary : theme.colors.surface },
        activeTab === tab && { borderBottomWidth: 2, borderBottomColor: theme.colors.primary }
      ]}
      onPress={() => setActiveTab(tab)}
    >
      <Ionicons 
        name={icon as any} 
        size={20} 
        color={activeTab === tab ? theme.colors.primary : theme.colors.textSecondary} 
      />
      <Text style={[
        styles.tabLabel,
        { color: activeTab === tab ? theme.colors.primary : theme.colors.textSecondary }
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderCourseCard = (course: OAuthCourse) => (
    <TouchableOpacity
      key={course.id}
      style={[styles.courseCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => {
        setSelectedCourse(course);
        setShowCourseDetails(true);
      }}
    >
      <View style={styles.courseHeader}>
        <Text style={[styles.courseTitle, { color: theme.colors.text }]}>
          {course.title}
        </Text>
        <View style={styles.courseTier}>
          <Text style={[styles.tierText, { color: theme.colors.primary }]}>
            Tier {course.tier}
          </Text>
        </View>
      </View>
      
      <Text style={[styles.courseDescription, { color: theme.colors.textSecondary }]}>
        {course.description}
      </Text>
      
      <View style={styles.courseMeta}>
        <Text style={[styles.courseCreator, { color: theme.colors.textSecondary }]}>
          by {course.creatorName}
        </Text>
        <Text style={[styles.courseDifficulty, { color: theme.colors.textSecondary }]}>
          {course.difficulty}
        </Text>
      </View>
      
      <View style={styles.platformIntegrations}>
        {course.notionPageId && (
          <Ionicons name="document-text" size={16} color="#000000" />
        )}
        {course.airtableBaseId && (
          <Ionicons name="grid" size={16} color="#18BFFF" />
        )}
        {course.zoomMeetingId && (
          <Ionicons name="videocam" size={16} color="#2D8CFF" />
        )}
        {course.yahooGroupId && (
          <Ionicons name="logo-yahoo" size={16} color="#6001D2" />
        )}
        {course.skypeChatId && (
          <Ionicons name="logo-skype" size={16} color="#00AFF0" />
        )}
      </View>
      
      <View style={styles.courseActions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => handleJoinCourse(course)}
        >
          <Text style={[styles.actionButtonText, { color: theme.colors.surface }]}>
            Join Course
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderProgressCard = (progress: OAuthCourseProgress) => {
    const course = courses.find(c => c.id === progress.courseId);
    if (!course) return null;

    return (
      <View key={progress.courseId} style={[styles.progressCard, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.progressTitle, { color: theme.colors.text }]}>
          {course.title}
        </Text>
        
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { 
                width: `${progress.completionPercentage}%`,
                backgroundColor: theme.colors.primary 
              }
            ]} 
          />
        </View>
        
        <Text style={[styles.progressText, { color: theme.colors.textSecondary }]}>
          {progress.completionPercentage.toFixed(1)}% Complete
        </Text>
        
        <View style={styles.platformProgress}>
          <Text style={[styles.platformProgressText, { color: theme.colors.textSecondary }]}>
            Notion: {progress.notionPagesRead.length} pages
          </Text>
          <Text style={[styles.platformProgressText, { color: theme.colors.textSecondary }]}>
            Zoom: {progress.zoomMeetingsAttended.length} meetings
          </Text>
          <Text style={[styles.platformProgressText, { color: theme.colors.textSecondary }]}>
            Skype: {progress.skypeMessagesSent.length} messages
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Learning Hub" />
      
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search courses..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.surface }]}>
        {renderTabButton('all', 'All', 'library')}
        {renderTabButton('notion', 'Notion', 'document-text')}
        {renderTabButton('airtable', 'Airtable', 'grid')}
        {renderTabButton('zoom', 'Zoom', 'videocam')}
        {renderTabButton('yahoo', 'Yahoo', 'logo-yahoo')}
        {renderTabButton('skype', 'Skype', 'logo-skype')}
        {renderTabButton('my-courses', 'My Courses', 'person')}
        {renderTabButton('progress', 'Progress', 'trending-up')}
      </View>

      {/* Content */}
      <ScrollView style={styles.content}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : activeTab === 'progress' ? (
          <View style={styles.progressContainer}>
            {progress.map(renderProgressCard)}
          </View>
        ) : (
          <View style={styles.coursesContainer}>
            {courses.map(renderCourseCard)}
          </View>
        )}
      </ScrollView>

      {/* Create Course Button */}
      <TouchableOpacity
        style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
        onPress={() => setShowCourseCreator(true)}
      >
        <Ionicons name="add" size={24} color={theme.colors.surface} />
      </TouchableOpacity>

      {/* Course Creator Modal */}
      <Modal
        visible={showCourseCreator}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Create New Course
            </Text>
            <TouchableOpacity
              onPress={() => setShowCourseCreator(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
              Course Title
            </Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              placeholder="Enter course title"
              placeholderTextColor={theme.colors.textSecondary}
            />
            
            <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
              Description
            </Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              placeholder="Enter course description"
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              numberOfLines={4}
            />
            
            <Text style={[styles.inputLabel, { color: theme.colors.text }]}>
              Category
            </Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              placeholder="Enter category"
              placeholderTextColor={theme.colors.textSecondary}
            />
            
            <TouchableOpacity
              style={[styles.createCourseButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => {
                // Handle course creation
                setShowCourseCreator(false);
              }}
            >
              <Text style={[styles.createCourseButtonText, { color: theme.colors.surface }]}>
                Create Course
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Course Details Modal */}
      <Modal
        visible={showCourseDetails}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              {selectedCourse?.title}
            </Text>
            <TouchableOpacity
              onPress={() => setShowCourseDetails(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            {selectedCourse && (
              <>
                <Text style={[styles.courseDescription, { color: theme.colors.textSecondary }]}>
                  {selectedCourse.description}
                </Text>
                
                <View style={styles.courseDetails}>
                  <Text style={[styles.detailLabel, { color: theme.colors.text }]}>
                    Creator: {selectedCourse.creatorName}
                  </Text>
                  <Text style={[styles.detailLabel, { color: theme.colors.text }]}>
                    Difficulty: {selectedCourse.difficulty}
                  </Text>
                  <Text style={[styles.detailLabel, { color: theme.colors.text }]}>
                    Tier: {selectedCourse.tier}
                  </Text>
                  <Text style={[styles.detailLabel, { color: theme.colors.text }]}>
                    ED Points: {selectedCourse.edPoints}
                  </Text>
                </View>
                
                <View style={styles.platformIntegrations}>
                  <Text style={[styles.integrationTitle, { color: theme.colors.text }]}>
                    Platform Integrations:
                  </Text>
                  {selectedCourse.notionPageId && (
                    <Text style={[styles.integrationItem, { color: theme.colors.textSecondary }]}>
                      📄 Notion Documentation
                    </Text>
                  )}
                  {selectedCourse.airtableBaseId && (
                    <Text style={[styles.integrationItem, { color: theme.colors.textSecondary }]}>
                      📊 Airtable Database
                    </Text>
                  )}
                  {selectedCourse.zoomMeetingId && (
                    <Text style={[styles.integrationItem, { color: theme.colors.textSecondary }]}>
                      🎥 Zoom Meetings
                    </Text>
                  )}
                  {selectedCourse.yahooGroupId && (
                    <Text style={[styles.integrationItem, { color: theme.colors.textSecondary }]}>
                      📧 Yahoo Email Group
                    </Text>
                  )}
                  {selectedCourse.skypeChatId && (
                    <Text style={[styles.integrationItem, { color: theme.colors.textSecondary }]}>
                      💬 Skype Chat
                    </Text>
                  )}
                </View>
                
                <TouchableOpacity
                  style={[styles.joinButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => {
                    handleJoinCourse(selectedCourse);
                    setShowCourseDetails(false);
                  }}
                >
                  <Text style={[styles.joinButtonText, { color: theme.colors.surface }]}>
                    Join Course
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  coursesContainer: {
    gap: 16,
  },
  courseCard: {
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  courseTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  courseTier: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tierText: {
    fontSize: 12,
    fontWeight: '600',
  },
  courseDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  courseMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  courseCreator: {
    fontSize: 12,
  },
  courseDifficulty: {
    fontSize: 12,
    fontWeight: '600',
  },
  platformIntegrations: {
    flexDirection: 'row',
    gap: 8,
  },
  courseActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    gap: 16,
  },
  progressCard: {
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
  },
  platformProgress: {
    gap: 4,
  },
  platformProgressText: {
    fontSize: 12,
  },
  createButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  textInput: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  textArea: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  createCourseButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  createCourseButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  courseDetails: {
    gap: 8,
    marginVertical: 16,
  },
  detailLabel: {
    fontSize: 14,
  },
  integrationTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  integrationItem: {
    fontSize: 14,
    marginBottom: 4,
  },
  joinButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default LearningScreen;
