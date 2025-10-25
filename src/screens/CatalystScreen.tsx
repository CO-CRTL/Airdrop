import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  RefreshControl,
  Alert,
  Platform 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import CatalystService, { Proposal, Vote, CatalystFund } from '../services/CatalystService';

interface CatalystScreenProps {}

const CatalystScreen: React.FC<CatalystScreenProps> = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<'proposals' | 'voting' | 'treasury'>('proposals');
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [funds, setFunds] = useState<CatalystFund[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const catalystService = CatalystService;

  useEffect(() => {
    loadData();
  }, [activeTab]);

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
      }
    } catch (error) {
      console.error('Error loading Catalyst data:', error);
      Alert.alert('Error', 'Failed to load Catalyst data');
    } finally {
      setLoading(false);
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
      default: return '';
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
      </View>

      {/* Content */}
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
    </View>
  );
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
});

export default CatalystScreen;
