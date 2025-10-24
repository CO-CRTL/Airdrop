import { Linking } from 'react-native';

export interface Proposal {
  id: string;
  title: string;
  description: string;
  author: string;
  status: 'active' | 'completed' | 'upcoming';
  budget: string;
  fund: string;
  category: string;
  createdAt: string;
  votingStart: string;
  votingEnd: string;
  yesVotes: number;
  noVotes: number;
  abstainVotes: number;
}

export interface Vote {
  id: string;
  proposalId: string;
  proposalTitle: string;
  vote: 'yes' | 'no' | 'abstain';
  power: string;
  timestamp: string;
  transactionHash?: string;
}

export interface CatalystFund {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'completed' | 'upcoming';
  totalBudget: string;
  proposalCount: number;
  period: string;
  startDate: string;
  endDate: string;
}

class CatalystService {
  private baseUrl = 'https://api.catalyst.catalyst-project.org/api/v1';
  private votingUrl = 'https://voting.catalyst.catalyst-project.org';

  /**
   * Get all active proposals from Catalyst
   */
  async getProposals(): Promise<Proposal[]> {
    try {
      // In a real implementation, this would fetch from the Catalyst API
      // For now, returning mock data
      return [
        {
          id: 'prop-001',
          title: 'Decentralized Identity Solution for Cardano',
          description: 'A comprehensive identity management system that allows users to control their personal data while maintaining privacy and security on the Cardano blockchain.',
          author: 'IdentityDAO',
          status: 'active',
          budget: '50,000',
          fund: 'Fund 10',
          category: 'Identity',
          createdAt: '2024-01-15',
          votingStart: '2024-02-01',
          votingEnd: '2024-02-15',
          yesVotes: 1250,
          noVotes: 340,
          abstainVotes: 89,
        },
        {
          id: 'prop-002',
          title: 'Sustainable Mining Infrastructure',
          description: 'Development of renewable energy-powered mining facilities to reduce the carbon footprint of Cardano network operations.',
          author: 'GreenMining Co.',
          status: 'active',
          budget: '75,000',
          fund: 'Fund 10',
          category: 'Sustainability',
          createdAt: '2024-01-20',
          votingStart: '2024-02-01',
          votingEnd: '2024-02-15',
          yesVotes: 2100,
          noVotes: 156,
          abstainVotes: 45,
        },
        {
          id: 'prop-003',
          title: 'Educational Platform for Developers',
          description: 'An interactive learning platform that teaches Cardano development through hands-on projects and real-world examples.',
          author: 'Cardano Academy',
          status: 'upcoming',
          budget: '30,000',
          fund: 'Fund 10',
          category: 'Education',
          createdAt: '2024-01-25',
          votingStart: '2024-03-01',
          votingEnd: '2024-03-15',
          yesVotes: 0,
          noVotes: 0,
          abstainVotes: 0,
        },
        {
          id: 'prop-004',
          title: 'Cross-Chain Bridge Protocol',
          description: 'A secure and efficient bridge protocol that enables seamless asset transfers between Cardano and other major blockchains.',
          author: 'BridgeProtocol',
          status: 'completed',
          budget: '100,000',
          fund: 'Fund 9',
          category: 'Infrastructure',
          createdAt: '2023-11-10',
          votingStart: '2023-12-01',
          votingEnd: '2023-12-15',
          yesVotes: 3200,
          noVotes: 450,
          abstainVotes: 120,
        },
      ];
    } catch (error) {
      console.error('Error fetching proposals:', error);
      throw new Error('Failed to fetch proposals');
    }
  }

  /**
   * Get user's voting history
   */
  async getUserVotes(): Promise<Vote[]> {
    try {
      // In a real implementation, this would fetch from the user's voting history
      // For now, returning mock data
      return [
        {
          id: 'vote-001',
          proposalId: 'prop-001',
          proposalTitle: 'Decentralized Identity Solution for Cardano',
          vote: 'yes',
          power: '1,250',
          timestamp: '2024-02-05T10:30:00Z',
          transactionHash: '0x1234567890abcdef...',
        },
        {
          id: 'vote-002',
          proposalId: 'prop-002',
          proposalTitle: 'Sustainable Mining Infrastructure',
          vote: 'yes',
          power: '1,250',
          timestamp: '2024-02-08T14:22:00Z',
          transactionHash: '0xabcdef1234567890...',
        },
        {
          id: 'vote-003',
          proposalId: 'prop-004',
          proposalTitle: 'Cross-Chain Bridge Protocol',
          vote: 'no',
          power: '1,200',
          timestamp: '2023-12-03T09:15:00Z',
          transactionHash: '0x9876543210fedcba...',
        },
      ];
    } catch (error) {
      console.error('Error fetching user votes:', error);
      throw new Error('Failed to fetch user votes');
    }
  }

