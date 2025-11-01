import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  RefreshControl,
  Alert,
  Platform,
  TextInput,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import CatalystService, { Proposal, Vote, CatalystFund } from '../services/CatalystService';
import CollaborationAllocationService from '../services/CollaborationAllocationService';
import { useAuth } from '../context/UnifiedAuthContext';
import FriendsService from '../services/FriendsService';

interface CatalystScreenProps {}

const CatalystScreen: React.FC<CatalystScreenProps> = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'proposals' | 'voting' | 'treasury' | 'community'>('proposals');
  const [communitySubTab, setCommunitySubTab] = useState<'active' | 'archived' | 'completed'>('active');
  const [sortFilter, setSortFilter] = useState<'topVotes' | 'recentlyProposed'>('topVotes');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevels, setSelectedLevels] = useState<Set<number>>(new Set([1, 2, 3, 4, 5])); // All levels selected by default
  const [selectedProminence, setSelectedProminence] = useState<Set<string>>(new Set(['new', 'emerging', 'popular', 'trending', 'established'])); // All prominence selected by default
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [funds, setFunds] = useState<CatalystFund[]>([]);
  const [communityProposals, setCommunityProposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [showCosignInvite, setShowCosignInvite] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<string | null>(null);
  const [friends, setFriends] = useState<any[]>([]);

  const catalystService = CatalystService;
  const collaborationService = CollaborationAllocationService.getInstance();

  useEffect(() => {
    loadData();
  }, [activeTab, communitySubTab, sortFilter, searchQuery, selectedLevels, selectedProminence]);

  useEffect(() => {
    if (activeTab === 'community' && user) {
      loadFriends();
    }
  }, [activeTab, user]);

  const loadFriends = async () => {
    try {
      const friendsService = FriendsService.getInstance();
      const friendsList = await friendsService.getFriends();
      setFriends(friendsList);
    } catch (error) {
      console.error('Error loading friends:', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'proposals':
          const proposalsData = await catalystService.getProposals();
          setProposals(proposalsData);
          break;
        case 'voting':
          const votesData = await catalystService.getUserVotes();
          setVotes(votesData);
          break;
        case 'treasury':
          const fundsData = await catalystService.getTreasuryFunds();
          setFunds(fundsData);
          break;
        case 'community':
          await loadCommunityData();
          break;
      }
    } catch (error) {
      console.error('Error loading Catalyst data:', error);
      Alert.alert('Error', 'Failed to load Catalyst data');
    } finally {
      setLoading(false);
    }
  };

  const loadCommunityData = async () => {
    try {
      const status = communitySubTab === 'active' ? 'active' : 
                     communitySubTab === 'archived' ? 'archived' : 
                     'completed';
      
      const proposals = await collaborationService.getProposals({
        sortBy: sortFilter,
        status: communitySubTab === 'completed' ? 'completed' : status,
        searchQuery: searchQuery || undefined,
        includeCompleted: communitySubTab === 'completed',
        levelFilter: Array.from(selectedLevels),
        prominenceFilter: Array.from(selectedProminence),
      });
      
      setCommunityProposals(proposals);
    } catch (error) {
      console.error('Error loading community proposals:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleVote = async (proposalId: string, vote: 'yes' | 'no' | 'abstain') => {
    try {
      await catalystService.submitVote(proposalId, vote);
      Alert.alert('Success', 'Your vote has been submitted');
      loadData(); // Refresh data
    } catch (error) {
      console.error('Error submitting vote:', error);
      Alert.alert('Error', 'Failed to submit vote');
    }
  };

  const handleCreateProposal = () => {
    Alert.alert(
      'Create Proposal',
      'This will open the Catalyst proposal creation interface.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open', onPress: () => catalystService.openProposalCreation() }
      ]
    );
  };

  const renderProposalCard = (proposal: Proposal) => (
    <View key={proposal.id} style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{proposal.title}</Text>
        <View style={styles.statusBadge}>
          <Text style={[styles.statusText, { color: getStatusColor(proposal.status) }]}>
            {proposal.status.toUpperCase()}
          </Text>
        </View>
      </View>
      
      <Text style={styles.cardDescription} numberOfLines={3}>
        {proposal.description}
      </Text>
      
      <View style={styles.cardFooter}>
        <View style={styles.metaInfo}>
          <Ionicons name="person" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{proposal.author}</Text>
        </View>
        <View style={styles.metaInfo}>
          <Ionicons name="time" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{proposal.fund}</Text>
        </View>
        <View style={styles.metaInfo}>
          <Ionicons name="trending-up" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{proposal.budget} ADA</Text>
        </View>
      </View>

      {proposal.status === 'active' && (
        <View style={styles.votingSection}>
          <Text style={styles.votingTitle}>Cast Your Vote</Text>
          <View style={styles.voteButtons}>
            <TouchableOpacity 
              style={[styles.voteButton, styles.yesButton]}
              onPress={() => handleVote(proposal.id, 'yes')}
            >
              <Ionicons name="thumbs-up" size={16} color="#10B981" />
              <Text style={styles.voteButtonText}>Yes</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.voteButton, styles.noButton]}
              onPress={() => handleVote(proposal.id, 'no')}
            >
              <Ionicons name="thumbs-down" size={16} color="#EF4444" />
              <Text style={styles.voteButtonText}>No</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.voteButton, styles.abstainButton]}
              onPress={() => handleVote(proposal.id, 'abstain')}
            >
              <Ionicons name="remove" size={16} color="#6B7280" />
              <Text style={styles.voteButtonText}>Abstain</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );

  const renderVoteCard = (vote: Vote) => (
    <View key={vote.id} style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{vote.proposalTitle}</Text>
        <View style={[styles.voteBadge, { backgroundColor: getVoteColor(vote.vote) }]}>
          <Text style={styles.voteText}>{vote.vote.toUpperCase()}</Text>
        </View>
      </View>
      
      <Text style={styles.cardDescription}>
        You voted {vote.vote} on this proposal
      </Text>
      
      <View style={styles.cardFooter}>
        <View style={styles.metaInfo}>
          <Ionicons name="time" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{vote.timestamp}</Text>
        </View>
        <View style={styles.metaInfo}>
          <Ionicons name="trending-up" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{vote.power} ADA</Text>
        </View>
      </View>
    </View>
  );

  const renderFundCard = (fund: CatalystFund) => (
    <View key={fund.id} style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{fund.name}</Text>
        <View style={styles.statusBadge}>
          <Text style={[styles.statusText, { color: getStatusColor(fund.status) }]}>
            {fund.status.toUpperCase()}
          </Text>
        </View>
      </View>
      
      <Text style={styles.cardDescription}>
        {fund.description}
      </Text>
      
      <View style={styles.cardFooter}>
        <View style={styles.metaInfo}>
          <Ionicons name="wallet" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{fund.totalBudget} ADA</Text>
        </View>
        <View style={styles.metaInfo}>
          <Ionicons name="people" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{fund.proposalCount} proposals</Text>
        </View>
        <View style={styles.metaInfo}>
          <Ionicons name="calendar" size={16} color="#6B7280" />
          <Text style={styles.metaText}>{fund.period}</Text>
        </View>
      </View>
      
      {/* Fee Contributions Section */}
      <View style={styles.feeContributionsSection}>
        <Text style={styles.feeContributionsTitle}>Fee Contributions</Text>
        <Text style={styles.totalFeesText}>
          Total: {fund.totalFeesContributed} ADA
        </Text>
        
        <View style={styles.feeBreakdown}>
          {fund.feeContributionByRound.map((round, index) => (
            <View key={index} style={styles.feeRoundItem}>
              <View style={styles.feeRoundHeader}>
                <Text style={styles.feeRoundName}>{round.round}</Text>
                <Text style={styles.feeRoundAmount}>{round.fees} ADA</Text>
              </View>
              <View style={styles.feeProgressBar}>
                <View 
                  style={[
                    styles.feeProgressFill, 
                    { width: `${round.percentage}%` }
                  ]} 
                />
              </View>
              <Text style={styles.feePercentage}>{round.percentage}%</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#10B981';
      case 'completed': return '#6B7280';
      case 'upcoming': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const getVoteColor = (vote: string) => {
    switch (vote) {
      case 'yes': return '#10B981';
      case 'no': return '#EF4444';
      case 'abstain': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const getCurrentData = () => {
    switch (activeTab) {
      case 'proposals': return proposals;
      case 'voting': return votes;
      case 'treasury': return funds;
      default: return [];
    }
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'proposals': return 'Active Proposals';
      case 'voting': return 'Your Votes';
      case 'treasury': return 'Treasury Funds';
      case 'community': return 'Community';
      default: return '';
    }
  };

  const getCurrentData = () => {
    switch (activeTab) {
      case 'proposals': return proposals;
      case 'voting': return votes;
      case 'treasury': return funds;
      default: return [];
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Catalyst</Text>
        <TouchableOpacity 
          style={styles.createButton}
          onPress={handleCreateProposal}
        >
          <Ionicons name="add" size={24} color="#3154A5" />
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'proposals' && styles.activeTab]}
          onPress={() => setActiveTab('proposals')}
        >
          <Ionicons 
            name={activeTab === 'proposals' ? 'document-text' : 'document-text-outline'} 
            size={20} 
            color={activeTab === 'proposals' ? '#3154A5' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'proposals' && styles.activeTabText]}>
            Proposals
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'voting' && styles.activeTab]}
          onPress={() => setActiveTab('voting')}
        >
          <Ionicons 
            name={activeTab === 'voting' ? 'checkmark-circle' : 'checkmark-circle-outline'} 
            size={20} 
            color={activeTab === 'voting' ? '#3154A5' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'voting' && styles.activeTabText]}>
            My Votes
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'treasury' && styles.activeTab]}
          onPress={() => setActiveTab('treasury')}
        >
          <Ionicons 
            name={activeTab === 'treasury' ? 'wallet' : 'wallet-outline'} 
            size={20} 
            color={activeTab === 'treasury' ? '#3154A5' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'treasury' && styles.activeTabText]}>
            Treasury
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'community' && styles.activeTab]}
          onPress={() => setActiveTab('community')}
        >
          <Ionicons 
            name={activeTab === 'community' ? 'people' : 'people-outline'} 
            size={20} 
            color={activeTab === 'community' ? '#3154A5' : '#6B7280'} 
          />
          <Text style={[styles.tabText, activeTab === 'community' && styles.activeTabText]}>
            Community
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'community' ? renderCommunityTab() : (
        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{getTabTitle()}</Text>
            <Text style={styles.sectionSubtitle}>
              {getCurrentData().length} items
            </Text>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading...</Text>
            </View>
          ) : getCurrentData().length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-outline" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No {activeTab} found</Text>
              <Text style={styles.emptySubtitle}>
                {activeTab === 'proposals' 
                  ? 'No active proposals at the moment'
                  : activeTab === 'voting'
                  ? 'You haven\'t voted on any proposals yet'
                  : 'No treasury funds available'
                }
              </Text>
            </View>
          ) : (
            getCurrentData().map((item) => {
              if (activeTab === 'proposals') {
                return renderProposalCard(item as Proposal);
              } else if (activeTab === 'voting') {
                return renderVoteCard(item as Vote);
              } else if (activeTab === 'treasury') {
                return renderFundCard(item as CatalystFund);
              }
              return null;
            })
          )}
        </ScrollView>
      )}

      {/* Proposal Form Modal */}
      {renderProposalFormModal()}

      {/* Co-sign Invite Modal */}
      {renderCosignInviteModal()}
    </View>
  );

  const renderCommunityTab = () => (
    <View style={styles.communityContainer}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search proposals..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9CA3AF"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.searchClear}>
            <Ionicons name="close-circle" size={20} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>

      {/* Sub-tabs */}
      <View style={styles.subTabContainer}>
        <TouchableOpacity
          style={[styles.subTab, communitySubTab === 'active' && styles.subTabActive]}
          onPress={() => setCommunitySubTab('active')}
        >
          <Text style={[styles.subTabText, communitySubTab === 'active' && styles.subTabTextActive]}>
            Active
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.subTab, communitySubTab === 'archived' && styles.subTabActive]}
          onPress={() => setCommunitySubTab('archived')}
        >
          <Text style={[styles.subTabText, communitySubTab === 'archived' && styles.subTabTextActive]}>
            Archived
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.subTab, communitySubTab === 'completed' && styles.subTabActive]}
          onPress={() => setCommunitySubTab('completed')}
        >
          <Text style={[styles.subTabText, communitySubTab === 'completed' && styles.subTabTextActive]}>
            Completed
          </Text>
        </TouchableOpacity>
      </View>

      {/* Filters for Active tab */}
      {communitySubTab === 'active' && (
        <>
          <View style={styles.filterSection}>
            <TouchableOpacity
              style={[styles.filterButton, sortFilter === 'topVotes' && styles.filterButtonActive]}
              onPress={() => setSortFilter('topVotes')}
            >
              <Text style={[styles.filterButtonText, sortFilter === 'topVotes' && styles.filterButtonTextActive]}>
                Top Votes
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterButton, sortFilter === 'recentlyProposed' && styles.filterButtonActive]}
              onPress={() => setSortFilter('recentlyProposed')}
            >
              <Text style={[styles.filterButtonText, sortFilter === 'recentlyProposed' && styles.filterButtonTextActive]}>
                Recently Proposed
              </Text>
            </TouchableOpacity>
          </View>

          {/* Level Filters */}
          <View style={styles.levelFilterSection}>
            <Text style={styles.levelFilterTitle}>Filter by Level:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.levelTogglesContainer}>
              {[1, 2, 3, 4, 5].map((level) => {
                const isSelected = selectedLevels.has(level);
                const prominenceNames: { [key: number]: string } = {
                  1: 'New',
                  2: 'Emerging',
                  3: 'Popular',
                  4: 'Trending',
                  5: 'Established',
                };
                
                return (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.levelToggle,
                      isSelected && styles.levelToggleActive,
                      { backgroundColor: isSelected ? getLevelColor(level) : '#F3F4F6' }
                    ]}
                    onPress={() => {
                      const newSet = new Set(selectedLevels);
                      if (isSelected) {
                        newSet.delete(level);
                      } else {
                        newSet.add(level);
                      }
                      setSelectedLevels(newSet);
                    }}
                  >
                    <Text style={[styles.levelToggleText, isSelected && styles.levelToggleTextActive]}>
                      L{level}: {prominenceNames[level]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Prominence Filters */}
          <View style={styles.levelFilterSection}>
            <Text style={styles.levelFilterTitle}>Filter by Prominence:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.levelTogglesContainer}>
              {['new', 'emerging', 'popular', 'trending', 'established'].map((prominence) => {
                const isSelected = selectedProminence.has(prominence);
                
                return (
                  <TouchableOpacity
                    key={prominence}
                    style={[
                      styles.levelToggle,
                      isSelected && styles.levelToggleActive,
                      { backgroundColor: isSelected ? getProminenceColor(prominence) : '#F3F4F6' }
                    ]}
                    onPress={() => {
                      const newSet = new Set(selectedProminence);
                      if (isSelected) {
                        newSet.delete(prominence);
                      } else {
                        newSet.add(prominence);
                      }
                      setSelectedProminence(newSet);
                    }}
                  >
                    <Text style={[styles.levelToggleText, isSelected && styles.levelToggleTextActive]}>
                      {prominence.charAt(0).toUpperCase() + prominence.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </>
      )}

      {/* Submit Proposal Button */}
      <TouchableOpacity
        style={styles.submitProposalButton}
        onPress={() => setShowProposalForm(true)}
      >
        <Ionicons name="add-circle" size={20} color="#FFFFFF" />
        <Text style={styles.submitProposalText}>Submit Proposal</Text>
      </TouchableOpacity>

      {/* Proposals List */}
      <ScrollView
        style={styles.communityContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadData} />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : communityProposals.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={48} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No proposals found</Text>
            <Text style={styles.emptySubtitle}>
              {communitySubTab === 'active' 
                ? 'No active proposals at the moment'
                : communitySubTab === 'archived'
                ? 'No archived proposals'
                : 'No completed proposals yet'
              }
            </Text>
          </View>
        ) : (
          communityProposals.map((proposal) => renderCommunityProposalCard(proposal))
        )}
      </ScrollView>
    </View>
  );

  const renderCommunityProposalCard = (proposal: any) => (
    <View key={proposal.proposalId} style={styles.communityCard}>
      {/* Status Badge */}
      {proposal.status === 'archived' && (
        <View style={styles.archivedBadge}>
          <Ionicons name="archive" size={12} color="#6B7280" />
          <Text style={styles.archivedText}>ARCHIVED</Text>
          {proposal.reactivatedAt && (
            <Text style={styles.reactivatedText}>• Reactivated</Text>
          )}
        </View>
      )}

      {proposal.isFeatureInPlatform && (
        <View style={styles.completedBadge}>
          <Ionicons name="checkmark-circle" size={12} color="#10B981" />
          <Text style={styles.completedText}>FEATURE IN PLATFORM</Text>
        </View>
      )}

      <View style={styles.communityCardHeader}>
        <Text style={styles.communityCardTitle}>{proposal.title}</Text>
        <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(proposal.category) }]}>
          <Text style={styles.categoryBadgeText}>{proposal.category.toUpperCase()}</Text>
        </View>
      </View>

      {/* Proposer Info */}
      <View style={styles.proposerSection}>
        <Text style={styles.proposerLabel}>Proposed by:</Text>
        <Text style={styles.proposerDisplay}>{proposal.proposedByDisplay}</Text>
        <Text style={styles.proposerChain}>({proposal.proposedByChain.toUpperCase()})</Text>
        <Text style={styles.proposerEpoch}>Epoch {proposal.proposedEpoch}</Text>
      </View>

      {/* Co-signers */}
      {proposal.cosigners && proposal.cosigners.length > 0 && (
        <View style={styles.cosignersSection}>
          <Text style={styles.cosignersLabel}>Co-signed by:</Text>
          {proposal.cosigners.slice(0, 3).map((cosigner: any, idx: number) => (
            <Text key={idx} style={styles.cosignerDisplay}>
              {cosigner.display} ({cosigner.chain.toUpperCase()})
            </Text>
          ))}
          {proposal.cosigners.length > 3 && (
            <Text style={styles.cosignerMore}>+{proposal.cosigners.length - 3} more</Text>
          )}
        </View>
      )}

      <Text style={styles.communityCardDescription} numberOfLines={3}>
        {proposal.description}
      </Text>

      {/* Voting Stats */}
      <View style={styles.votingStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Total PY</Text>
          <Text style={styles.statValue}>{proposal.totalPyVotes}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Daily Demand</Text>
          <Text style={styles.statValue}>{proposal.dailyVotes} PY</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Streak</Text>
          <Text style={styles.statValue}>{proposal.dailyStreak} days</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Level</Text>
          <Text style={styles.statValue}>{proposal.level}</Text>
        </View>
      </View>

      {/* Vote Buttons */}
      {proposal.status === 'active' && (
        <View style={styles.voteButtonsRow}>
          <TouchableOpacity
            style={[styles.voteButton, styles.adaVoteButton]}
            onPress={() => handleCommunityVote(proposal.proposalId, 'ada')}
          >
            <Text style={styles.voteButtonText}>Vote ADA PY</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.voteButton, styles.ergVoteButton]}
            onPress={() => handleCommunityVote(proposal.proposalId, 'erg')}
          >
            <Text style={styles.voteButtonText}>Vote ERG PY</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cosignInviteButton}
            onPress={() => {
              setSelectedProposal(proposal.proposalId);
              setShowCosignInvite(true);
            }}
          >
            <Ionicons name="people-outline" size={16} color="#10B981" />
            <Text style={styles.cosignInviteText}>Co-sign</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Feature Description for Completed */}
      {proposal.isFeatureInPlatform && proposal.featureDescription && (
        <View style={styles.featureSection}>
          <Text style={styles.featureTitle}>✓ Feature in Platform:</Text>
          <Text style={styles.featureDescription}>{proposal.featureDescription}</Text>
        </View>
      )}
    </View>
  );

  const handleCommunityVote = async (proposalId: string, chain: 'ada' | 'erg') => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please log in to vote');
      return;
    }

    try {
      const result = await collaborationService.voteWithPy(user.userId, proposalId, chain);
      
      if (result.success) {
        Alert.alert('Vote Cast!', `1 PY burned on ${chain.toUpperCase()}. Vote recorded.`);
        loadCommunityData();
      } else {
        Alert.alert('Vote Failed', result.error || 'Failed to vote');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to vote');
    }
  };

  const renderProposalFormModal = () => (
    <Modal
      visible={showProposalForm}
      animationType="slide"
      transparent
      onRequestClose={() => setShowProposalForm(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Submit Proposal</Text>
            <TouchableOpacity onPress={() => setShowProposalForm(false)}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          {/* Proposal form fields would go here */}
          <Text style={styles.modalPlaceholder}>Proposal form implementation...</Text>
        </View>
      </View>
    </Modal>
  );

  const renderCosignInviteModal = () => (
    <Modal
      visible={showCosignInvite}
      animationType="slide"
      transparent
      onRequestClose={() => setShowCosignInvite(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Send Co-sign Invite</Text>
            <TouchableOpacity onPress={() => setShowCosignInvite(false)}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <Text style={styles.inviteSectionTitle}>Send to:</Text>
          
          {/* Friends List */}
          <ScrollView style={styles.friendsList}>
            {friends.map((friend) => (
              <TouchableOpacity
                key={friend.id}
                style={styles.friendItem}
                onPress={async () => {
                  if (!selectedProposal) return;
                  const result = await collaborationService.sendCosignInvite({
                    proposalId: selectedProposal,
                    proposerAddress: user?.userId || '',
                    recipientType: 'friend',
                    recipientId: friend.id,
                  });
                  if (result.success) {
                    Alert.alert('Invite Sent!', 'Co-sign invite sent to friend');
                    setShowCosignInvite(false);
                  }
                }}
              >
                <View style={styles.friendInfo}>
                  <Text style={styles.friendName}>{friend.displayName}</Text>
                  {friend.isOnline && (
                    <View style={styles.onlineIndicator}>
                      <View style={styles.onlineDot} />
                      <Text style={styles.onlineText}>Online</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const getCategoryColor = (category: string): string => {
    switch (category) {
      case 'integration': return '#3B82F6';
      case 'partnership': return '#10B981';
      case 'ideas': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const getLevelColor = (level: number): string => {
    const colors: { [key: number]: string } = {
      1: '#9CA3AF', // new - gray
      2: '#10B981', // emerging - green
      3: '#3B82F6', // popular - blue
      4: '#F59E0B', // trending - orange
      5: '#EF4444', // established - red
    };
    return colors[level] || '#9CA3AF';
  };

  const getProminenceColor = (prominence: string): string => {
    const colors: { [key: string]: string } = {
      'new': '#9CA3AF',
      'emerging': '#10B981',
      'popular': '#3B82F6',
      'trending': '#F59E0B',
      'established': '#EF4444',
    };
    return colors[prominence] || '#9CA3AF';
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    ...Platform.select({
      ios: {
        paddingTop: 44,
      },
      android: {
        paddingTop: 12,
      },
    }),
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  createButton: {
    padding: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  tabText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#3154A5',
  },
  content: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  cardDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  votingSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  votingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  voteButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  voteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 4,
    justifyContent: 'center',
  },
  yesButton: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  noButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  abstainButton: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  voteButtonText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
    color: '#1F2937',
  },
  voteBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  voteText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  feeContributionsSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  feeContributionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  totalFeesText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '500',
    marginBottom: 12,
  },
  feeBreakdown: {
    gap: 12,
  },
  feeRoundItem: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
  },
  feeRoundHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  feeRoundName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  feeRoundAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  feeProgressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    marginBottom: 4,
    overflow: 'hidden',
  },
  feeProgressFill: {
    height: '100%',
    backgroundColor: '#059669',
    borderRadius: 3,
  },
  feePercentage: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'right',
  },
  // Community Tab Styles
  communityContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
  },
  searchClear: {
    marginLeft: 8,
  },
  subTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 16,
  },
  subTab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  subTabActive: {
    borderBottomColor: '#3154A5',
  },
  subTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  subTabTextActive: {
    color: '#3154A5',
    fontWeight: '600',
  },
  filterSection: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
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
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  submitProposalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  submitProposalText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  communityContent: {
    flex: 1,
  },
  communityCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  archivedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
    gap: 4,
  },
  archivedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
  },
  reactivatedText: {
    fontSize: 10,
    color: '#F59E0B',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
    gap: 4,
  },
  completedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#10B981',
    textTransform: 'uppercase',
  },
  communityCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  communityCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  proposerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 4,
  },
  proposerLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  proposerDisplay: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  proposerChain: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  proposerEpoch: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  cosignersSection: {
    marginBottom: 8,
  },
  cosignersLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  cosignerDisplay: {
    fontSize: 11,
    color: '#6B7280',
    marginLeft: 8,
  },
  cosignerMore: {
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginLeft: 8,
  },
  communityCardDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  votingStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  voteButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  adaVoteButton: {
    backgroundColor: '#3154A5',
  },
  ergVoteButton: {
    backgroundColor: '#DC2626',
  },
  cosignInviteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    gap: 4,
  },
  cosignInviteText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#10B981',
  },
  featureSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  featureTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalPlaceholder: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 20,
  },
  inviteSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  friendsList: {
    maxHeight: 300,
  },
  friendItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  friendName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  onlineText: {
    fontSize: 11,
    color: '#10B981',
  },
  // Level Filter Styles
  levelFilterSection: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  levelFilterTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  levelTogglesContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  levelToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minWidth: 80,
    alignItems: 'center',
  },
  levelToggleActive: {
    borderColor: 'transparent',
  },
  levelToggleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  levelToggleTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default CatalystScreen;
