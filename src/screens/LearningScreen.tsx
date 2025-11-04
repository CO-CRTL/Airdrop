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
import { Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import AppHeader from '../components/AppHeader';
import OAuthCourseService, { OAuthCourse, OAuthCourseProgress } from '../services/OAuthCourseService';
import CertificateService, { CertificateRecord } from '../services/CertificateService';
import NotionMessagingService from '../services/NotionMessagingService';
import EducationalMissionService from '../services/EducationalMissionService';
import EducationalAchievementService from '../services/EducationalAchievementService';
import { EducationalPlatform } from '../types/educationSystem';

interface LearningScreenProps {}

type LearningTab = 'all' | 'notion' | 'olympus' | 'linux-foundation' | 'udemy' | 'coursera' | 'khan' | 'edx' | 'skillshare' | 'masterclass' | 'codecademy' | 'pluralsight' | 'duolingo' | 'mit-ocw' | 'stanford-online' | 'harvard-online' | 'spotify' | 'amazon-music' | 'pandora' | 'tidal' | 'deezer' | 'bandcamp' | 'soundcloud' | 'mixcloud' | 'audiomack' | 'reverbnation' | 'vimeo' | 'anchor' | 'podbean' | 'buzzsprout' | 'lastfm' | 'discogs' | 'rateyourmusic' | 'cloud' | 'certificates' | 'my-courses' | 'progress' | 'missions' | 'achievements';

const LearningScreen: React.FC<LearningScreenProps> = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<LearningTab>('all');
  const [courses, setCourses] = useState<OAuthCourse[]>([]);
  const [progress, setProgress] = useState<OAuthCourseProgress[]>([]);
  const [missions, setMissions] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCourseCreator, setShowCourseCreator] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<OAuthCourse | null>(null);
  const [showCourseDetails, setShowCourseDetails] = useState(false);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);

  // OAuth Service instances
  const courseService = OAuthCourseService.getInstance();
  const certificateService = CertificateService.getInstance();
  const notionService = NotionMessagingService.getInstance();
  const missionService = EducationalMissionService.getInstance();
  const achievementService = EducationalAchievementService.getInstance();

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'all') {
        await loadAllCourses();
      } else if (activeTab === 'cloud') {
        await loadCloudCourses();
      } else if (activeTab === 'certificates') {
        await loadCertificates();
      } else if (activeTab === 'my-courses') {
        await loadMyCourses();
      } else if (activeTab === 'progress') {
        await loadProgress();
      } else if (activeTab === 'missions') {
        await loadMissions();
      } else if (activeTab === 'achievements') {
        await loadAchievements();
      } else {
        await loadPlatformCourses(activeTab as EducationalPlatform);
      }
    } catch (error) {
      console.error('Error loading learning data:', error);
      Alert.alert('Error', 'Failed to load data');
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

  const loadCloudCourses = async () => {
    // Placeholder curated cloud courses across AWS, Azure, GCP + Linux
    const curated: OAuthCourse[] = [
      {
        id: 'linux_fundamentals',
        title: 'Linux Fundamentals',
        description: 'Learn Linux command line, system administration, and shell scripting. Covers Ubuntu, Debian, CentOS, and RHEL.',
        platform: 'linux' as EducationalPlatform,
        provider: 'linux',
        url: 'https://www.linux.org/',
        duration: '40 hours',
        level: 'beginner',
        category: 'system-administration',
        instructor: 'Linux Foundation',
        imageUrl: 'https://via.placeholder.com/300x200?text=Linux',
        price: 0,
        currency: 'USD',
        rating: 4.8,
        students: 125000,
        language: 'english',
        certificate: true,
      },
      {
        id: 'linux_advanced',
        title: 'Advanced Linux System Administration',
        description: 'Deep dive into Linux internals, kernel, networking, security, and performance tuning.',
        platform: 'linux' as EducationalPlatform,
        provider: 'linux',
        url: 'https://www.linux.org/',
        duration: '60 hours',
        level: 'advanced',
        category: 'system-administration',
        instructor: 'Linux Foundation',
        imageUrl: 'https://via.placeholder.com/300x200?text=Advanced+Linux',
        price: 0,
        currency: 'USD',
        rating: 4.9,
        students: 45000,
        language: 'english',
        certificate: true,
      },
      {
        id: 'aws_cloud_practitioner',
        title: 'AWS Certified Cloud Practitioner (Foundational)',
        description: 'Fundamentals of AWS cloud, core services, security, pricing.',
        creatorId: 'system',
        creatorName: 'Cloud Academy',
        tier: 2,
        category: 'Cloud',
        difficulty: 'College',
        lessons: [],
        finalTest: { id: '', title: '', questions: [], timeLimit: 0 },
        edPoints: 200,
        createdAt: new Date(),
        isApproved: true,
      },
      {
        id: 'gcp_cloud_digital_leader',
        title: 'Google Cloud Digital Leader',
        description: 'Core GCP products, use-cases, and value proposition overview.',
        creatorId: 'system',
        creatorName: 'Cloud Academy',
        tier: 2,
        category: 'Cloud',
        difficulty: 'College',
        lessons: [],
        finalTest: { id: '', title: '', questions: [], timeLimit: 0 },
        edPoints: 200,
        createdAt: new Date(),
        isApproved: true,
      },
      {
        id: 'azure_fundamentals_az900',
        title: 'Microsoft Azure Fundamentals (AZ-900)',
        description: 'Azure services, security, governance, and pricing basics.',
        creatorId: 'system',
        creatorName: 'Cloud Academy',
        tier: 2,
        category: 'Cloud',
        difficulty: 'College',
        lessons: [],
        finalTest: { id: '', title: '', questions: [], timeLimit: 0 },
        edPoints: 200,
        createdAt: new Date(),
        isApproved: true,
      },
    ];
    setCourses(curated);
  };

  const loadCertificates = async () => {
    try {
      if (!user?.id) return;
      const list = await certificateService.getCertificates(user.id);
      setCertificates(list);
    } catch (e) {
      console.error('Error loading certificates:', e);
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

  const loadPlatformCourses = async (platform: EducationalPlatform) => {
    try {
      const platformCourses = await courseService.getCourses(platform);
      setCourses(platformCourses);
    } catch (error) {
      console.error(`Error loading ${platform} courses:`, error);
    }
  };

  const loadMissions = async () => {
    try {
      if (!user?.id) return;
      
      // Get connected platforms (this would be from your OAuth service)
      const connectedPlatforms: EducationalPlatform[] = ['udemy', 'coursera', 'khan']; // Example
      
      // Generate daily missions
      const dailyMissions = await missionService.generateDailyMissions(user.id, connectedPlatforms);
      setMissions(dailyMissions);
    } catch (error) {
      console.error('Error loading missions:', error);
    }
  };

  const loadAchievements = async () => {
    try {
      if (!user?.id) return;
      
      const userAchievements = await achievementService.getAchievements(user.id);
      setAchievements(userAchievements);
    } catch (error) {
      console.error('Error loading achievements:', error);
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

  const handleAddCertificate = async () => {
    if (!user?.id) {
      Alert.alert('Login required', 'Please log in to add certificates.');
      return;
    }
    Alert.prompt(
      'Add Certificate',
      'Paste title (e.g., AWS Cloud Practitioner) and optional credential URL separated by a newline.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add',
          onPress: async (text?: string) => {
            const value = text || '';
            const [titleLine, urlLine] = value.split('\n');
            const rec = await certificateService.addCertificate(user.id, {
              provider: 'other',
              title: (titleLine || 'Certificate').trim(),
              credentialUrl: (urlLine || '').trim() || undefined,
            });
            setCertificates(prev => [rec, ...prev]);
          },
        },
      ],
      'plain-text'
    );
  };

  const handleImportCoursera = async () => {
    if (!user?.id) return;
    Alert.prompt(
      'Import Coursera',
      'Paste Coursera certificate URL (optional).',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Import',
          onPress: async (url?: string) => {
            const rec = await certificateService.importFromCoursera(user.id, { credentialUrl: url, title: 'Coursera Certificate' });
            if (rec) setCertificates(prev => [rec, ...prev]);
          },
        },
      ],
      'plain-text'
    );
  };

  const handleImportAWS = async () => {
    if (!user?.id) return;
    Alert.prompt(
      'Import AWS Cert',
      'Enter title (e.g., AWS CCP). You can edit later.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Import',
          onPress: async (title?: string) => {
            const rec = await certificateService.importFromAWS(user.id, { title: title || 'AWS Certificate' });
            setCertificates(prev => [rec, ...prev]);
          },
        },
      ],
      'plain-text'
    );
  };

  const toggleShowcase = async (certId: string, value: boolean) => {
    if (!user?.id) return;
    await certificateService.toggleShowcase(user.id, certId, value);
    setCertificates(prev => prev.map(c => (c.id === certId ? { ...c, isShowcased: value } : c)));
  };

  // Helper functions for colors
  const getDifficultyColor = (difficulty: string): string => {
    switch (difficulty) {
      case 'Easy': return '#4CAF50';
      case 'Medium': return '#FF9800';
      case 'Hard': return '#F44336';
      case 'Hero': return '#0000FF';
      default: return '#757575';
    }
  };

  const getRarityColor = (rarity: string): string => {
    switch (rarity) {
      case 'Common': return '#757575';
      case 'Rare': return '#2196F3';
      case 'Epic': return '#9C27B0';
      case 'Legendary': return '#FF9800';
      case 'Mythical': return '#FF00FF'; // Magenta
      default: return '#757575';
    }
  };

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
        {renderTabButton('olympus', 'Olympus', 'book')}
        {renderTabButton('linux-foundation', 'Linux Foundation', 'medal')}
        {renderTabButton('udemy', 'Udemy', 'school')}
        {renderTabButton('coursera', 'Coursera', 'library')}
        {renderTabButton('khan', 'Khan', 'calculator')}
        {renderTabButton('edx', 'edX', 'book')}
        {renderTabButton('skillshare', 'Skillshare', 'brush')}
        {renderTabButton('masterclass', 'MasterClass', 'star')}
        {renderTabButton('codecademy', 'Codecademy', 'terminal')}
        {renderTabButton('pluralsight', 'Pluralsight', 'code-slash')}
        {renderTabButton('duolingo', 'Duolingo', 'language')}
        {renderTabButton('mit-ocw', 'MIT OCW', 'school')}
        {renderTabButton('stanford-online', 'Stanford', 'university')}
        {renderTabButton('harvard-online', 'Harvard', 'library')}
        {renderTabButton('cloud', 'Cloud', 'cloud')}
        {renderTabButton('certificates', 'Certificates', 'medal')}
        {renderTabButton('spotify', 'Spotify', 'musical-notes')}
        {renderTabButton('amazon-music', 'Amazon Music', 'musical-notes')}
        {renderTabButton('pandora', 'Pandora', 'musical-notes')}
        {renderTabButton('tidal', 'Tidal', 'musical-notes')}
        {renderTabButton('deezer', 'Deezer', 'musical-notes')}
        {renderTabButton('bandcamp', 'Bandcamp', 'musical-notes')}
        {renderTabButton('soundcloud', 'SoundCloud', 'musical-notes')}
        {renderTabButton('mixcloud', 'Mixcloud', 'musical-notes')}
        {renderTabButton('audiomack', 'Audiomack', 'musical-notes')}
        {renderTabButton('reverbnation', 'ReverbNation', 'musical-notes')}
        {renderTabButton('vimeo', 'Vimeo', 'play-circle')}
        {renderTabButton('anchor', 'Anchor', 'mic')}
        {renderTabButton('podbean', 'Podbean', 'mic')}
        {renderTabButton('buzzsprout', 'Buzzsprout', 'mic')}
        {renderTabButton('lastfm', 'Last.fm', 'musical-notes')}
        {renderTabButton('discogs', 'Discogs', 'musical-notes')}
        {renderTabButton('rateyourmusic', 'RateYourMusic', 'musical-notes')}
        {renderTabButton('my-courses', 'My Courses', 'person')}
        {renderTabButton('progress', 'Progress', 'trending-up')}
        {renderTabButton('missions', 'Missions', 'flag')}
        {renderTabButton('achievements', 'Achievements', 'trophy')}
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
        ) : activeTab === 'missions' ? (
          <View style={styles.missionsContainer}>
            {missions.map((mission) => (
              <View key={mission.id} style={[styles.missionCard, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.missionHeader}>
                  <Text style={[styles.missionTitle, { color: theme.colors.text }]}>
                    {mission.title}
                  </Text>
                  <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(mission.difficulty) }]}>
                    <Text style={styles.difficultyText}>{mission.difficulty}</Text>
                  </View>
                </View>
                <Text style={[styles.missionDescription, { color: theme.colors.textSecondary }]}>
                  {mission.description}
                </Text>
                <View style={styles.progressContainer}>
                  <View style={[styles.progressBar, { backgroundColor: theme.colors.border }]}>
                    <View style={[styles.progressFill, { 
                      width: `${mission.progress}%`, 
                      backgroundColor: theme.colors.primary 
                    }]} />
                  </View>
                  <Text style={[styles.progressText, { color: theme.colors.textSecondary }]}>
                    {mission.progress}%
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : activeTab === 'achievements' ? (
          <View style={styles.achievementsContainer}>
            {achievements.map((achievement) => (
              <View key={achievement.id} style={[
                styles.achievementCard, 
                { 
                  backgroundColor: theme.colors.surface,
                  opacity: achievement.isUnlocked ? 1 : 0.5
                }
              ]}>
                <View style={styles.achievementHeader}>
                  <Text style={styles.achievementIcon}>{achievement.icon}</Text>
                  <View style={styles.achievementInfo}>
                    <Text style={[styles.achievementTitle, { color: theme.colors.text }]}>
                      {achievement.title}
                    </Text>
                    <View style={[styles.rarityBadge, { backgroundColor: getRarityColor(achievement.rarity) }]}>
                      <Text style={styles.rarityText}>{achievement.rarity}</Text>
                    </View>
                  </View>
                </View>
                <Text style={[styles.achievementDescription, { color: theme.colors.textSecondary }]}>
                  {achievement.description}
                </Text>
                {!achievement.isUnlocked && (
                  <View style={styles.progressContainer}>
                    <View style={[styles.progressBar, { backgroundColor: theme.colors.border }]}>
                      <View style={[styles.progressFill, { 
                        width: `${achievement.progress}%`, 
                        backgroundColor: theme.colors.primary 
                      }]} />
                    </View>
                    <Text style={[styles.progressText, { color: theme.colors.textSecondary }]}>
                      {achievement.progress}%
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : activeTab === 'certificates' ? (
          <View style={styles.certificatesContainer}>
            <View style={styles.providerRow}>
              <TouchableOpacity style={[styles.providerButton, { backgroundColor: theme.colors.surface }]} onPress={handleImportAWS}>
                <Text style={[styles.providerText, { color: theme.colors.text }]}>AWS</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.providerButton, { backgroundColor: theme.colors.surface }]} onPress={handleImportCoursera}>
                <Text style={[styles.providerText, { color: theme.colors.text }]}>Coursera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.providerButton, { backgroundColor: theme.colors.surface }]} onPress={handleAddCertificate}>
                <Text style={[styles.providerText, { color: theme.colors.text }]}>Add</Text>
              </TouchableOpacity>
            </View>
            {certificates.length === 0 ? (
              <View style={styles.emptyCerts}> 
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>No certificates yet.</Text>
              </View>
            ) : (
              certificates.map((c) => (
                <View key={c.id} style={[styles.certCard, { backgroundColor: theme.colors.surface }]}>
                  <View style={styles.certHeader}>
                    <Text style={[styles.certTitle, { color: theme.colors.text }]}>{c.title}</Text>
                    <Text style={[styles.certProvider, { color: theme.colors.textSecondary }]}>{c.provider.toUpperCase()}</Text>
                  </View>
                  {c.credentialUrl ? (
                    <Text style={[styles.certLink, { color: theme.colors.primary }]} numberOfLines={1}>{c.credentialUrl}</Text>
                  ) : null}
                  <View style={styles.certActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, { backgroundColor: c.isShowcased ? '#10B981' : theme.colors.surface, borderWidth: 1, borderColor: '#10B981' }]}
                      onPress={() => toggleShowcase(c.id, !c.isShowcased)}
                    >
                      <Text style={[styles.actionButtonText, { color: c.isShowcased ? '#FFFFFF' : '#10B981' }]}>
                        {c.isShowcased ? 'Showcased' : 'Showcase on Wallet'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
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
                {selectedCourse.platform === 'olympus' && (
                  <View style={{ gap: 12, marginTop: 12 }}>
                    <TouchableOpacity
                      style={[styles.joinButton, { backgroundColor: '#0EA5E9' }]}
                      onPress={() => {
                        const url = (selectedCourse.platformData && (selectedCourse.platformData as any).link) as string | undefined;
                        if (url) Linking.openURL(url);
                      }}
                    >
                      <Text style={[styles.joinButtonText, { color: '#FFFFFF' }]}>Open Article</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.joinButton, { backgroundColor: '#10B981' }]}
                      onPress={async () => {
                        if (!user?.id) return;
                        const res = await courseService.completeCourse(selectedCourse.id, user.id, 0);
                        if (res.success) {
                          Alert.alert('Completed', 'Completion recorded (external XP tracked by Olympus)');
                          setShowCourseDetails(false);
                        } else {
                          Alert.alert('Error', res.error || 'Failed to mark completed');
                        }
                      }}
                    >
                      <Text style={[styles.joinButtonText, { color: '#FFFFFF' }]}>Mark as Completed</Text>
                    </TouchableOpacity>
                  </View>
                )}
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
  missionsContainer: {
    gap: 16,
  },
  missionCard: {
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  missionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  missionTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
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
  missionDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  progressBar: {
    flex: 1,
    height: 8,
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
    minWidth: 40,
    textAlign: 'right',
  },
  achievementsContainer: {
    gap: 16,
  },
  achievementCard: {
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  achievementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  achievementIcon: {
    fontSize: 24,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rarityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  rarityText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  achievementDescription: {
    fontSize: 14,
    lineHeight: 20,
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
  certificatesContainer: {
    gap: 16,
  },
  providerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  providerButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  providerText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyCerts: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 14,
  },
  certCard: {
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  certHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  certTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  certProvider: {
    fontSize: 12,
    fontWeight: '600',
  },
  certLink: {
    fontSize: 12,
  },
  certActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});

export default LearningScreen;
