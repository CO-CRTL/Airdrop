/**
 * Cloud Provider Health Monitor Service
 * Periodically checks for key expirations and OAuth requirement issues
 * Integrates with existing system
 */

import CloudProviderKeyManagementService from './CloudProviderKeyManagementService';
import OAuthProviderRequirementService from './OAuthProviderRequirementService';
import MultiProviderService from './MultiProviderService';
import NotificationService from './NotificationService';

class CloudProviderHealthMonitorService {
  private static instance: CloudProviderHealthMonitorService;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private readonly CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // Check daily

  private constructor() {}

  public static getInstance(): CloudProviderHealthMonitorService {
    if (!CloudProviderHealthMonitorService.instance) {
      CloudProviderHealthMonitorService.instance = new CloudProviderHealthMonitorService();
    }
    return CloudProviderHealthMonitorService.instance;
  }

  /**
   * Start monitoring for all users
   */
  startMonitoring(): void {
    if (this.monitoringInterval) {
      return; // Already monitoring
    }

    // Check immediately
    this.checkAllUsers();

    // Then check periodically
    this.monitoringInterval = setInterval(() => {
      this.checkAllUsers();
    }, this.CHECK_INTERVAL_MS);
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  /**
   * Check health for a specific user
   */
  async checkUserHealth(userId: string): Promise<{
    expiringKeys: number;
    expiredKeys: number;
    requirementIssues: number;
    notifications: number;
  }> {
    const keyService = CloudProviderKeyManagementService.getInstance();
    const requirementService = OAuthProviderRequirementService.getInstance();
    const providerService = MultiProviderService.getInstance();
    const notificationService = NotificationService.getInstance();

    // Check key expirations
    const keyNotifications = await keyService.checkKeyExpirations(userId);
    const expiredKeys = keyNotifications.filter(n => n.daysRemaining <= 0).length;
    const expiringKeys = keyNotifications.filter(n => n.daysRemaining > 0).length;

    // Check requirement issues
    const requirements = await requirementService.getUserRequirementStatus(userId);
    const requirementIssues = requirements.filter(
      r => r.status === 'non_compliant' || r.status === 'suspended'
    ).length;

    // Send notifications for expiring keys
    for (const notification of keyNotifications) {
      if (notification.actionRequired === 'contact_oauth_provider') {
        await notificationService.sendNotification(
          userId,
          'warning',
          'API Key Expiring',
          `Your ${notification.provider} API key expires in ${notification.daysRemaining} days. Please contact your ${notification.oauthProvider} OAuth provider to renew it.`,
          {
            keyId: notification.keyId,
            provider: notification.provider,
            oauthProvider: notification.oauthProvider,
            daysRemaining: notification.daysRemaining,
            action: 'contact_oauth_provider',
          }
        );
      }
    }

    // Get provider health summary
    const health = await providerService.checkProviderHealth(userId);

    return {
      expiringKeys: health.expiringKeys,
      expiredKeys: health.expiredKeys,
      requirementIssues: health.requirementIssues,
      notifications: keyNotifications.length,
    };
  }

  /**
   * Check all active users
   */
  private async checkAllUsers(): Promise<void> {
    // In production, this would fetch all active user IDs from database
    // For now, we'll just log that monitoring is running
    console.log('Cloud Provider Health Monitor: Checking all users...');
    
    // This would iterate through all users and check their health
    // const users = await getAllActiveUsers();
    // for (const userId of users) {
    //   await this.checkUserHealth(userId);
    // }
  }
}

export default CloudProviderHealthMonitorService.getInstance();


