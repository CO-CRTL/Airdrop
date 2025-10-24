import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppHeader from '../components/AppHeader';
import UnifiedMarketplaceCard from '../components/market/UnifiedMarketplaceCard';
import DevelopmentPlatformService, { type UnifiedService, type ServiceSearchFilters } from '../services/DevelopmentPlatformService';
import JobMarketService, { type JobListing, type JobSearchFilters } from '../services/JobMarketService';
import UnifiedCloudService from '../services/UnifiedCloudService';
import AzureCloudService from '../services/AzureCloudService';
import SupabaseService from '../services/SupabaseService';
import type { MarketplaceItem } from '../services/UnifiedMarketplaceService';

const DeveloperScreen: React.FC = () => {
  const [services, setServices] = useState<UnifiedService[]>([]);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activePlatform, setActivePlatform] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'services' | 'jobs' | 'cloud'>('services');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popularity' | 'recent' | 'rating' | 'price'>('popularity');
  const [cloudServices, setCloudServices] = useState<any[]>([]);
  const [cloudProviders, setCloudProviders] = useState<any[]>([]);
  const [supabaseProjects, setSupabaseProjects] = useState<any[]>([]);

  const serviceCategories = [
    { id: 'all', name: 'All', icon: 'grid-outline' },
    { id: 'repositories', name: 'Repositories', icon: 'code-slash' },
    { id: 'packages', name: 'Packages', icon: 'cube' },
    { id: 'containers', name: 'Containers', icon: 'layers' },
    { id: 'saas', name: 'SaaS', icon: 'cloud' },
    { id: 'infrastructure', name: 'Infrastructure', icon: 'server' },
    { id: 'ci_cd', name: 'CI/CD', icon: 'git-branch' },
    { id: 'monitoring', name: 'Monitoring', icon: 'analytics' }
  ];

  const jobCategories = [
    { id: 'all', name: 'All Jobs', icon: 'briefcase-outline' },
    { id: 'frontend', name: 'Frontend', icon: 'desktop-outline' },
    { id: 'backend', name: 'Backend', icon: 'server-outline' },
    { id: 'fullstack', name: 'Full Stack', icon: 'layers-outline' },
    { id: 'mobile', name: 'Mobile', icon: 'phone-portrait-outline' },
    { id: 'devops', name: 'DevOps', icon: 'settings-outline' },
    { id: 'data', name: 'Data Science', icon: 'analytics-outline' },
    { id: 'ai', name: 'AI/ML', icon: 'brain-outline' },
    { id: 'security', name: 'Security', icon: 'shield-outline' },
    { id: 'blockchain', name: 'Blockchain', icon: 'link-outline' }
  ];

  const platforms = [
    { id: 'all', name: 'All Platforms', icon: 'globe-outline' },
    { id: 'github', name: 'GitHub', icon: 'logo-github' },
    { id: 'gitlab', name: 'GitLab', icon: 'git-branch' },
    { id: 'bitbucket', name: 'Bitbucket', icon: 'logo-bitbucket' },
    { id: 'npm', name: 'NPM', icon: 'logo-npm' },
    { id: 'pypi', name: 'PyPI', icon: 'logo-python' },
    { id: 'dockerhub', name: 'Docker Hub', icon: 'logo-docker' },
    { id: 'aws_marketplace', name: 'AWS', icon: 'logo-aws' },
    { id: 'azure_marketplace', name: 'Azure', icon: 'logo-microsoft' },
    { id: 'gcp_marketplace', name: 'GCP', icon: 'logo-google' }
  ];

  useEffect(() => {
    if (activeTab === 'services') {
      loadServices();
    } else if (activeTab === 'jobs') {
      loadJobs();
    } else if (activeTab === 'cloud') {
      loadCloudServices();
    }
  }, [activeTab, activeCategory, activePlatform, searchQuery, sortBy]);

  const loadServices = async () => {
    try {
      setLoading(true);
      const devService = DevelopmentPlatformService.getInstance();
      
      const filters: ServiceSearchFilters = {
        query: searchQuery || undefined,
        category: activeCategory !== 'all' ? activeCategory : undefined,
        platform: activePlatform !== 'all' ? activePlatform : undefined,
        sortBy,
        sortOrder: 'desc',
        limit: 50
      };

      const result = await devService.searchServices(filters);
      setServices(result.services);
    } catch (error) {
      console.error('Error loading developer services:', error);
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  const loadJobs = async () => {
    try {
      setLoading(true);
      const jobService = JobMarketService.getInstance();
      
      const filters: JobSearchFilters = {
        query: searchQuery || undefined,
        skills: activeCategory !== 'all' ? [activeCategory] : undefined,
        sortBy: sortBy === 'recent' ? 'date' : sortBy === 'rating' ? 'popularity' : 'relevance',
        sortOrder: 'desc',
        limit: 50
      };

      const result = await jobService.searchJobs(filters);
      setJobs(result.jobs);
    } catch (error) {
      console.error('Error loading jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCloudServices = async () => {
    try {
      setLoading(true);
      
      // Load unified cloud services
      const unifiedCloudService = UnifiedCloudService.getInstance();
      const cloudServicesData = unifiedCloudService.getServices();
      setCloudServices(cloudServicesData);
      
      // Load cloud providers
      const cloudProvidersData = unifiedCloudService.getProviders();
      setCloudProviders(cloudProvidersData);
      
      // Load Supabase projects (integrated with cloud services)
      const supabaseService = SupabaseService.getInstance();
      const supabaseProjectsData = supabaseService.getProjects();
      setSupabaseProjects(supabaseProjectsData);
      
      // Add Supabase as a cloud provider
      const supabaseProvider = {
        id: 'supabase',
        name: 'Supabase',
        provider: 'supabase' as const,
        category: 'database' as const,
        description: 'Open source Firebase alternative with PostgreSQL',
        icon: '🟢',
        color: '#3ECF8E',
        enabled: true,
        apiEndpoint: 'https://api.supabase.com',
        documentation: 'https://docs.supabase.com/',
        features: ['PostgreSQL', 'Real-time', 'Auth', 'Storage', 'Edge Functions'],
        supportedRegions: ['Global'],
        pricing: {
          tier: 'free',
          cost: 'Free tier available',
          features: ['500MB database', '2GB bandwidth', '50MB file storage']
        }
      };
      
      // Add Supabase to cloud services
      setCloudServices(prev => [...prev, supabaseProvider]);
      
      // Add Itch.io as a developer platform
      const itchProvider = {
        id: 'itch',
        name: 'Itch.io',
        provider: 'itch' as const,
        category: 'marketplace' as const,
        description: 'Indie game marketplace and development platform',
        icon: '🎮',
        color: '#FA5C5C',
        enabled: true,
        apiEndpoint: 'https://itch.io/api/1',
        documentation: 'https://itch.io/docs/api',
        features: ['Game Publishing', 'Revenue Sharing', 'Game Jams', 'Community', 'Analytics'],
        supportedRegions: ['Global'],
        pricing: {
          tier: 'revenue-share',
          cost: '10% revenue share',
          features: ['Unlimited uploads', 'Custom pages', 'Analytics', 'Community features']
        }
      };
      
      // Add Itch.io to cloud services
      setCloudServices(prev => [...prev, itchProvider]);
      
    } catch (error) {
      console.error('Error loading cloud services:', error);
      setCloudServices([]);
      setCloudProviders([]);
      setSupabaseProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePressService = (service: MarketplaceItem) => {
    // Navigate to service details or open external link
    console.log('Pressed service:', service);
  };

  const handlePressJob = (job: JobListing) => {
    // Navigate to job details or open application URL
    console.log('Pressed job:', job);
    if (job.application.url) {
      // Open job application URL
    }
  };

  const handleToggleFavorite = (serviceId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(serviceId)) {
        newFavorites.delete(serviceId);
      } else {
        newFavorites.add(serviceId);
      }
      return newFavorites;
    });
  };

  const renderService = ({ item }: { item: UnifiedService }) => (
    <UnifiedMarketplaceCard
      item={item}
      onPress={handlePressService}
      onFavorite={handleToggleFavorite}
      isFavorite={favorites.has(item.id)}
    />
  );

  const renderJob = ({ item }: { item: JobListing }) => (
    <TouchableOpacity
      style={styles.jobCard}
      onPress={() => handlePressJob(item)}
    >
      <View style={styles.jobHeader}>
        <View style={styles.jobTitleContainer}>
          <Text style={styles.jobTitle}>{item.title}</Text>
          <Text style={styles.jobCompany}>{item.company}</Text>
        </View>
        <View style={styles.jobMeta}>
          <Text style={styles.jobLocation}>
            {item.location.city}, {item.location.state}
          </Text>
          {item.location.remote && (
            <View style={styles.remoteBadge}>
              <Text style={styles.remoteText}>Remote</Text>
            </View>
          )}
        </View>
      </View>
      
      <Text style={styles.jobDescription} numberOfLines={2}>
        {item.description}
      </Text>
      
      <View style={styles.jobFooter}>
        <View style={styles.jobDetails}>
          <Text style={styles.jobType}>{item.employment.type}</Text>
          <Text style={styles.jobLevel}>{item.employment.level}</Text>
          {item.salary.min && (
            <Text style={styles.jobSalary}>
              ${item.salary.min.toLocaleString()}
              {item.salary.max && ` - $${item.salary.max.toLocaleString()}`}
            </Text>
          )}
        </View>
        <View style={styles.jobActions}>
          <TouchableOpacity style={styles.favoriteButton}>
            <Ionicons 
              name={favorites.has(item.id) ? 'heart' : 'heart-outline'} 
              size={20} 
              color={favorites.has(item.id) ? '#EF4444' : '#6B7280'} 
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.applyButton}>
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderCloudService = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.cloudServiceCard}
      onPress={() => console.log('Pressed cloud service:', item)}
    >
      <View style={styles.cloudServiceHeader}>
        <View style={[styles.cloudServiceIcon, { backgroundColor: item.color }]}>
          <Ionicons name={item.icon as any} size={24} color="#FFFFFF" />
        </View>
        <View style={styles.cloudServiceInfo}>
          <Text style={styles.cloudServiceName}>{item.name}</Text>
          <Text style={styles.cloudServiceDescription}>{item.description}</Text>
        </View>
        <View style={styles.cloudServiceProvider}>
          <Text style={styles.cloudServiceProviderText}>{item.provider.toUpperCase()}</Text>
        </View>
      </View>
      
      <View style={styles.cloudServiceDetails}>
        <View style={styles.cloudServiceDetailRow}>
          <Text style={styles.cloudServiceDetailLabel}>Category:</Text>
          <Text style={styles.cloudServiceDetailValue}>{item.category}</Text>
        </View>
        <View style={styles.cloudServiceDetailRow}>
          <Text style={styles.cloudServiceDetailLabel}>Pricing:</Text>
          <Text style={styles.cloudServiceDetailValue}>{item.pricing.cost}</Text>
        </View>
        <View style={styles.cloudServiceDetailRow}>
          <Text style={styles.cloudServiceDetailLabel}>Regions:</Text>
          <Text style={styles.cloudServiceDetailValue}>{item.supportedRegions.length} regions</Text>
        </View>
      </View>
      
      <View style={styles.cloudServiceFeatures}>
        {item.features.slice(0, 3).map((feature: string, index: number) => (
          <View key={index} style={styles.cloudServiceFeatureTag}>
            <Text style={styles.cloudServiceFeatureText}>{feature}</Text>
          </View>
        ))}
        {item.features.length > 3 && (
          <View style={styles.cloudServiceFeatureTag}>
            <Text style={styles.cloudServiceFeatureText}>+{item.features.length - 3} more</Text>
          </View>
        )}
      </View>
      
      <View style={styles.cloudServiceActions}>
        <TouchableOpacity style={styles.cloudServiceButton}>
          <Text style={styles.cloudServiceButtonText}>Deploy</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cloudServiceButtonSecondary}>
          <Text style={styles.cloudServiceButtonTextSecondary}>Learn More</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderCategoryFilter = () => {
    const categories = activeTab === 'services' ? serviceCategories : jobCategories;
    
    return (
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {categories.map((category) => (
        <TouchableOpacity 
          key={category.id}
          style={[
            styles.filterButton,
            activeCategory === category.id && styles.filterButtonActive
          ]}
          onPress={() => setActiveCategory(category.id)}
        >
          <Ionicons 
            name={category.icon as any} 
            size={16} 
            color={activeCategory === category.id ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[
            styles.filterButtonText,
            activeCategory === category.id && styles.filterButtonTextActive
          ]}>
            {category.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderPlatformFilter = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.filterContainer}
      contentContainerStyle={styles.filterContent}
    >
      {platforms.map((platform) => (
        <TouchableOpacity 
          key={platform.id}
          style={[
            styles.filterButton,
            activePlatform === platform.id && styles.filterButtonActive
          ]}
          onPress={() => setActivePlatform(platform.id)}
        >
          <Ionicons 
            name={platform.icon as any} 
            size={16} 
            color={activePlatform === platform.id ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[
            styles.filterButtonText,
            activePlatform === platform.id && styles.filterButtonTextActive
          ]}>
            {platform.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderSortOptions = () => (
    <View style={styles.sortContainer}>
      <Text style={styles.sortLabel}>Sort by:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {[
          { key: 'popularity', label: 'Popularity' },
          { key: 'recent', label: 'Recent' },
          { key: 'rating', label: 'Rating' },
          { key: 'price', label: 'Price' }
        ].map((option) => (
          <TouchableOpacity
            key={option.key}
            style={[
              styles.sortButton,
              sortBy === option.key && styles.sortButtonActive
            ]}
            onPress={() => setSortBy(option.key as any)}
          >
            <Text style={[
              styles.sortButtonText,
              sortBy === option.key && styles.sortButtonTextActive
            ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Developer" />
      
      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'services' && styles.tabButtonActive]}
          onPress={() => setActiveTab('services')}
        >
          <Ionicons 
            name={activeTab === 'services' ? 'code-slash' : 'code-slash-outline'} 
            size={20} 
            color={activeTab === 'services' ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[
            styles.tabButtonText,
            activeTab === 'services' && styles.tabButtonTextActive
          ]}>
            Services
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'jobs' && styles.tabButtonActive]}
          onPress={() => setActiveTab('jobs')}
        >
          <Ionicons 
            name={activeTab === 'jobs' ? 'briefcase' : 'briefcase-outline'} 
            size={20} 
            color={activeTab === 'jobs' ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[
            styles.tabButtonText,
            activeTab === 'jobs' && styles.tabButtonTextActive
          ]}>
            Jobs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'cloud' && styles.tabButtonActive]}
          onPress={() => setActiveTab('cloud')}
        >
          <Ionicons 
            name={activeTab === 'cloud' ? 'cloud' : 'cloud-outline'} 
            size={20} 
            color={activeTab === 'cloud' ? '#FFFFFF' : '#6B7280'} 
          />
          <Text style={[
            styles.tabButtonText,
            activeTab === 'cloud' && styles.tabButtonTextActive
          ]}>
            Cloud
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search-outline" size={20} color="#6B7280" />
          <Text style={styles.searchInput}>
            {searchQuery || (activeTab === 'services' 
              ? 'Search developer tools, packages, repositories...' 
              : 'Search jobs, companies, skills...')}
          </Text>
        </View>
        <TouchableOpacity style={styles.searchButton}>
          <Ionicons name="search" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Category Filter */}
      {renderCategoryFilter()}

      {/* Platform Filter */}
      {renderPlatformFilter()}

      {/* Sort Options */}
      {renderSortOptions()}

      {/* Services/Jobs/Cloud List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
          <Text style={styles.loadingText}>
            Loading {activeTab === 'services' ? 'developer tools' : activeTab === 'jobs' ? 'jobs' : 'cloud services'}...
          </Text>
        </View>
      ) : (activeTab === 'services' ? services : activeTab === 'jobs' ? jobs : cloudServices).length > 0 ? (
        <FlatList
          data={activeTab === 'services' ? services : activeTab === 'jobs' ? jobs : cloudServices}
          renderItem={activeTab === 'services' ? renderService : activeTab === 'jobs' ? renderJob : renderCloudService}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
          refreshing={loading}
          onRefresh={activeTab === 'services' ? loadServices : activeTab === 'jobs' ? loadJobs : loadCloudServices}
        />
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons 
            name={activeTab === 'services' ? 'code-slash' : activeTab === 'jobs' ? 'briefcase' : 'cloud'} 
            size={64} 
            color="#D1D5DB" 
          />
          <Text style={styles.emptyTitle}>
            No {activeTab === 'services' ? 'developer tools' : activeTab === 'jobs' ? 'jobs' : 'cloud services'} found
          </Text>
          <Text style={styles.emptySubtitle}>
            Try adjusting your filters or search terms
          </Text>
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={activeTab === 'services' ? loadServices : activeTab === 'jobs' ? loadJobs : loadCloudServices}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  tabButtonActive: {
    backgroundColor: '#3154A5',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
  },
  jobCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  jobTitleContainer: {
    flex: 1,
    marginRight: 12,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  jobCompany: {
    fontSize: 14,
    color: '#6B7280',
  },
  jobMeta: {
    alignItems: 'flex-end',
  },
  jobLocation: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  remoteBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  remoteText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  jobDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jobDetails: {
    flex: 1,
  },
  jobType: {
    fontSize: 12,
    color: '#3154A5',
    fontWeight: '500',
    marginBottom: 2,
  },
  jobLevel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  jobSalary: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
  },
  jobActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  favoriteButton: {
    padding: 8,
    marginRight: 8,
  },
  applyButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 8,
  },
  searchButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 6,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginRight: 12,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  sortButtonActive: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#3154A5',
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  sortButtonTextActive: {
    color: '#3154A5',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Cloud Service Styles
  cloudServiceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cloudServiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cloudServiceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cloudServiceInfo: {
    flex: 1,
  },
  cloudServiceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  cloudServiceDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  cloudServiceProvider: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  cloudServiceProviderText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  cloudServiceDetails: {
    marginBottom: 12,
  },
  cloudServiceDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cloudServiceDetailLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  cloudServiceDetailValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  cloudServiceFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  },
  cloudServiceFeatureTag: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  cloudServiceFeatureText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#3154A5',
  },
  cloudServiceActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  cloudServiceButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cloudServiceButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  cloudServiceButtonSecondary: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3154A5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cloudServiceButtonTextSecondary: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default DeveloperScreen;