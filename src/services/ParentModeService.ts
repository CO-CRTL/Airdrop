import AsyncStorage from '@react-native-async-storage/async-storage';
import AgeVerificationService from './AgeVerificationService';
import AccountCodeService from './AccountCodeService';
import ParentalControlsService from './ParentalControlsService';

export interface ParentModeSettings {
  isParentMode: boolean;
  parentId: string;
  canApproveWithdrawals: boolean;
  canSetTimeouts: boolean;
  maxTimeoutDays: number; // Default 30
  canViewChildActivity: boolean;
  canModifyChildSettings: boolean;
  canCreateChildAccounts: boolean;
  requiresAgeVerification: boolean;
  withdrawalAgeRestriction: number; // Default 18
}

export interface ChildAccountSummary {
  childId: string;
  childName: string;
  age: number;
  linkedAt: Date;
  isTimedOut: boolean;
  timeoutEndsAt?: Date;
  canWithdraw: boolean;
  lastActivity: Date;
  totalEarnings: number;
  totalWithdrawals: number;
}

export interface ParentDashboard {
  totalChildren: number;
  activeChildren: number;
  timedOutChildren: number;
  totalEarnings: number;
  totalWithdrawals: number;
  recentActivity: ChildAccountSummary[];
  pendingApprovals: number;
}

class ParentModeService {
  private static instance: ParentModeService;
  private readonly STORAGE_KEY = 'parent_mode_settings';
  private readonly CHILD_SUMMARIES_KEY = 'child_account_summaries';

  private constructor() {}

  public static getInstance(): ParentModeService {
    if (!ParentModeService.instance) {
      ParentModeService.instance = new ParentModeService();
    }
    return ParentModeService.instance;
  }

  /**
   * Enable parent mode for a user
   */
  public async enableParentMode(
    parentId: string,
    settings?: Partial<ParentModeSettings>
  ): Promise<ParentModeSettings> {
    const defaultSettings: ParentModeSettings = {
      isParentMode: true,
      parentId,
      canApproveWithdrawals: true,
      canSetTimeouts: true,
      maxTimeoutDays: 30,
      canViewChildActivity: true,
      canModifyChildSettings: true,
      canCreateChildAccounts: true,
      requiresAgeVerification: true,
      withdrawalAgeRestriction: 18,
      ...settings,
    };

    await AsyncStorage.setItem(`${this.STORAGE_KEY}_${parentId}`, JSON.stringify(defaultSettings));
    return defaultSettings;
  }

  /**
   * Disable parent mode for a user
   */
  public async disableParentMode(parentId: string): Promise<void> {
    await AsyncStorage.removeItem(`${this.STORAGE_KEY}_${parentId}`);
  }

