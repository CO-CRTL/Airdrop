import AsyncStorage from '@react-native-async-storage/async-storage';
import AgeVerificationService from './AgeVerificationService';
import AccountCodeService from './AccountCodeService';

export interface TeacherModeSettings {
  isTeacherMode: boolean;
  teacherId: string;
  requiresParentApproval: boolean;
  withdrawalAgeRestriction: number; // Default 21
  canSetTimeouts: boolean;
  maxTimeoutDays: number; // Default 7
  canViewChildActivity: boolean;
  canModifyChildSettings: boolean;
}

export interface ParentApprovalRequest {
  id: string;
  childId: string;
  teacherId: string;
  requestType: 'withdrawal' | 'timeout_extension' | 'setting_change';
  amount?: number;
  description: string;
  requestedAt: Date;
  status: 'pending' | 'approved' | 'rejected';
  parentResponse?: {
    approved: boolean;
    respondedAt: Date;
    comment?: string;
  };
}

class TeacherModeService {
  private static instance: TeacherModeService;
  private readonly STORAGE_KEY = 'teacher_mode_settings';
  private readonly APPROVAL_REQUESTS_KEY = 'parent_approval_requests';

  private constructor() {}

  public static getInstance(): TeacherModeService {
    if (!TeacherModeService.instance) {
      TeacherModeService.instance = new TeacherModeService();
    }
    return TeacherModeService.instance;
  }

  /**
   * Enable teacher mode for a user
   */
  public async enableTeacherMode(
    teacherId: string,
    settings?: Partial<TeacherModeSettings>
  ): Promise<TeacherModeSettings> {
    const defaultSettings: TeacherModeSettings = {
      isTeacherMode: true,
      teacherId,
      requiresParentApproval: true,
      withdrawalAgeRestriction: 21,
      canSetTimeouts: true,
      maxTimeoutDays: 7,
      canViewChildActivity: true,
      canModifyChildSettings: false,
      ...settings,
    };

    await AsyncStorage.setItem(`${this.STORAGE_KEY}_${teacherId}`, JSON.stringify(defaultSettings));
    return defaultSettings;
  }

  /**
   * Disable teacher mode for a user
   */
  public async disableTeacherMode(teacherId: string): Promise<void> {
    await AsyncStorage.removeItem(`${this.STORAGE_KEY}_${teacherId}`);
  }

  /**
   * Get teacher mode settings
   */
  public async getTeacherModeSettings(teacherId: string): Promise<TeacherModeSettings | null> {
    try {
      const data = await AsyncStorage.getItem(`${this.STORAGE_KEY}_${teacherId}`);
      if (!data) return null;

      const settings: TeacherModeSettings = JSON.parse(data);
      return settings;
    } catch (error) {
      console.error('Error getting teacher mode settings:', error);
      return null;
    }
  }

  /**
   * Check if user is in teacher mode
   */
  public async isTeacherMode(teacherId: string): Promise<boolean> {
    const settings = await this.getTeacherModeSettings(teacherId);
    return settings?.isTeacherMode || false;
  }

  /**
   * Check if teacher can approve withdrawal for child
   */
  public async canApproveWithdrawal(
    teacherId: string,
    childId: string,
    amount: number
  ): Promise<{
    canApprove: boolean;
    requiresParentApproval: boolean;
    reason?: string;
  }> {
    try {
      const teacherSettings = await this.getTeacherModeSettings(teacherId);
      if (!teacherSettings?.isTeacherMode) {
        return {
          canApprove: false,
          requiresParentApproval: true,
          reason: 'Not in teacher mode',
        };
      }

      // Check child's age verification
      const childVerification = await AgeVerificationService.getInstance().getAgeVerification();
      if (!childVerification || !childVerification.isVerified) {
        return {
          canApprove: false,
          requiresParentApproval: true,
          reason: 'Child age not verified',
        };
      }

      const childAge = childVerification.age || 0;

      // Check age restriction
      if (childAge < teacherSettings.withdrawalAgeRestriction) {
        return {
          canApprove: false,
          requiresParentApproval: teacherSettings.requiresParentApproval,
          reason: `Child must be ${teacherSettings.withdrawalAgeRestriction} or older`,
        };
      }

      // Check if parent approval is required
      if (teacherSettings.requiresParentApproval) {
        return {
          canApprove: false,
          requiresParentApproval: true,
          reason: 'Parent approval required for teacher mode',
        };
      }

      return {
        canApprove: true,
        requiresParentApproval: false,
      };
    } catch (error) {
      console.error('Error checking withdrawal approval:', error);
      return {
        canApprove: false,
        requiresParentApproval: true,
        reason: 'Error checking approval status',
      };
    }
  }

