import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Linking,
  Modal,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import FundingService from '../services/FundingService';
import type { FundingOpportunity, FundingSearchFilters, TreasuryContribution } from '../services/FundingService';

const FundingScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [opportunities, setOpportunities] = useState<FundingOpportunity[]>([]);
  const [selectedOpportunity, setSelectedOpportunity] = useState<FundingOpportunity | null>(null);
  const [showOpportunityDetails, setShowOpportunityDetails] = useState(false);
  const [fundingService] = useState(() => FundingService.getInstance());
  const [providers, setProviders] = useState<Record<string, number>>({});
  const [totalResults, setTotalResults] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [treasuryContributions, setTreasuryContributions] = useState<TreasuryContribution[]>([]);
  
  // Load treasury contributions on mount
  useEffect(() => {
    loadTreasuryContributions();
  }, []);

  const loadTreasuryContributions = async () => {
    try {
      const contributions = await fundingService.getTreasuryContributions();
      setTreasuryContributions(contributions);
    } catch (error) {
      console.error('Error loading treasury contributions:', error);
    }
  };

  const categories = [
    { id: 'job', name: 'Job' },
    { id: 'grant', name: 'Grant' },
    { id: 'seed', name: 'Seed Funding' },
    { id: 'series-a', name: 'Series A' },
    { id: 'catalyst', name: 'Catalyst' }
  ];

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      return;
    }

    setLoading(true);
    try {
      const filters: FundingSearchFilters = {
        query: searchQuery,
        location: location || undefined,
        remote: remoteOnly || undefined,
        category: categoryFilter.length > 0 ? categoryFilter : undefined,
        minAmount: minAmount ? parseFloat(minAmount) : undefined,
        maxAmount: maxAmount ? parseFloat(maxAmount) : undefined,
        sortBy: 'relevance',
        sortOrder: 'desc',
        limit: 50
      };

      const result = await fundingService.searchFunding(filters);
      setOpportunities(result.opportunities);
      setProviders(result.providers);
      setTotalResults(result.total);
    } catch (error) {
      console.error('Error searching funding:', error);
      Alert.alert('Error', 'Failed to search funding opportunities. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpportunityClick = (opportunity: FundingOpportunity) => {
    setSelectedOpportunity(opportunity);
    setShowOpportunityDetails(true);
  };

  const handleApply = async (opportunity: FundingOpportunity) => {
    if (opportunity.application.url) {
      await Linking.openURL(opportunity.application.url);
    }
  };

  const toggleCategory = (categoryId: string) => {
    setCategoryFilter(prev => 
      prev.includes(categoryId) ? prev.filter(id => id !== categoryId) : [...prev, categoryId]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader 
        userPYBalance={1250.75} 
        showSettings={isAuthenticated}
      />
      <ScrollView style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Find Funding</Text>
          <Text style={styles.subtitle}>
            Grants, jobs, and funding from AngelList, Stack Overflow, Catalyst & more
          </Text>
          <Text style={styles.tagline}>Aggregator acting as an index</Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchRow}>
            <View style={styles.searchInputContainer}>
              <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Funding type, keywords, or opportunity"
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
                placeholder="Location (optional)"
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
                <Text style={styles.modalTitle}>Filters</Text>
                <TouchableOpacity onPress={() => setShowFilters(false)}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                {/* Category Filters */}
                <Text style={styles.filterLabel}>Funding Type</Text>
                <View style={styles.chipContainer}>
                  {categories.map(cat => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.chip, categoryFilter.includes(cat.id) && styles.chipActive]}
                      onPress={() => toggleCategory(cat.id)}
                    >
                      <Text style={[styles.chipText, categoryFilter.includes(cat.id) && styles.chipTextActive]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Amount Range */}
                <Text style={styles.filterLabel}>Funding Amount</Text>
                <View style={styles.salaryRow}>
                  <TextInput
                    style={styles.salaryInput}
                    placeholder="Min ($)"
                    value={minAmount}
                    onChangeText={setMinAmount}
                    keyboardType="numeric"
                  />
                  <Text style={styles.salaryDash}>-</Text>
                  <TextInput
                    style={styles.salaryInput}
                    placeholder="Max ($)"
                    value={maxAmount}
                    onChangeText={setMaxAmount}
                    keyboardType="numeric"
                  />
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={() => {
                    setCategoryFilter([]);
                    setMinAmount('');
                    setMaxAmount('');
                  }}
                >
                  <Text style={styles.clearButtonText}>Clear</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() => {
                    setShowFilters(false);
                    handleSearch();
                  }}
                >
                  <Text style={styles.applyButtonText}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Provider Stats */}
        {totalResults > 0 && (
          <View style={styles.statsContainer}>
            <Text style={styles.statsText}>
              Found {totalResults.toLocaleString()} opportunities
            </Text>
            <View style={styles.platformBadges}>
              {Object.entries(providers)
                .filter(([_, count]) => count > 0)
                .map(([provider, count]) => (
                  <View key={provider} style={styles.platformBadge}>
                    <Text style={styles.platformBadgeText}>
                      {provider}: {count}
                    </Text>
                  </View>
                ))}
            </View>
          </View>
        )}

        {/* Connected Providers */}
        <View style={styles.platformsSection}>
          <Text style={styles.sectionTitle}>Official APIs</Text>
          <View style={styles.platformGrid}>
            <View style={styles.providerCard}>
              <Ionicons name="rocket-outline" size={32} color="#3154A5" />
              <Text style={styles.providerName}>AngelList</Text>
              <Text style={styles.providerStatus}>OAuth Required</Text>
            </View>
            <View style={styles.providerCard}>
              <Ionicons name="code-outline" size={32} color="#3154A5" />
              <Text style={styles.providerName}>Stack Overflow</Text>
              <Text style={styles.providerStatus}>Active ✓</Text>
            </View>
            <View style={styles.providerCard}>
              <Ionicons name="laptop-outline" size={32} color="#3154A5" />
              <Text style={styles.providerName}>RemoteOK</Text>
              <Text style={styles.providerStatus}>Active ✓</Text>
            </View>
            <View style={styles.providerCard}>
              <Ionicons name="wallet-outline" size={32} color="#3154A5" />
              <Text style={styles.providerName}>Catalyst</Text>
              <Text style={styles.providerStatus}>Active ✓</Text>
            </View>
          </View>
        </View>

        {/* Opportunities List */}
        <View style={styles.opportunitiesContainer}>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#3154A5" />
              <Text style={styles.loadingText}>Searching opportunities...</Text>
            </View>
          )}

          {!loading && opportunities.length === 0 && searchQuery && (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyText}>No opportunities found</Text>
            </View>
          )}

          {!loading && opportunities.length === 0 && !searchQuery && (
            <View style={styles.emptyContainer}>
              <Ionicons name="cash-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyText}>Search for funding opportunities</Text>
              <Text style={styles.emptySubtext}>Enter keywords to find grants, jobs, and funding</Text>
            </View>
          )}

          {opportunities.map((opp) => (
            <TouchableOpacity
              key={opp.id}
              style={styles.opportunityCard}
              onPress={() => handleOpportunityClick(opp)}
            >
              <View style={styles.opportunityHeader}>
                <View style={styles.opportunityTitleContainer}>
                  <Text style={styles.opportunityTitle}>{opp.title}</Text>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>{opp.category.toUpperCase()}</Text>
                  </View>
                </View>
                {opp.metadata.featured && (
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredText}>Featured</Text>
                  </View>
                )}
              </View>

              <Text style={styles.companyName}>{opp.company}</Text>

              {opp.amount && (
                <View style={styles.amountRow}>
                  <Ionicons name="cash" size={16} color="#10B981" />
                  <Text style={styles.amountText}>
                    ${opp.amount.min?.toLocaleString() || 'N/A'} - ${opp.amount.max?.toLocaleString() || 'N/A'} {opp.amount.currency}
                  </Text>
                </View>
              )}

              <View style={styles.providerBadge}>
                <Text style={styles.providerBadgeText}>via {opp.provider}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Opportunity Details Modal */}
      <Modal
        visible={showOpportunityDetails}
        transparent
        animationType="slide"
        onRequestClose={() => setShowOpportunityDetails(false)}
      >
        {selectedOpportunity && (
          <SafeAreaView style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedOpportunity.title}</Text>
                <TouchableOpacity onPress={() => setShowOpportunityDetails(false)}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                <Text style={styles.modalCompany}>{selectedOpportunity.company}</Text>
                
                {selectedOpportunity.description && (
                  <>
                    <Text style={styles.descriptionTitle}>Description</Text>
                    <Text style={styles.description}>{selectedOpportunity.description}</Text>
                  </>
                )}

                {selectedOpportunity.requirements.skills.length > 0 && (
                  <>
                    <Text style={styles.descriptionTitle}>Skills</Text>
                    <View style={styles.skillsContainer}>
                      {selectedOpportunity.requirements.skills.map((skill, index) => (
                        <View key={index} style={styles.skillTag}>
                          <Text style={styles.skillText}>{skill}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowOpportunityDetails(false)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() => {
                    handleApply(selectedOpportunity);
                    setShowOpportunityDetails(false);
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
  platformGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  providerCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    width: '47%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  providerName: {
    fontSize: 12,
    color: '#111827',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '600',
  },
  providerStatus: {
    fontSize: 10,
    color: '#10B981',
    marginTop: 4,
  },
  opportunitiesContainer: {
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
    textAlign: 'center',
  },
  opportunityCard: {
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
  opportunityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  opportunityTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  opportunityTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginRight: 8,
  },
  categoryBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  categoryBadgeText: {
    fontSize: 10,
    color: '#92400E',
    fontWeight: '600',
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
    marginBottom: 8,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  amountText: {
    fontSize: 14,
    color: '#10B981',
    marginLeft: 8,
    fontWeight: '600',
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
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flex: 1,
    maxHeight: '90%',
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
    flex: 1,
    marginRight: 12,
  },
  modalBody: {
    padding: 20,
  },
  modalCompany: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 16,
  },
  descriptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  description: {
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
  modalFooter: {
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
});

export default FundingScreen;

