import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  FlatList,
  Switch,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import JobMarketService from '../services/JobMarketService';
import type { JobListing, JobSearchFilters } from '../services/JobMarketService';
import JobNotificationService from '../services/JobNotificationService';
import type { JobNotification } from '../services/JobNotificationService';

interface JobPlatform {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
  requiresAuth: boolean;
  authUrl?: string;
}

type WorkTab = 'jobs' | 'teams' | 'automate';

const WorkScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [activeTab, setActiveTab] = useState<WorkTab>('jobs');
  
  // Jobs tab state
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [showJobDetails, setShowJobDetails] = useState(false);
  const [jobService] = useState(() => JobMarketService.getInstance());
  const [notificationService] = useState(() => JobNotificationService.getInstance());
  const [aggregators, setAggregators] = useState<Record<string, number>>({});
  const [totalResults, setTotalResults] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [salaryMin, setSalaryMin] = useState<string>('');
  const [salaryMax, setSalaryMax] = useState<string>('');
  const [employmentType, setEmploymentType] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<JobNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>();
  
  // Teams tab state
  const [teams, setTeams] = useState<any[]>([]);
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  
  // Automate tab state
  const [automateSettings, setAutomateSettings] = useState({
    tax: { enabled: false, airdropsAsDonations: true, exposeWashTraders: true },
    voice: { enabled: false, autoTranscribe: true },
    documents: { enabled: false, autoProcess: true },
    email: { enabled: false, autoRespond: false, outOfOffice: false },
    content: { enabled: false, platforms: [] as string[] },
    trades: { enabled: false, strategies: [] as string[] },
    recurring: { enabled: false, payments: [] as any[] }
  });

  // Cursor Integration for Work Screen
  const handleCursorConnect = async () => {
    try {
      const OAuthService = require('../services/OAuthService').default;
      const oauthService = OAuthService.getInstance();
      const result = await oauthService.signInWithCursor();
      if (result.success) {
        Alert.alert('Success', 'Cursor connected! You can now code with AI assistance.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect Cursor');
    }
  };

  const platforms: JobPlatform[] = [
    { id: 'indeed', name: 'Indeed', icon: 'briefcase', enabled: true, requiresAuth: false },
    { id: 'linkedin', name: 'LinkedIn', icon: 'logo-linkedin', enabled: true, requiresAuth: true, authUrl: 'https://www.linkedin.com/oauth/v2/authorization' },
    { id: 'glassdoor', name: 'Glassdoor', icon: 'shield-checkmark', enabled: true, requiresAuth: false },
    { id: 'ziprecruiter', name: 'ZipRecruiter', icon: 'rocket', enabled: true, requiresAuth: false },
    { id: 'remoteok', name: 'RemoteOK', icon: 'laptop', enabled: true, requiresAuth: false },
    { id: 'monster', name: 'Monster', icon: 'search', enabled: true, requiresAuth: false },
    { id: 'careerbuilder', name: 'CareerBuilder', icon: 'briefcase', enabled: true, requiresAuth: false },
    { id: 'angel', name: 'AngelList', icon: 'rocket', enabled: true, requiresAuth: true },
    { id: 'stackoverflow', name: 'Stack Overflow', icon: 'code', enabled: true, requiresAuth: false },
    { id: 'github', name: 'GitHub Jobs', icon: 'logo-github', enabled: true, requiresAuth: false },
  ];

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      return;
    }

    setLoading(true);
    try {
      const filters: JobSearchFilters = {
        query: searchQuery,
        location: location || undefined,
        remote: remoteOnly || undefined,
        salaryMin: salaryMin ? parseFloat(salaryMin) : undefined,
        salaryMax: salaryMax ? parseFloat(salaryMax) : undefined,
        employmentType: employmentType.length > 0 ? employmentType : undefined,
        experienceLevel: experienceLevel.length > 0 ? experienceLevel : undefined,
        sortBy: 'relevance',
        sortOrder: 'desc',
        limit: 50
      };

      const result = await jobService.searchJobs(filters);
      setJobs(result.jobs);
      setAggregators(result.aggregators);
      setTotalResults(result.total);

      // Check for job notifications
      if (isAuthenticated && user) {
        const notificationResult = await notificationService.checkAndNotify(
          user.id || user.userId || 'current-user',
          result.jobs,
          userLocation
        );
        
        if (notificationResult.notified > 0) {
          // Reload notifications
          const updatedNotifications = notificationService.getNotifications(
            user.id || user.userId || 'current-user',
            true
          );
          setNotifications(updatedNotifications);
          
          // Show notification alert
          Alert.alert(
            'New Job Opportunities',
            `Found ${notificationResult.notified} job${notificationResult.notified > 1 ? 's' : ''} matching your preferences with higher pay!`,
            [
              { text: 'View Later', style: 'cancel' },
              { 
                text: 'View Now', 
                onPress: () => setShowNotifications(true) 
              }
            ]
          );
        }
      }
    } catch (error) {
      console.error('Error searching jobs:', error);
      Alert.alert('Error', 'Failed to search jobs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleJobClick = (job: JobListing) => {
    setSelectedJob(job);
    setShowJobDetails(true);
  };

  const handleApply = async (job: JobListing) => {
    if (job.application.url) {
      await Linking.openURL(job.application.url);
    }
  };

  const handlePlatformAuth = (platform: JobPlatform) => {
    if (platform.authUrl) {
      Linking.openURL(platform.authUrl);
    }
  };

  const employmentTypes = ['full-time', 'part-time', 'contract', 'internship', 'freelance'];
  const experienceLevels = ['entry', 'mid', 'senior', 'executive', 'intern'];

  const toggleEmploymentType = (type: string) => {
    setEmploymentType(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const toggleExperienceLevel = (level: string) => {
    setExperienceLevel(prev => 
      prev.includes(level) ? prev.filter(l => l !== level) : [...prev, level]
    );
  };

  const renderJobsTab = () => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>Find Work</Text>
            <Text style={styles.subtitle}>
              Search millions of jobs from Indeed, LinkedIn, and 8+ platforms
            </Text>
            <Text style={styles.tagline}>Aggregator acting as an index</Text>
          </View>
          {notifications.length > 0 && (
            <TouchableOpacity
              style={styles.notificationBadge}
              onPress={() => setShowNotifications(true)}
            >
              <Ionicons name="notifications" size={24} color="#3154A5" />
              <View style={styles.notificationCount}>
                <Text style={styles.notificationCountText}>{notifications.length}</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchRow}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Job title, keywords, or company"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
              />
            </View>
            <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Ionicons name="search" size={24} color="#fff" />
              )}
            </TouchableOpacity>
          </View>

          {/* Location and Remote Toggle */}
          <View style={styles.filterRow}>
            <View style={styles.locationInputContainer}>
              <Ionicons name="location" size={16} color="#6B7280" style={styles.filterIcon} />
              <TextInput
                style={styles.locationInput}
                placeholder="Location (e.g., 'Remote', 'New York, NY')"
                value={location}
                onChangeText={setLocation}
              />
            </View>
            <TouchableOpacity
              style={[styles.toggleButton, remoteOnly && styles.toggleButtonActive]}
              onPress={() => setRemoteOnly(!remoteOnly)}
            >
              <Ionicons name={remoteOnly ? 'checkmark-circle' : 'radio-button-off'} size={20} color={remoteOnly ? '#fff' : '#6B7280'} />
              <Text style={[styles.toggleText, remoteOnly && styles.toggleTextActive]}>Remote</Text>
            </TouchableOpacity>
          </View>

          {/* Filter Button */}
          <TouchableOpacity 
            style={styles.filtersButton}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Ionicons name="options" size={18} color="#3154A5" />
            <Text style={styles.filtersButtonText}>Filters</Text>
          </TouchableOpacity>
        </View>

        {/* Advanced Filters Modal */}
        <Modal
          visible={showFilters}
          transparent
          animationType="slide"
          onRequestClose={() => setShowFilters(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Advanced Filters</Text>
                <TouchableOpacity onPress={() => setShowFilters(false)}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                {/* Employment Type */}
                <Text style={styles.filterLabel}>Employment Type</Text>
                <View style={styles.chipContainer}>
                  {employmentTypes.map(type => (
                    <TouchableOpacity
                      key={type}
                      style={[styles.chip, employmentType.includes(type) && styles.chipActive]}
                      onPress={() => toggleEmploymentType(type)}
                    >
                      <Text style={[styles.chipText, employmentType.includes(type) && styles.chipTextActive]}>
                        {type.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Experience Level */}
                <Text style={styles.filterLabel}>Experience Level</Text>
                <View style={styles.chipContainer}>
                  {experienceLevels.map(level => (
                    <TouchableOpacity
                      key={level}
                      style={[styles.chip, experienceLevel.includes(level) && styles.chipActive]}
                      onPress={() => toggleExperienceLevel(level)}
                    >
                      <Text style={[styles.chipText, experienceLevel.includes(level) && styles.chipTextActive]}>
                        {level.replace(/\b\w/g, l => l.toUpperCase())}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Salary Range */}
                <Text style={styles.filterLabel}>Salary Range</Text>
                <View style={styles.salaryRow}>
                  <TextInput
                    style={styles.salaryInput}
                    placeholder="Min ($)"
                    value={salaryMin}
                    onChangeText={setSalaryMin}
                    keyboardType="numeric"
                  />
                  <Text style={styles.salaryDash}>-</Text>
                  <TextInput
                    style={styles.salaryInput}
                    placeholder="Max ($)"
                    value={salaryMax}
                    onChangeText={setSalaryMax}
                    keyboardType="numeric"
                  />
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={() => {
                    setEmploymentType([]);
                    setExperienceLevel([]);
                    setSalaryMin('');
                    setSalaryMax('');
                  }}
                >
                  <Text style={styles.clearButtonText}>Clear All</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() => {
                    setShowFilters(false);
                    handleSearch();
                  }}
                >
                  <Text style={styles.applyButtonText}>Apply Filters</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Aggregator Stats */}
        {totalResults > 0 && (
          <View style={styles.statsContainer}>
            <Text style={styles.statsText}>
              Found {totalResults.toLocaleString()} jobs across {Object.values(aggregators).filter(v => v > 0).length} platforms
            </Text>
            <View style={styles.platformBadges}>
              {Object.entries(aggregators)
                .filter(([_, count]) => count > 0)
                .map(([platform, count]) => (
                  <View key={platform} style={styles.platformBadge}>
                    <Text style={styles.platformBadgeText}>
                      {platform}: {count}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
        )}

        {/* Platform Connections */}
        <View style={styles.platformsSection}>
          <Text style={styles.sectionTitle}>Connected Platforms</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {platforms.map(platform => (
              <TouchableOpacity
                key={platform.id}
                style={styles.platformCard}
                onPress={() => platform.requiresAuth && platform.enabled && handlePlatformAuth(platform)}
              >
                <Ionicons 
                  name={platform.icon as any} 
                  size={24} 
                  color={platform.enabled ? '#3154A5' : '#9CA3AF'} 
                />
                <Text style={styles.platformName}>{platform.name}</Text>
                {platform.requiresAuth && (
                  <View style={styles.authBadge}>
                    <Text style={styles.authBadgeText}>OAuth</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Job Listings */}
        <View style={styles.jobsContainer}>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#3154A5" />
              <Text style={styles.loadingText}>Searching jobs...</Text>
            </View>
          )}

          {!loading && jobs.length === 0 && searchQuery && (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyText}>No jobs found</Text>
              <Text style={styles.emptySubtext}>Try adjusting your search criteria</Text>
            </View>
          )}

          {!loading && jobs.length === 0 && !searchQuery && (
            <View style={styles.emptyContainer}>
              <Ionicons name="briefcase-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyText}>Search for jobs</Text>
              <Text style={styles.emptySubtext}>Enter keywords to find opportunities</Text>
            </View>
          )}

          {jobs.map((job) => (
            <TouchableOpacity
              key={job.id}
              style={styles.jobCard}
              onPress={() => handleJobClick(job)}
            >
              <View style={styles.jobHeader}>
                <View style={styles.jobTitleContainer}>
                  <Text style={styles.jobTitle}>{job.title}</Text>
                  <View style={styles.providerBadge}>
                    <Text style={styles.providerBadgeText}>{job.provider}</Text>
                  </View>
                </View>
                {job.metadata.featured && (
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredText}>Featured</Text>
                  </View>
                )}
              </View>

              <Text style={styles.companyName}>{job.company}</Text>

              <View style={styles.jobDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="location" size={16} color="#6B7280" />
                  <Text style={styles.detailText}>
                    {job.location.remote ? 'Remote' : `${job.location.city}, ${job.location.state}`}
                  </Text>
                </View>
                {job.salary.min && (
                  <View style={styles.detailRow}>
                    <Ionicons name="cash" size={16} color="#6B7280" />
                    <Text style={styles.detailText}>
                      ${job.salary.min.toLocaleString()} - ${job.salary.max?.toLocaleString() || 'N/A'} {job.salary.currency}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.jobFooter}>
                <View style={styles.employmentTypeBadge}>
                  <Text style={styles.employmentTypeText}>{job.employment.type}</Text>
                </View>
                <View style={styles.experienceBadge}>
                  <Text style={styles.experienceText}>{job.employment.level}</Text>
                </View>
                <Text style={styles.jobAge}>
                  {job.metadata.lastUpdated}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      
      {/* Job Details Modal */}
      <Modal
        visible={showJobDetails}
        transparent
        animationType="slide"
        onRequestClose={() => setShowJobDetails(false)}
      >
        {selectedJob && (
          <SafeAreaView style={styles.modalOverlay}>
            <View style={styles.jobModalContainer}>
              <View style={styles.jobModalHeader}>
                <Text style={styles.jobModalTitle}>{selectedJob.title}</Text>
                <TouchableOpacity onPress={() => setShowJobDetails(false)}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.jobModalBody}>
                <Text style={styles.jobModalCompany}>{selectedJob.company}</Text>
                
                <View style={styles.jobModalDetails}>
                  <View style={styles.modalDetailRow}>
                    <Ionicons name="location" size={20} color="#6B7280" />
                    <Text style={styles.modalDetailText}>
                      {selectedJob.location.remote ? 'Remote' : `${selectedJob.location.city}, ${selectedJob.location.state}`}
                    </Text>
                  </View>
                  
                  {selectedJob.salary.min && (
                    <View style={styles.modalDetailRow}>
                      <Ionicons name="cash" size={20} color="#6B7280" />
                      <Text style={styles.modalDetailText}>
                        ${selectedJob.salary.min.toLocaleString()} - ${selectedJob.salary.max?.toLocaleString() || 'N/A'} {selectedJob.salary.currency}
                      </Text>
                    </View>
                  )}

                  <View style={styles.modalDetailRow}>
                    <Ionicons name="briefcase" size={20} color="#6B7280" />
                    <Text style={styles.modalDetailText}>{selectedJob.employment.type}</Text>
                  </View>

                  <View style={styles.modalDetailRow}>
                    <Ionicons name="person" size={20} color="#6B7280" />
                    <Text style={styles.modalDetailText}>{selectedJob.employment.level}</Text>
                  </View>
                </View>

                <Text style={styles.jobDescriptionTitle}>Description</Text>
                <Text style={styles.jobDescription}>{selectedJob.description}</Text>

                {selectedJob.requirements.skills.length > 0 && (
                  <>
                    <Text style={styles.jobDescriptionTitle}>Skills</Text>
                    <View style={styles.skillsContainer}>
                      {selectedJob.requirements.skills.map((skill, index) => (
                        <View key={index} style={styles.skillTag}>
                          <Text style={styles.skillText}>{skill}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}

                {selectedJob.benefits.length > 0 && (
                  <>
                    <Text style={styles.jobDescriptionTitle}>Benefits</Text>
                    {selectedJob.benefits.map((benefit, index) => (
                      <Text key={index} style={styles.benefitText}>• {benefit}</Text>
                    ))}
                  </>
                )}
              </ScrollView>

              <View style={styles.jobModalFooter}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowJobDetails(false)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() => {
                    handleApply(selectedJob);
                    setShowJobDetails(false);
                  }}
                >
                  <Text style={styles.applyButtonText}>Apply Now</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        )}
      </Modal>

      {/* Job Notifications Modal */}
      <Modal
        visible={showNotifications}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotifications(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Job Notifications</Text>
              <TouchableOpacity onPress={() => setShowNotifications(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {notifications.length === 0 ? (
                <View style={styles.emptyNotifications}>
                  <Ionicons name="notifications-outline" size={64} color="#D1D5DB" />
                  <Text style={styles.emptyNotificationsText}>No notifications</Text>
                  <Text style={styles.emptyNotificationsSubtext}>
                    We'll notify you when better jobs match your preferences
                  </Text>
                </View>
              ) : (
                notifications.map((notification) => (
                  <TouchableOpacity
                    key={notification.id}
                    style={styles.notificationItem}
                    onPress={() => {
                      setSelectedJob(notification.job);
                      setShowJobDetails(true);
                      setShowNotifications(false);
                      if (isAuthenticated && user) {
                        notificationService.markAsRead(
                          user.id || user.userId || 'current-user',
                          notification.id
                        );
                      }
                    }}
                  >
                    <View style={styles.notificationContent}>
                      <View style={styles.notificationHeader}>
                        <Text style={styles.notificationJobTitle}>{notification.job.title}</Text>
                        {!notification.read && <View style={styles.unreadDot} />}
                      </View>
                      <Text style={styles.notificationCompany}>{notification.job.company}</Text>
                      <View style={styles.notificationDetails}>
                        {notification.payDifference > 0 && (
                          <View style={styles.payBadge}>
                            <Ionicons name="trending-up" size={14} color="#10B981" />
                            <Text style={styles.payBadgeText}>
                              +{notification.payDifference.toFixed(0)}% pay
                            </Text>
                          </View>
                        )}
                        {notification.distance > 0 && (
                          <Text style={styles.distanceText}>
                            {notification.distance.toFixed(1)} km away
                          </Text>
                        )}
                        <Text style={styles.similarityText}>
                          {notification.similarityScore}% match
                        </Text>
                      </View>
                      <Text style={styles.notificationReason}>
                        {notification.reason === 'similar_role_higher_pay' && 'Similar role with higher pay'}
                        {notification.reason === 'same_location' && 'Same location'}
                        {notification.reason === 'preferred_category' && 'Matches your preferences'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.dismissButton}
                      onPress={() => {
                        if (isAuthenticated && user) {
                          notificationService.dismissNotification(
                            user.id || user.userId || 'current-user',
                            notification.id
                          );
                        }
                        setNotifications(notifications.filter(n => n.id !== notification.id));
                      }}
                    >
                      <Ionicons name="close" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );

  const renderTeamsTab = () => (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>Teams</Text>
        <Text style={styles.subtitle}>
          Create and manage work teams for collaboration and automation
        </Text>
      </View>
      
      <View style={styles.teamsContainer}>
        <TouchableOpacity
          style={styles.createTeamButton}
          onPress={() => setShowCreateTeam(true)}
        >
          <Ionicons name="add-circle" size={24} color="#3154A5" />
          <Text style={styles.createTeamText}>Create New Team</Text>
        </TouchableOpacity>

        {teams.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyText}>No teams yet</Text>
            <Text style={styles.emptySubtext}>Create a team to get started</Text>
          </View>
        ) : (
          teams.map((team) => (
            <TouchableOpacity key={team.id} style={styles.teamCard}>
              <View style={styles.teamHeader}>
                <Ionicons name="people" size={24} color="#3154A5" />
                <View style={styles.teamInfo}>
                  <Text style={styles.teamName}>{team.name}</Text>
                  <Text style={styles.teamDescription}>{team.description}</Text>
                </View>
              </View>
              <View style={styles.teamStats}>
                <Text style={styles.teamStat}>{team.memberCount} members</Text>
                <Text style={styles.teamStat}>•</Text>
                <Text style={styles.teamStat}>{team.automationCount} automations</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      <Modal
        visible={showCreateTeam}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateTeam(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Team</Text>
              <TouchableOpacity onPress={() => setShowCreateTeam(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.filterLabel}>Team Name</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter team name"
                placeholderTextColor="#9CA3AF"
              />
              <Text style={[styles.filterLabel, { marginTop: 16 }]}>Description</Text>
              <TextInput
                style={[styles.textInput, { minHeight: 80, textAlignVertical: 'top' }]}
                placeholder="What's this team for?"
                placeholderTextColor="#9CA3AF"
                multiline
              />
              <TouchableOpacity
                style={styles.applyButton}
                onPress={() => setShowCreateTeam(false)}
              >
                <Text style={styles.applyButtonText}>Create Team</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );

  const renderAutomateTab = () => (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>Automate</Text>
        <Text style={styles.subtitle}>
          Automate workflows, taxes, communications, and more
        </Text>
      </View>

      <View style={styles.automateContainer}>
        {/* Tax Sources */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="receipt-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Tax Sources</Text>
              <Text style={styles.automateSubtitle}>Automate tax categorization</Text>
            </View>
            <Switch
              value={automateSettings.tax.enabled}
              onValueChange={(val) => setAutomateSettings({
                ...automateSettings,
                tax: { ...automateSettings.tax, enabled: val }
              })}
            />
          </View>
          {automateSettings.tax.enabled && (
            <View style={styles.automateOptions}>
              <View style={styles.automateOption}>
                <Text style={styles.automateOptionLabel}>Airdrops as donations</Text>
                <Switch
                  value={automateSettings.tax.airdropsAsDonations}
                  onValueChange={(val) => setAutomateSettings({
                    ...automateSettings,
                    tax: { ...automateSettings.tax, airdropsAsDonations: val }
                  })}
                />
              </View>
              <View style={styles.automateOption}>
                <Text style={styles.automateOptionLabel}>Expose wash traders live</Text>
                <Switch
                  value={automateSettings.tax.exposeWashTraders}
                  onValueChange={(val) => setAutomateSettings({
                    ...automateSettings,
                    tax: { ...automateSettings.tax, exposeWashTraders: val }
                  })}
                />
              </View>
            </View>
          )}
        </View>

        {/* Voice Calls */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="call-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Voice Calls</Text>
              <Text style={styles.automateSubtitle}>Auto-transcribe and analyze</Text>
            </View>
            <Switch
              value={automateSettings.voice.enabled}
              onValueChange={(val) => setAutomateSettings({
                ...automateSettings,
                voice: { ...automateSettings.voice, enabled: val }
              })}
            />
          </View>
        </View>

        {/* Documents */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="document-text-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Documents</Text>
              <Text style={styles.automateSubtitle}>Auto-process and organize</Text>
            </View>
            <Switch
              value={automateSettings.documents.enabled}
              onValueChange={(val) => setAutomateSettings({
                ...automateSettings,
                documents: { ...automateSettings.documents, enabled: val }
              })}
            />
          </View>
        </View>

        {/* Email/Message Responses */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="mail-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Email/Message Responses</Text>
              <Text style={styles.automateSubtitle}>AI-powered auto responses</Text>
            </View>
            <Switch
              value={automateSettings.email.enabled}
              onValueChange={(val) => setAutomateSettings({
                ...automateSettings,
                email: { ...automateSettings.email, enabled: val }
              })}
            />
          </View>
          {automateSettings.email.enabled && (
            <View style={styles.automateOptions}>
              <View style={styles.automateOption}>
                <Text style={styles.automateOptionLabel}>Auto-respond</Text>
                <Switch
                  value={automateSettings.email.autoRespond}
                  onValueChange={(val) => setAutomateSettings({
                    ...automateSettings,
                    email: { ...automateSettings.email, autoRespond: val }
                  })}
                />
              </View>
              <View style={styles.automateOption}>
                <Text style={styles.automateOptionLabel}>Out of office hours</Text>
                <Switch
                  value={automateSettings.email.outOfOffice}
                  onValueChange={(val) => setAutomateSettings({
                    ...automateSettings,
                    email: { ...automateSettings.email, outOfOffice: val }
                  })}
                />
              </View>
            </View>
          )}
        </View>

        {/* Content Posts */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="share-social-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Content Posts</Text>
              <Text style={styles.automateSubtitle}>Schedule and auto-post content</Text>
            </View>
            <Switch
              value={automateSettings.content.enabled}
              onValueChange={(val) => setAutomateSettings({
                ...automateSettings,
                content: { ...automateSettings.content, enabled: val }
              })}
            />
          </View>
          {automateSettings.content.enabled && (
            <View style={styles.automateOptions}>
              <Text style={styles.filterLabel}>Platforms</Text>
              <View style={styles.chipContainer}>
                {['X (Twitter)', 'Reddit', 'Telegram'].map(platform => (
                  <TouchableOpacity
                    key={platform}
                    style={[
                      styles.chip,
                      automateSettings.content.platforms.includes(platform) && styles.chipActive
                    ]}
                    onPress={() => {
                      const platforms = automateSettings.content.platforms;
                      setAutomateSettings({
                        ...automateSettings,
                        content: {
                          ...automateSettings.content,
                          platforms: platforms.includes(platform)
                            ? platforms.filter(p => p !== platform)
                            : [...platforms, platform]
                        }
                      });
                    }}
                  >
                    <Text style={[
                      styles.chipText,
                      automateSettings.content.platforms.includes(platform) && styles.chipTextActive
                    ]}>
                      {platform}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Automated Trades */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="swap-horizontal-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Automated Trades (Agentic T)</Text>
              <Text style={styles.automateSubtitle}>AI-powered trading strategies</Text>
            </View>
            <Switch
              value={automateSettings.trades.enabled}
              onValueChange={(val) => setAutomateSettings({
                ...automateSettings,
                trades: { ...automateSettings.trades, enabled: val }
              })}
            />
          </View>
        </View>

        {/* Recurring Payments */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="repeat-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Recurring Payments</Text>
              <Text style={styles.automateSubtitle}>ADA/ERG scheduled payouts</Text>
            </View>
            <Switch
              value={automateSettings.recurring.enabled}
              onValueChange={(val) => setAutomateSettings({
                ...automateSettings,
                recurring: { ...automateSettings.recurring, enabled: val }
              })}
            />
          </View>
          {automateSettings.recurring.enabled && (
            <View style={styles.automateOptions}>
              <Text style={styles.automateSubtitle}>
                Set up recurring ADA/ERG payments to wallets on selected dates
              </Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => Alert.alert('Coming Soon', 'Recurring payment setup')}
              >
                <Ionicons name="add" size={20} color="#3154A5" />
                <Text style={styles.addButtonText}>Add Recurring Payment</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Recurring Buys */}
        <View style={styles.automateCard}>
          <View style={styles.automateCardHeader}>
            <Ionicons name="wallet-outline" size={24} color="#3154A5" />
            <View style={styles.automateCardTitle}>
              <Text style={styles.automateTitle}>Recurring Buys</Text>
              <Text style={styles.automateSubtitle}>Via Ramp & Transak</Text>
            </View>
            <Switch
              value={false}
              onValueChange={() => Alert.alert('Integration', 'Ramp and Transak integration')}
            />
          </View>
        </View>
      </View>
    </>
  );

  const tabs = [
    { id: 'jobs' as WorkTab, label: 'Jobs', icon: 'briefcase-outline' },
    { id: 'teams' as WorkTab, label: 'Teams', icon: 'people-outline' },
    { id: 'automate' as WorkTab, label: 'Automate', icon: 'flash-outline' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader 
        userPYBalance={1250.75} 
        showSettings={isAuthenticated}
      />
      
      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.tab,
              activeTab === tab.id && styles.activeTab
            ]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons 
              name={tab.icon as any} 
              size={20} 
              color={activeTab === tab.id ? '#3154A5' : '#6B7280'} 
            />
            <Text style={[
              styles.tabLabel,
              activeTab === tab.id && styles.activeTabLabel
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content}>
        {activeTab === 'jobs' && renderJobsTab()}
        {activeTab === 'teams' && renderTeamsTab()}
        {activeTab === 'automate' && renderAutomateTab()}
      </ScrollView>

      {/* Job Details Modal - shared across tabs */}
      <Modal
        visible={showJobDetails}
        transparent
        animationType="slide"
        onRequestClose={() => setShowJobDetails(false)}
      >
        {selectedJob && (
          <SafeAreaView style={styles.modalOverlay}>
            <View style={styles.jobModalContainer}>
              <View style={styles.jobModalHeader}>
                <Text style={styles.jobModalTitle}>{selectedJob.title}</Text>
                <TouchableOpacity onPress={() => setShowJobDetails(false)}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.jobModalBody}>
                <Text style={styles.jobModalCompany}>{selectedJob.company}</Text>
                
                <View style={styles.jobModalDetails}>
                  <View style={styles.modalDetailRow}>
                    <Ionicons name="location" size={20} color="#6B7280" />
                    <Text style={styles.modalDetailText}>
                      {selectedJob.location.remote ? 'Remote' : `${selectedJob.location.city}, ${selectedJob.location.state}`}
                    </Text>
                  </View>
                  
                  {selectedJob.salary.min && (
                    <View style={styles.modalDetailRow}>
                      <Ionicons name="cash" size={20} color="#6B7280" />
                      <Text style={styles.modalDetailText}>
                        ${selectedJob.salary.min.toLocaleString()} - ${selectedJob.salary.max?.toLocaleString() || 'N/A'} {selectedJob.salary.currency}
                      </Text>
                    </View>
                  )}

                  <View style={styles.modalDetailRow}>
                    <Ionicons name="briefcase" size={20} color="#6B7280" />
                    <Text style={styles.modalDetailText}>{selectedJob.employment.type}</Text>
                  </View>

                  <View style={styles.modalDetailRow}>
                    <Ionicons name="person" size={20} color="#6B7280" />
                    <Text style={styles.modalDetailText}>{selectedJob.employment.level}</Text>
                  </View>
                </View>

                <Text style={styles.jobDescriptionTitle}>Description</Text>
                <Text style={styles.jobDescription}>{selectedJob.description}</Text>

                {selectedJob.requirements.skills.length > 0 && (
                  <>
                    <Text style={styles.jobDescriptionTitle}>Skills</Text>
                    <View style={styles.skillsContainer}>
                      {selectedJob.requirements.skills.map((skill, index) => (
                        <View key={index} style={styles.skillTag}>
                          <Text style={styles.skillText}>{skill}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}

                {selectedJob.benefits.length > 0 && (
                  <>
                    <Text style={styles.jobDescriptionTitle}>Benefits</Text>
                    {selectedJob.benefits.map((benefit, index) => (
                      <Text key={index} style={styles.benefitText}>• {benefit}</Text>
                    ))}
                  </>
                )}
              </ScrollView>

              <View style={styles.jobModalFooter}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowJobDetails(false)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() => {
                    handleApply(selectedJob);
                    setShowJobDetails(false);
                  }}
                >
                  <Text style={styles.applyButtonText}>Apply Now</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  tagline: {
    fontSize: 12,
    color: '#3154A5',
    marginTop: 4,
    fontWeight: '600',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#fff',
  },
  searchRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  searchButton: {
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  locationInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  filterIcon: {
    marginRight: 8,
  },
  locationInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  toggleButtonActive: {
    backgroundColor: '#3154A5',
  },
  toggleText: {
    color: '#6B7280',
    marginLeft: 6,
    fontSize: 14,
  },
  toggleTextActive: {
    color: '#fff',
  },
  filtersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  filtersButtonText: {
    color: '#3154A5',
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    padding: 16,
    backgroundColor: '#EFF6FF',
    marginHorizontal: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  statsText: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '600',
    marginBottom: 8,
  },
  platformBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  platformBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  platformBadgeText: {
    fontSize: 11,
    color: '#1E3A8A',
    fontWeight: '500',
  },
  platformsSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  platformCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    width: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  platformName: {
    fontSize: 12,
    color: '#111827',
    marginTop: 8,
    textAlign: 'center',
  },
  authBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  authBadgeText: {
    fontSize: 9,
    color: '#92400E',
    fontWeight: '600',
  },
  jobsContainer: {
    padding: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  jobCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  jobTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginRight: 8,
  },
  providerBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  providerBadgeText: {
    fontSize: 10,
    color: '#92400E',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  featuredBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  featuredText: {
    fontSize: 11,
    color: '#991B1B',
    fontWeight: '600',
  },
  companyName: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 12,
  },
  jobDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  jobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  employmentTypeBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  employmentTypeText: {
    fontSize: 11,
    color: '#1E3A8A',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  experienceBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  experienceText: {
    fontSize: 11,
    color: '#7C3AED',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  jobAge: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalBody: {
    padding: 20,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginTop: 20,
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  chipActive: {
    backgroundColor: '#3154A5',
  },
  chipText: {
    fontSize: 14,
    color: '#6B7280',
  },
  chipTextActive: {
    color: '#fff',
  },
  salaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  salaryInput: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    fontSize: 14,
    color: '#111827',
  },
  salaryDash: {
    marginHorizontal: 12,
    color: '#6B7280',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  clearButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '600',
  },
  applyButton: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  applyButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  jobModalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flex: 1,
    maxHeight: '90%',
  },
  jobModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  jobModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  jobModalBody: {
    padding: 20,
  },
  jobModalCompany: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 16,
  },
  jobModalDetails: {
    marginBottom: 24,
  },
  modalDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalDetailText: {
    fontSize: 14,
    color: '#111827',
    marginLeft: 12,
  },
  jobDescriptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 24,
    marginBottom: 12,
  },
  jobDescription: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillTag: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  skillText: {
    fontSize: 12,
    color: '#1E3A8A',
    fontWeight: '600',
  },
  benefitText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
  },
  jobModalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  closeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 6,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  tabLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  activeTabLabel: {
    color: '#3154A5',
    fontWeight: '600',
  },
  teamsContainer: {
    padding: 16,
  },
  createTeamButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  createTeamText: {
    fontSize: 16,
    color: '#3154A5',
    fontWeight: '600',
  },
  teamCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  teamDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  teamStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  teamStat: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  textInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
    marginTop: 8,
  },
  automateContainer: {
    padding: 16,
  },
  automateCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  automateCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  automateCardTitle: {
    flex: 1,
  },
  automateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  automateSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  automateOptions: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  automateOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  automateOptionLabel: {
    fontSize: 14,
    color: '#111827',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  addButtonText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '600',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTextContainer: {
    flex: 1,
  },
  notificationBadge: {
    position: 'relative',
    padding: 8,
  },
  notificationCount: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationCountText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  notificationItem: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  notificationJobTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3154A5',
    marginLeft: 8,
  },
  notificationCompany: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  notificationDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  payBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  payBadgeText: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
  },
  distanceText: {
    fontSize: 12,
    color: '#6B7280',
  },
  similarityText: {
    fontSize: 12,
    color: '#3154A5',
    fontWeight: '600',
  },
  notificationReason: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  dismissButton: {
    padding: 4,
    marginLeft: 8,
  },
  emptyNotifications: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyNotificationsText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyNotificationsSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default WorkScreen;