  /**
   * Request parent approval for withdrawal
   */
  public async requestParentApproval(
    teacherId: string,
    childId: string,
    requestType: 'withdrawal' | 'timeout_extension' | 'setting_change',
    description: string,
    amount?: number
  ): Promise<ParentApprovalRequest> {
    const request: ParentApprovalRequest = {
      id: `req_${Date.now()}`,
      childId,
      teacherId,
      requestType,
      amount,
      description,
      requestedAt: new Date(),
      status: 'pending',
    };

    // Store the request
    const existingRequests = await this.getParentApprovalRequests(teacherId);
    const updatedRequests = [...existingRequests, request];
    await AsyncStorage.setItem(`${this.APPROVAL_REQUESTS_KEY}_${teacherId}`, JSON.stringify(updatedRequests));

    return request;
  }

  /**
   * Get parent approval requests for a teacher
   */
  public async getParentApprovalRequests(teacherId: string): Promise<ParentApprovalRequest[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.APPROVAL_REQUESTS_KEY}_${teacherId}`);
      if (!data) return [];

      const requests: ParentApprovalRequest[] = JSON.parse(data);
      return requests.map(req => ({
        ...req,
        requestedAt: new Date(req.requestedAt),
        parentResponse: req.parentResponse ? {
          ...req.parentResponse,
          respondedAt: new Date(req.parentResponse.respondedAt),
        } : undefined,
      }));
    } catch (error) {
      console.error('Error getting parent approval requests:', error);
      return [];
    }
  }

  /**
   * Respond to parent approval request
   */
  public async respondToApprovalRequest(
    teacherId: string,
    requestId: string,
    approved: boolean,
    comment?: string
  ): Promise<boolean> {
    try {
      const requests = await this.getParentApprovalRequests(teacherId);
      const requestIndex = requests.findIndex(req => req.id === requestId);
      
      if (requestIndex === -1) return false;

      requests[requestIndex].status = approved ? 'approved' : 'rejected';
      requests[requestIndex].parentResponse = {
        approved,
        respondedAt: new Date(),
        comment,
      };

      await AsyncStorage.setItem(`${this.APPROVAL_REQUESTS_KEY}_${teacherId}`, JSON.stringify(requests));
      return true;
    } catch (error) {
      console.error('Error responding to approval request:', error);
      return false;
    }
  }

  /**
   * Check if teacher can set timeout for child
   */
  public async canSetTimeout(
    teacherId: string,
    childId: string,
    timeoutDays: number
  ): Promise<{
    canSet: boolean;
    maxDays: number;
    reason?: string;
  }> {
    try {
      const teacherSettings = await this.getTeacherModeSettings(teacherId);
      if (!teacherSettings?.isTeacherMode) {
        return {
          canSet: false,
          maxDays: 0,
          reason: 'Not in teacher mode',
        };
      }

      if (!teacherSettings.canSetTimeouts) {
        return {
          canSet: false,
          maxDays: 0,
          reason: 'Timeout setting not allowed',
        };
      }

      if (timeoutDays > teacherSettings.maxTimeoutDays) {
        return {
          canSet: false,
          maxDays: teacherSettings.maxTimeoutDays,
          reason: `Maximum timeout duration is ${teacherSettings.maxTimeoutDays} days`,
        };
      }

      return {
        canSet: true,
        maxDays: teacherSettings.maxTimeoutDays,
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
   * Get teacher mode summary
   */
  public async getTeacherModeSummary(teacherId: string): Promise<{
    isTeacherMode: boolean;
    linkedChildren: number;
    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
  }> {
    try {
      const teacherSettings = await this.getTeacherModeSettings(teacherId);
      const linkedChildren = await AccountCodeService.getInstance().getLinkedChildren(teacherId);
      const requests = await this.getParentApprovalRequests(teacherId);

      const pendingRequests = requests.filter(req => req.status === 'pending').length;
      const approvedRequests = requests.filter(req => req.status === 'approved').length;
      const rejectedRequests = requests.filter(req => req.status === 'rejected').length;

      return {
        isTeacherMode: teacherSettings?.isTeacherMode || false,
        linkedChildren: linkedChildren.length,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
      };
    } catch (error) {
      console.error('Error getting teacher mode summary:', error);
      return {
        isTeacherMode: false,
        linkedChildren: 0,
        pendingRequests: 0,
        approvedRequests: 0,
        rejectedRequests: 0,
      };
    }
  }

  /**
   * Update teacher mode settings
   */
  public async updateTeacherModeSettings(
    teacherId: string,
    updates: Partial<TeacherModeSettings>
  ): Promise<boolean> {
    try {
      const currentSettings = await this.getTeacherModeSettings(teacherId);
      if (!currentSettings) return false;

      const updatedSettings = { ...currentSettings, ...updates };
      await AsyncStorage.setItem(`${this.STORAGE_KEY}_${teacherId}`, JSON.stringify(updatedSettings));
      return true;
    } catch (error) {
      console.error('Error updating teacher mode settings:', error);
      return false;
    }
  }
}

export default TeacherModeService;
