/**
 * QR Referral Service
 * Tracks QR code referrals for signups
 * - Anyone can generate a QR in the wallet
 * - Anyone signing up with your QR gets the referrals for the person joining
 * - No matter how many QRs you mint, you're shown on the login QR tab (leaderboard) once
 * - Follows epoch reset
 * - Shows "Referrals $:" on "24 Hours:" and "ALL Time:" flow
 */

import { client } from '../aws-config';
import RealTimeEpochService from './RealTimeEpochService';

export interface QRReferral {
  id: string;
  referrerUserId: string; // User who generated the QR
  referrerWalletAddress?: string;
  qrCodeId: string; // Unique ID for this QR code
  provider: 'google' | 'discord' | 'pinterest';
  createdAt: string;
  epochCreated: number;
  isActive: boolean;
}

export interface QRSignup {
  id: string;
  qrCodeId: string;
  referrerUserId: string;
  refereeUserId: string; // User who signed up via QR
  provider: 'google' | 'discord' | 'pinterest';
  signupAt: string;
  epochSignup: number;
  referralEarnings: number; // USD amount earned from this signup
}

export interface QRReferralStats {
  userId: string;
  username?: string;
  walletAddress?: string;
  totalSignups: number;
  signups24h: number;
  signupsAllTime: number;
  earnings24h: number; // USD
  earningsAllTime: number; // USD
  lastSignupAt?: string;
  epochCreated: number;
}

export interface QRLeaderboardEntry {
  userId: string;
  username?: string;
  walletAddress?: string;
  signups24h: number;
  signupsAllTime: number;
  earnings24h: number;
  earningsAllTime: number;
  rank: number;
}

class QRReferralService {
  private static instance: QRReferralService;
  private referrals: Map<string, QRReferral> = new Map();
  private signups: Map<string, QRSignup> = new Map();
  private readonly REFERRAL_EARNINGS_PER_SIGNUP = 5.0; // $5 per signup
  private epochService: RealTimeEpochService;

  private constructor() {
    this.epochService = RealTimeEpochService.getInstance();
  }

  public static getInstance(): QRReferralService {
    if (!QRReferralService.instance) {
      QRReferralService.instance = new QRReferralService();
    }
    return QRReferralService.instance;
  }