  /**
   * Get treasury fund information
   */
  async getTreasuryFunds(): Promise<CatalystFund[]> {
    try {
      // In a real implementation, this would fetch from the treasury API
      // For now, returning mock data
      return [
        {
          id: 'fund-10',
          name: 'Fund 10',
          description: 'The tenth funding round of Project Catalyst, focusing on scalability, sustainability, and developer experience improvements.',
          status: 'active',
          totalBudget: '16,000,000',
          proposalCount: 1250,
          period: 'Q1 2024',
          startDate: '2024-01-01',
          endDate: '2024-03-31',
        },
        {
          id: 'fund-9',
          name: 'Fund 9',
          description: 'The ninth funding round focused on infrastructure development and community building initiatives.',
          status: 'completed',
          totalBudget: '16,000,000',
          proposalCount: 1100,
          period: 'Q4 2023',
          startDate: '2023-10-01',
          endDate: '2023-12-31',
        },
        {
          id: 'fund-11',
          name: 'Fund 11',
          description: 'The upcoming eleventh funding round will focus on advanced DeFi protocols and cross-chain interoperability.',
          status: 'upcoming',
          totalBudget: '16,000,000',
          proposalCount: 0,
          period: 'Q2 2024',
          startDate: '2024-04-01',
          endDate: '2024-06-30',
        },
      ];
    } catch (error) {
      console.error('Error fetching treasury funds:', error);
      throw new Error('Failed to fetch treasury funds');
    }
  }

  /**
   * Submit a vote for a proposal
   */
  async submitVote(proposalId: string, vote: 'yes' | 'no' | 'abstain'): Promise<void> {
    try {
      // In a real implementation, this would:
      // 1. Connect to the user's wallet
      // 2. Sign the transaction
      // 3. Submit the vote to the blockchain
      
      console.log(`Submitting vote: ${vote} for proposal ${proposalId}`);
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // For now, just log the vote
      console.log('Vote submitted successfully');
    } catch (error) {
      console.error('Error submitting vote:', error);
      throw new Error('Failed to submit vote');
    }
  }

  /**
   * Open the proposal creation interface
   */
  async openProposalCreation(): Promise<void> {
    try {
      const url = `${this.votingUrl}/proposals/create`;
      const supported = await Linking.canOpenURL(url);
      
      if (supported) {
        await Linking.openURL(url);
      } else {
        throw new Error('Cannot open proposal creation URL');
      }
    } catch (error) {
      console.error('Error opening proposal creation:', error);
      throw new Error('Failed to open proposal creation');
    }
  }

  /**
   * Get proposal details by ID
   */
  async getProposalById(proposalId: string): Promise<Proposal | null> {
    try {
      const proposals = await this.getProposals();
      return proposals.find(p => p.id === proposalId) || null;
    } catch (error) {
      console.error('Error fetching proposal:', error);
      throw new Error('Failed to fetch proposal details');
    }
  }

  /**
   * Get voting statistics for a proposal
   */
  async getVotingStats(proposalId: string): Promise<{
    totalVotes: number;
    yesVotes: number;
    noVotes: number;
    abstainVotes: number;
    participationRate: number;
  }> {
    try {
      const proposal = await this.getProposalById(proposalId);
      if (!proposal) {
        throw new Error('Proposal not found');
      }

      const totalVotes = proposal.yesVotes + proposal.noVotes + proposal.abstainVotes;
      const participationRate = totalVotes > 0 ? (totalVotes / 10000) * 100 : 0; // Assuming 10k total eligible voters

      return {
        totalVotes,
        yesVotes: proposal.yesVotes,
        noVotes: proposal.noVotes,
        abstainVotes: proposal.abstainVotes,
        participationRate,
      };
    } catch (error) {
      console.error('Error fetching voting stats:', error);
      throw new Error('Failed to fetch voting statistics');
    }
  }

  /**
   * Check if user is eligible to vote
   */
  async checkVotingEligibility(): Promise<{
    eligible: boolean;
    reason?: string;
    stakeAmount?: string;
  }> {
    try {
      // In a real implementation, this would check:
      // 1. User's stake amount
      // 2. Registration status
      // 3. Voting period validity
      
      // Mock implementation
      return {
        eligible: true,
        stakeAmount: '1,250 ADA',
      };
    } catch (error) {
      console.error('Error checking voting eligibility:', error);
      throw new Error('Failed to check voting eligibility');
    }
  }

  /**
   * Get current voting period information
   */
  async getCurrentVotingPeriod(): Promise<{
    period: string;
    startDate: string;
    endDate: string;
    isActive: boolean;
    daysRemaining: number;
  }> {
    try {
      // Mock implementation
      const now = new Date();
      const startDate = new Date('2024-02-01');
      const endDate = new Date('2024-02-15');
      
      const isActive = now >= startDate && now <= endDate;
      const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      return {
        period: 'Fund 10 Voting',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        isActive,
        daysRemaining,
      };
    } catch (error) {
      console.error('Error fetching voting period:', error);
      throw new Error('Failed to fetch voting period information');
    }
  }

  /**
   * Open external Catalyst voting website
   */
  async openVotingWebsite(): Promise<void> {
    try {
      const url = this.votingUrl;
      const supported = await Linking.canOpenURL(url);
      
      if (supported) {
        await Linking.openURL(url);
      } else {
        throw new Error('Cannot open voting website');
      }
    } catch (error) {
      console.error('Error opening voting website:', error);
      throw new Error('Failed to open voting website');
    }
  }
}

export default new CatalystService();