  /**
   * Get parent mode settings
   */
  public async getParentModeSettings(parentId: string): Promise<ParentModeSettings | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${parentId}`);
      if (!data) return null;

      const settings: ParentModeSettings = JSON.parse(data);
      return settings;
    } catch (error) {
      console.error('Error getting parent mode settings:', error);
      return null;
    }
  }

  /**
   * Check if user is in parent mode
   */
  public async isParentMode(parentId: string): Promise<boolean> {
    const settings = await this.getParentModeSettings(parentId);
    return settings?.isParentMode || false;
  }

  /**
   * Get child account summaries for parent dashboard
   */
  public async getChildAccountSummaries(parentId: string): Promise<ChildAccountSummary[]> {
    try {
      const linkedChildren = await AccountCodeService.getInstance().getLinkedChildren(parentId);
      const summaries: ChildAccountSummary[] = [];

      for (const child of linkedChildren) {
        const timeout = await AccountCodeService.getInstance().getChildTimeout(child.childId);
        const ageVerification = await AgeVerificationService.getInstance().getAgeVerification();
        
        const summary: ChildAccountSummary = {
          childId: child.childId,
          childName: `Child ${child.childId.slice(-4)}`, // Use last 4 chars as identifier
          age: child.childAge,
          linkedAt: child.linkedAt,
          isTimedOut: timeout?.isActive || false,
          timeoutEndsAt: timeout?.endTime,
          canWithdraw: child.permissions.canWithdraw,
          lastActivity: new Date(), // This would come from actual activity tracking
          totalEarnings: 0, // This would come from actual earnings data
          totalWithdrawals: 0, // This would come from actual withdrawal data
        };

        summaries.push(summary);
      }

      return summaries;
    } catch (error) {
      console.error('Error getting child account summaries:', error);
      return [];
    }
  }

  /**
   * Get parent dashboard data
   */
  public async getParentDashboard(parentId: string): Promise<ParentDashboard> {
    try {
      const summaries = await this.getChildAccountSummaries(parentId);
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const activeChildren = summaries.filter(child => child.lastActivity > oneDayAgo);
      const timedOutChildren = summaries.filter(child => child.isTimedOut);
      
      const totalEarnings = summaries.reduce((sum, child) => sum + child.totalEarnings, 0);
      const totalWithdrawals = summaries.reduce((sum, child) => sum + child.totalWithdrawals, 0);
      
      const recentActivity = summaries
        .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
        .slice(0, 5);

      return {
        totalChildren: summaries.length,
        activeChildren: activeChildren.length,
        timedOutChildren: timedOutChildren.length,
        totalEarnings,
        totalWithdrawals,
        recentActivity,
        pendingApprovals: 0, // This would come from approval system
      };
    } catch (error) {
      console.error('Error getting parent dashboard:', error);
      return {
        totalChildren: 0,
        activeChildren: 0,
        timedOutChildren: 0,
        totalEarnings: 0,
        totalWithdrawals: 0,
        recentActivity: [],
        pendingApprovals: 0,
      };
    }
  }

  /**
   * Check if parent can approve withdrawal for child
   */
  public async canApproveWithdrawal(
    parentId: string,
    childId: string,
    amount: number
  ): Promise<{
    canApprove: boolean;
    reason?: string;
  }> {
    try {
      const parentSettings = await this.getParentModeSettings(parentId);
      if (!parentSettings?.isParentMode) {
        return {
          canApprove: false,
          reason: 'Not in parent mode',
        };
      }

      if (!parentSettings.canApproveWithdrawals) {
        return {
          canApprove: false,
          reason: 'Withdrawal approval not enabled',
        };
      }

      // Check child's age verification
      const childVerification = await AgeVerificationService.getInstance().getAgeVerification();
      if (!childVerification || !childVerification.isVerified) {
        return {
          canApprove: false,
          reason: 'Child age not verified',
        };
      }

      const childAge = childVerification.age || 0;

      // Check age restriction
      if (childAge < parentSettings.withdrawalAgeRestriction) {
        return {
          canApprove: false,
          reason: `Child must be ${parentSettings.withdrawalAgeRestriction} or older`,
        };
      }

      return {
        canApprove: true,
      };
    } catch (error) {
      console.error('Error checking withdrawal approval:', error);
      return {
        canApprove: false,
        reason: 'Error checking approval status',
      };
    }
  }

  /**
   * Check if parent can set timeout for child
   */
  public async canSetTimeout(
    parentId: string,
    childId: string,
    timeoutDays: number
  ): Promise<{
    canSet: boolean;
    maxDays: number;
    reason?: string;
  }> {
    try {
      const parentSettings = await this.getParentModeSettings(parentId);
      if (!parentSettings?.isParentMode) {
        return {
          canSet: false,
          maxDays: 0,
          reason: 'Not in parent mode',
        };
      }

      if (!parentSettings.canSetTimeouts) {
        return {
          canSet: false,
          maxDays: 0,
          reason: 'Timeout setting not allowed',
        };
      }

      if (timeoutDays > parentSettings.maxTimeoutDays) {
        return {
          canSet: false,
          maxDays: parentSettings.maxTimeoutDays,
          reason: `Maximum timeout duration is ${parentSettings.maxTimeoutDays} days`,
        };
      }

      return {
        canSet: true,
        maxDays: parentSettings.maxTimeoutDays,
      };
    } catch (error) {
      console.error('Error checking timeout permission:', error);
      return {
        canSet: false,
        maxDays: 0,
        reason: 'Error checking permissions',
      };
    }
  }

  /**
   * Create child account
   */
  public async createChildAccount(
    parentId: string,
    childName: string,
    birthDate: Date
  ): Promise<{
    success: boolean;
    childId?: string;
    error?: string;
  }> {
    try {
      const parentSettings = await this.getParentModeSettings(parentId);
      if (!parentSettings?.isParentMode) {
        return {
          success: false,
          error: 'Not in parent mode',
        };
      }

      if (!parentSettings.canCreateChildAccounts) {
        return {
          success: false,
          error: 'Child account creation not allowed',
        };
      }

      // Create child account using ParentalControlsService
      const childAccount = await ParentalControlsService.getInstance().createChildAccount(
        parentId,
        childName,
        birthDate
      );

      return {
        success: true,
        childId: childAccount.id,
      };
    } catch (error) {
      console.error('Error creating child account:', error);
      return {
        success: false,
        error: 'Failed to create child account',
      };
    }
  }

  /**
   * Update child account settings
   */
  public async updateChildAccountSettings(
    parentId: string,
    childId: string,
    settings: any
  ): Promise<boolean> {
    try {
      const parentSettings = await this.getParentModeSettings(parentId);
      if (!parentSettings?.isParentMode) {
        return false;
      }

      if (!parentSettings.canModifyChildSettings) {
        return false;
      }

      // Update child settings using ParentalControlsService
      const success = await ParentalControlsService.getInstance().updateChildControls(
        parentId,
        childId,
        settings
      );

      return success;
    } catch (error) {
      console.error('Error updating child account settings:', error);
      return false;
    }
  }

  /**
   * Get child activity report
   */
  public async getChildActivityReport(
    parentId: string,
    childId: string,
    days: number = 7
  ): Promise<{
    childName: string;
    totalActivity: number;
    dailyActivity: Array<{
      date: string;
      activity: number;
    }>;
    topFeatures: Array<{
      feature: string;
      usage: number;
    }>;
  }> {
    try {
      const parentSettings = await this.getParentModeSettings(parentId);
      if (!parentSettings?.isParentMode || !parentSettings.canViewChildActivity) {
        throw new Error('Parent mode not enabled or activity viewing not allowed');
      }

      // This would integrate with actual activity tracking
      // For now, return mock data
      const childName = `Child ${childId.slice(-4)}`;
      const dailyActivity = [];
      const now = new Date();
      
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        dailyActivity.push({
          date: date.toISOString().split('T')[0],
          activity: Math.floor(Math.random() * 100),
        });
      }

      return {
        childName,
        totalActivity: dailyActivity.reduce((sum, day) => sum + day.activity, 0),
        dailyActivity,
        topFeatures: [
          { feature: 'Educational Content', usage: 45 },
          { feature: 'Mining Activities', usage: 30 },
          { feature: 'Social Features', usage: 25 },
        ],
      };
    } catch (error) {
      console.error('Error getting child activity report:', error);
      throw error;
    }
  }

  /**
   * Update parent mode settings
   */
  public async updateParentModeSettings(
    parentId: string,
    updates: Partial<ParentModeSettings>
  ): Promise<boolean> {
    try {
      const currentSettings = await this.getParentModeSettings(parentId);
      if (!currentSettings) return false;

      const updatedSettings = { ...currentSettings, ...updates };
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${parentId}`, JSON.stringify(updatedSettings));
      return true;
    } catch (error) {
      console.error('Error updating parent mode settings:', error);
      return false;
    }
  }
}

export default ParentModeService;
