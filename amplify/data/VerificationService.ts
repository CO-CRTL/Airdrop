import AdService from '../../src/services/AdService';
import HealthService from '../functions/HealthService';
import ClickService from '../../src/services/ClickService';
import DynamoDBService from './DynamoDBService';
import SettlementOrchestratorService from '../functions/SettlementOrchestratorService';
import { Auth } from 'aws-amplify';

export interface VerificationResult {
  success: boolean;
  error?: string;
  data?: {
    steps: number;
    clicks: number;
    timestamp: string;
  };
}

class VerificationService {
  private static instance: VerificationService;
  private isVerifying: boolean = false;

  private constructor() {}

  public static getInstance(): VerificationService {
    if (!VerificationService.instance) {
      VerificationService.instance = new VerificationService();
    }
    return VerificationService.instance;
  }

  public async startVerification(): Promise<VerificationResult> {
    if (this.isVerifying) {
      return { success: false, error: 'Verification already in progress' };
    }

    this.isVerifying = true;

    try {
      // Get current user
      const user = await Auth.currentAuthenticatedUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Start health tracking
      const healthTrackingStarted = await HealthService.startTracking();
      if (!healthTrackingStarted) {
        throw new Error('Failed to start health tracking');
      }

      // Show ad
      const adService = AdService.getInstance();
      const adWatched = await adService.showRewardedAd();
      if (!adWatched) {
        throw new Error('Failed to watch ad');
      }

      // Collect data
      const steps = HealthService.getNewSteps();
      const clicks = ClickService.getClickCount();
      const timestamp = new Date().toISOString();

      // Store data
      await DynamoDBService.createMiningRecord({
        userId: user.username,
        timestamp,
        type: 'walk',
        amount: steps
      });

      // Update user stats
      await DynamoDBService.updateUserStats({
        userId: user.username,
        totalSteps: steps,
        totalClicks: clicks,
        lastMined: timestamp
      });

      // Prepare data for daily settlement (only if ad was watched)
      await SettlementOrchestratorService.prepareDailyData(steps, clicks, true);

      return {
        success: true,
        data: {
          steps,
          clicks,
          timestamp
        }
      };
    } catch (error) {
      console.error('Verification error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    } finally {
      this.isVerifying = false;
      HealthService.stopTracking();
      ClickService.resetClickCount();
    }
  }

  public async checkVerificationStatus(): Promise<boolean> {
    return this.isVerifying;
  }
}

export default VerificationService.getInstance(); 