  /**
   * Generate a QR code for referrals
   * Anyone can add themselves easily with generating a QR in the wallet
   */
  async generateQRCode(
    userId: string,
    provider: 'google' | 'discord' | 'pinterest',
    walletAddress?: string
  ): Promise<{ qrCodeId: string; qrCodeUrl: string; qrData: any }> {
    try {
      const currentEpoch = this.epochService.getCurrentEpoch();
      const qrCodeId = `qr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const referral: QRReferral = {
        id: `ref_${qrCodeId}`,
        referrerUserId: userId,
        referrerWalletAddress: walletAddress,
        qrCodeId,
        provider,
        createdAt: new Date().toISOString(),
        epochCreated: currentEpoch,
        isActive: true,
      };

      this.referrals.set(referral.id, referral);

      // Generate QR code data
      const qrData = {
        type: 'qr_referral_signup',
        qrCodeId,
        referrerUserId: userId,
        provider,
        url: typeof window !== 'undefined' ? window.location.origin : 'https://app.trueco.io',
        timestamp: new Date().toISOString(),
      };

      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(JSON.stringify(qrData))}`;

      // Save to database
      await this.saveReferral(referral);

      return { qrCodeId, qrCodeUrl, qrData };
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  /**
   * Record a signup via QR code
   * Anyone signing up with your QR gets the referrals for the person joining
   * (unless clicking through another way via the app when logged in)
   */
  async recordSignup(
    qrCodeId: string,
    refereeUserId: string,
    provider: 'google' | 'discord' | 'pinterest'
  ): Promise<{ success: boolean; referralEarnings?: number; error?: string }> {
    try {
      // Find the referral
      const referral = Array.from(this.referrals.values()).find(r => r.qrCodeId === qrCodeId && r.isActive);
      
      if (!referral) {
        return { success: false, error: 'Invalid QR code' };
      }

      // Check if this user already signed up via this QR (prevent duplicates)
      const existingSignup = Array.from(this.signups.values()).find(
        s => s.qrCodeId === qrCodeId && s.refereeUserId === refereeUserId
      );

      if (existingSignup) {
        return { success: false, error: 'Already signed up via this QR code' };
      }

      const currentEpoch = this.epochService.getCurrentEpoch();
      const referralEarnings = this.REFERRAL_EARNINGS_PER_SIGNUP;

      const signup: QRSignup = {
        id: `signup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        qrCodeId,
        referrerUserId: referral.referrerUserId,
        refereeUserId,
        provider,
        signupAt: new Date().toISOString(),
        epochSignup: currentEpoch,
        referralEarnings,
      };

      this.signups.set(signup.id, signup);

      // Save to database
      await this.saveSignup(signup);

      return { success: true, referralEarnings };
    } catch (error) {
      console.error('Error recording signup:', error);
      return { success: false, error: 'Failed to record signup' };
    }
  }

  /**
   * Get referral stats for a user
   * No matter how many QRs you mint, you're shown on the login QR tab (leaderboard) once
   */
  async getUserReferralStats(userId: string): Promise<QRReferralStats | null> {
    try {
      const now = new Date();
      const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const currentEpoch = this.epochService.getCurrentEpoch();

      // Get all signups for this referrer
      const allSignups = Array.from(this.signups.values()).filter(
        s => s.referrerUserId === userId
      );

      // Get first QR creation epoch
      const firstReferral = Array.from(this.referrals.values())
        .filter(r => r.referrerUserId === userId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0];

      const epochCreated = firstReferral?.epochCreated || currentEpoch;

      // Filter signups by time
      const signups24h = allSignups.filter(
        s => new Date(s.signupAt).getTime() >= last24Hours.getTime()
      );
      const signupsAllTime = allSignups;

      // Calculate earnings
      const earnings24h = signups24h.reduce((sum, s) => sum + s.referralEarnings, 0);
      const earningsAllTime = signupsAllTime.reduce((sum, s) => sum + s.referralEarnings, 0);

      // Get last signup
      const lastSignup = allSignups.sort(
        (a, b) => new Date(b.signupAt).getTime() - new Date(a.signupAt).getTime()
      )[0];

      return {
        userId,
        totalSignups: allSignups.length,
        signups24h: signups24h.length,
        signupsAllTime: signupsAllTime.length,
        earnings24h,
        earningsAllTime,
        lastSignupAt: lastSignup?.signupAt,
        epochCreated,
      };
    } catch (error) {
      console.error('Error getting user referral stats:', error);
      return null;
    }
  }

  /**
   * Get leaderboard
   * Shows users ranked by referrals (shown once per user regardless of how many QRs they mint)
   * Follows epoch reset
   */
  async getLeaderboard(
    sortBy: 'signups24h' | 'signupsAllTime' | 'earnings24h' | 'earningsAllTime' = 'signupsAllTime'
  ): Promise<QRLeaderboardEntry[]> {
    try {
      // Get all unique referrers (no matter how many QRs you mint, shown once)
      const uniqueReferrers = new Set(
        Array.from(this.referrals.values())
          .filter(r => r.isActive)
          .map(r => r.referrerUserId)
      );

      // Get stats for each referrer
      const leaderboard: QRLeaderboardEntry[] = [];
      
      for (const userId of uniqueReferrers) {
        const stats = await this.getUserReferralStats(userId);
        if (stats) {
          leaderboard.push({
            userId: stats.userId,
            username: stats.username,
            walletAddress: stats.walletAddress,
            signups24h: stats.signups24h,
            signupsAllTime: stats.signupsAllTime,
            earnings24h: stats.earnings24h,
            earningsAllTime: stats.earningsAllTime,
            rank: 0, // Will be set after sorting
          });
        }
      }

      // Sort by selected metric
      leaderboard.sort((a, b) => {
        switch (sortBy) {
          case 'signups24h':
            return b.signups24h - a.signups24h;
          case 'signupsAllTime':
            return b.signupsAllTime - a.signupsAllTime;
          case 'earnings24h':
            return b.earnings24h - a.earnings24h;
          case 'earningsAllTime':
            return b.earningsAllTime - a.earningsAllTime;
          default:
            return b.signupsAllTime - a.signupsAllTime;
        }
      });

      // Set ranks
      leaderboard.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      return leaderboard;
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return [];
    }
  }

  /**
   * Handle epoch reset
   * Resets 24h stats but keeps all-time stats
   */
  async handleEpochReset(newEpoch: number): Promise<void> {
    try {
      // Epoch reset logic - 24h stats are calculated dynamically, so no reset needed
      // All-time stats persist across epochs
      console.log(`Epoch reset to ${newEpoch} - QR referral stats maintained`);
    } catch (error) {
      console.error('Error handling epoch reset:', error);
    }
  }

  /**
   * Save referral to database
   */
  private async saveReferral(referral: QRReferral): Promise<void> {
    try {
      // Save to AWS Amplify DataStore
      await client.models.QRReferral.create({
        id: referral.id,
        referrerUserId: referral.referrerUserId,
        referrerWalletAddress: referral.referrerWalletAddress,
        qrCodeId: referral.qrCodeId,
        provider: referral.provider,
        createdAt: referral.createdAt,
        epochCreated: referral.epochCreated,
        isActive: referral.isActive,
      });
    } catch (error) {
      console.error('Error saving referral:', error);
      // Continue even if save fails (offline mode)
    }
  }

  /**
   * Save signup to database
   */
  private async saveSignup(signup: QRSignup): Promise<void> {
    try {
      // Save to AWS Amplify DataStore
      await client.models.QRSignup.create({
        id: signup.id,
        qrCodeId: signup.qrCodeId,
        referrerUserId: signup.referrerUserId,
        refereeUserId: signup.refereeUserId,
        provider: signup.provider,
        signupAt: signup.signupAt,
        epochSignup: signup.epochSignup,
        referralEarnings: signup.referralEarnings,
      });
    } catch (error) {
      console.error('Error saving signup:', error);
      // Continue even if save fails (offline mode)
    }
  }

  /**
   * Get QR codes for a user
   */
  async getUserQRCodes(userId: string): Promise<QRReferral[]> {
    return Array.from(this.referrals.values()).filter(
      r => r.referrerUserId === userId && r.isActive
    );
  }
}

export default QRReferralService;




