import { getCurrentUser } from 'aws-amplify/auth';
import { client } from '../aws-config';
import type { Schema } from '../../amplify/data/resource';
import OnlineStatusService from './OnlineStatusService';

export interface CircleOfTrustMember {
  userId: string;
  username: string;
  profilePicture?: string;
  isOnline: boolean;
  lastActive?: string;
}

export interface CircleOfTrustStatus {
  totalMembers: number;
  onlineMembers: number;
  meetsRequirement: boolean; // True if at least 7 members are online
  members: CircleOfTrustMember[];
}

class CircleOfTrustService {
  private static instance: CircleOfTrustService;
  private onlineStatusService: OnlineStatusService;
  private readonly REQUIRED_ONLINE_MEMBERS = 7;

  private constructor() {
    this.onlineStatusService = OnlineStatusService;
  }

  public static getInstance(): CircleOfTrustService {
    if (!CircleOfTrustService.instance) {
      CircleOfTrustService.instance = new CircleOfTrustService();
    }
    return CircleOfTrustService.instance;
  }

  /**
   * Get user's Circle of Trust status
   */
  public async getCircleOfTrustStatus(userId?: string): Promise<CircleOfTrustStatus | null> {
    try {
      // If no userId provided, get current user
      let targetUserId = userId;
      if (!targetUserId) {
        const user = await getCurrentUser();
        if (!user) {
          throw new Error('User not authenticated');
        }
        targetUserId = user.userId;
      }

      // Get Circle of Trust members
      const { data: cotMembers } = await client.models.CircleOfTrustMember.list({
        filter: {
          userId: { eq: targetUserId }
        }
      });

      if (cotMembers.length === 0) {
        return {
          totalMembers: 0,
          onlineMembers: 0,
          meetsRequirement: false,
          members: []
        };
      }

      // Get online status for each member
      const members: CircleOfTrustMember[] = [];
      let onlineCount = 0;

      for (const member of cotMembers) {
        // Get user info
        const { data: userData } = await client.models.User.list({
          filter: { id: { eq: member.memberId } }
        });

        if (userData.length === 0) {
          continue;
        }

        const user = userData[0];

        // Check if user is online
        const { data: onlineStatus } = await client.models.OnlineStatus.list({
          filter: { userId: { eq: member.memberId } }
        });

        const isOnline = onlineStatus.length > 0 && onlineStatus[0].isOnline;
        if (isOnline) {
          onlineCount++;
        }

        members.push({
          userId: member.memberId,
          username: user.username || 'Unknown',
          profilePicture: user.profilePicture,
          isOnline,
          lastActive: onlineStatus.length > 0 ? onlineStatus[0].lastActiveAt : undefined
        });
      }

      // Check if meets the 7-member requirement
      const meetsRequirement = onlineCount >= this.REQUIRED_ONLINE_MEMBERS;

      return {
        totalMembers: members.length,
        onlineMembers: onlineCount,
        meetsRequirement,
        members
      };
    } catch (error) {
      console.error('Error getting Circle of Trust status:', error);
      return null;
    }
  }

  /**
   * Add a user to Circle of Trust
   */
  public async addMemberToCircle(memberId: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Check if already in Circle of Trust
      const { data: existingMembers } = await client.models.CircleOfTrustMember.list({
        filter: {
          userId: { eq: user.userId },
          memberId: { eq: memberId }
        }
      });

      if (existingMembers.length > 0) {
        return true; // Already a member
      }

      // Add to Circle of Trust
      await client.models.CircleOfTrustMember.create({
        userId: user.userId,
        memberId,
        addedAt: new Date().toISOString(),
        owner: user.userId
      });

      return true;
    } catch (error) {
      console.error('Error adding member to Circle of Trust:', error);
      return false;
    }
  }

  /**
   * Remove a user from Circle of Trust
   */
  public async removeMemberFromCircle(memberId: string): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Find the membership
      const { data: existingMembers } = await client.models.CircleOfTrustMember.list({
        filter: {
          userId: { eq: user.userId },
          memberId: { eq: memberId }
        }
      });

      if (existingMembers.length === 0) {
        return true; // Not a member
      }

      // Remove from Circle of Trust
      await client.models.CircleOfTrustMember.delete({
        id: existingMembers[0].id
      });

      return true;
    } catch (error) {
      console.error('Error removing member from Circle of Trust:', error);
      return false;
    }
  }

  /**
   * Check if Circle of Trust meets the 7-member requirement
   */
  public async meetsCircleOfTrustRequirement(userId?: string): Promise<boolean> {
    try {
      const status = await this.getCircleOfTrustStatus(userId);
      return status?.meetsRequirement || false;
    } catch (error) {
      console.error('Error checking Circle of Trust requirement:', error);
      return false;
    }
  }

  /**
   * Get number of online members in Circle of Trust
   */
  public async getOnlineMembersCount(userId?: string): Promise<number> {
    try {
      const status = await this.getCircleOfTrustStatus(userId);
      return status?.onlineMembers || 0;
    } catch (error) {
      console.error('Error getting online members count:', error);
      return 0;
    }
  }

  /**
   * Get Circle of Trust boost multiplier
   * 0.142857142857 per member, up to 7 members (total 1.0)
   */
  public async getCircleOfTrustBoost(userId?: string): Promise<number> {
    try {
      const onlineCount = await this.getOnlineMembersCount(userId);
      const boostPerMember = 0.142857142857; // 1/7
      return Math.min(onlineCount, 7) * boostPerMember;
    } catch (error) {
      console.error('Error calculating Circle of Trust boost:', error);
      return 0;
    }
  }

  /**
   * Get suggested users to add to Circle of Trust
   */
  public async getSuggestedMembers(limit: number = 10): Promise<any[]> {
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get current Circle of Trust members
      const { data: cotMembers } = await client.models.CircleOfTrustMember.list({
        filter: {
          userId: { eq: user.userId }
        }
      });

      const currentMemberIds = cotMembers.map(m => m.memberId);

      // Get bonds (friends) who aren't in Circle of Trust yet
      const { data: bonds } = await client.models.Bond.list({
        filter: {
          userId: { eq: user.userId },
          status: { eq: 'active' }
        }
      });

      const suggestedMembers = [];
      
      for (const bond of bonds) {
        // Skip if already in Circle of Trust
        if (currentMemberIds.includes(bond.bondedUserId)) {
          continue;
        }

        // Get user info
        const { data: userData } = await client.models.User.list({
          filter: { id: { eq: bond.bondedUserId } }
        });

        if (userData.length === 0) {
          continue;
        }

        suggestedMembers.push({
          userId: bond.bondedUserId,
          username: userData[0].username || 'Unknown',
          profilePicture: userData[0].profilePicture,
          totalCO: userData[0].totalCOEarned || 0
        });

        if (suggestedMembers.length >= limit) {
          break;
        }
      }

      return suggestedMembers;
    } catch (error) {
      console.error('Error getting suggested members:', error);
      return [];
    }
  }
}

export default CircleOfTrustService.getInstance();
