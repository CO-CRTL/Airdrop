/**
 * PrivacyFirstSessionService
 * No-cookies session management based on on-chain data
 * Server-side sessions only, wallet-based authentication
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface PrivacySession {
  sessionId: string;
  walletAddress: string;
  signature: string;
  onChainProof: string;
  expiresAt: Date;
  createdAt: Date;
  lastActivity: Date;
}

export interface SessionValidationResult {
  valid: boolean;
  walletAddress?: string;
  needsRefresh?: boolean;
  error?: string;
}

class PrivacyFirstSessionService {
  private static instance: PrivacyFirstSessionService;
  private readonly SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours
  private readonly REFRESH_THRESHOLD_MS = 60 * 60 * 1000; // 1 hour before expiry

  private constructor() {}

  public static getInstance(): PrivacyFirstSessionService {
    if (!PrivacyFirstSessionService.instance) {
      PrivacyFirstSessionService.instance = new PrivacyFirstSessionService();
    }
    return PrivacyFirstSessionService.instance;
  }

  /**
   * Create new privacy-first session
   */
  public async createSession(
    walletAddress: string,
    signature: string,
    message: string
  ): Promise<{
    success: boolean;
    sessionId?: string;
    expiresAt?: Date;
    error?: string;
  }> {
    try {
      // Verify on-chain signature
      const isValidSignature = await this.verifyOnChainSignature(
        walletAddress,
        message,
        signature
      );

      if (!isValidSignature) {
        return {
          success: false,
          error: 'Invalid on-chain signature'
        };
      }

      // Generate session ID
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + this.SESSION_DURATION_MS);

      // Generate on-chain proof
      const onChainProof = await this.generateOnChainProof(
        walletAddress,
        signature,
        message
      );

      // Create session
      const session: PrivacySession = {
        sessionId,
        walletAddress,
        signature,
        onChainProof,
        expiresAt,
        createdAt: now,
        lastActivity: now
      };

      // Store session server-side
      await this.storeSession(session);

      return {
        success: true,
        sessionId,
        expiresAt
      };

    } catch (error) {
      console.error('Error creating session:', error);
      return {
        success: false,
        error: 'Failed to create session'
      };
    }
  }

  /**
   * Validate existing session
   */
  public async validateSession(sessionId: string): Promise<SessionValidationResult> {
    try {
      const session = await this.getSession(sessionId);

      if (!session) {
        return {
          valid: false,
          error: 'Session not found'
        };
      }

      // Check if session expired
      if (new Date() > session.expiresAt) {
        await this.deleteSession(sessionId);
        return {
          valid: false,
          error: 'Session expired'
        };
      }

      // Check if needs refresh
      const timeUntilExpiry = session.expiresAt.getTime() - new Date().getTime();
      const needsRefresh = timeUntilExpiry < this.REFRESH_THRESHOLD_MS;

      // Update last activity
      await this.updateLastActivity(sessionId);

      return {
        valid: true,
        walletAddress: session.walletAddress,
        needsRefresh
      };

    } catch (error) {
      console.error('Error validating session:', error);
      return {
        valid: false,
        error: 'Session validation failed'
      };
    }
  }

  /**
   * Refresh session (extend expiry)
   */
  public async refreshSession(sessionId: string): Promise<{
    success: boolean;
    newExpiresAt?: Date;
    error?: string;
  }> {
    try {
      const session = await this.getSession(sessionId);

      if (!session) {
        return {
          success: false,
          error: 'Session not found'
        };
      }

      // Extend session by 24 hours
      const newExpiresAt = new Date(Date.now() + this.SESSION_DURATION_MS);

      // Update session
      await this.updateSessionExpiry(sessionId, newExpiresAt);

      return {
        success: true,
        newExpiresAt
      };

    } catch (error) {
      console.error('Error refreshing session:', error);
      return {
        success: false,
        error: 'Failed to refresh session'
      };
    }
  }

  /**
   * Delete session
   */
  public async deleteSession(sessionId: string): Promise<boolean> {
    try {
      await client.models.PrivacySession.delete({
        sessionId
      });
      return true;
    } catch (error) {
      console.error('Error deleting session:', error);
      return false;
    }
  }

  /**
   * Get session by ID
   */
  private async getSession(sessionId: string): Promise<PrivacySession | null> {
    try {
      const result = await client.models.PrivacySession.list({
        filter: { sessionId: { eq: sessionId } }
      });

      if (result.data && result.data.length > 0) {
        const session = result.data[0];
        return {
          sessionId: session.sessionId,
          walletAddress: session.walletAddress,
          signature: session.signature,
          onChainProof: session.onChainProof,
          expiresAt: new Date(session.expiresAt),
          createdAt: new Date(session.createdAt),
          lastActivity: new Date(session.lastActivity)
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  }

  /**
   * Store session server-side
   */
  private async storeSession(session: PrivacySession): Promise<void> {
    try {
      await client.models.PrivacySession.create({
        sessionId: session.sessionId,
        walletAddress: session.walletAddress,
        signature: session.signature,
        onChainProof: session.onChainProof,
        expiresAt: session.expiresAt.toISOString(),
        createdAt: session.createdAt.toISOString(),
        lastActivity: session.lastActivity.toISOString()
      });
    } catch (error) {
      console.error('Error storing session:', error);
      throw error;
    }
  }

  /**
   * Update session expiry
   */
  private async updateSessionExpiry(sessionId: string, newExpiresAt: Date): Promise<void> {
    try {
      await client.models.PrivacySession.update({
        sessionId,
        expiresAt: newExpiresAt.toISOString()
      });
    } catch (error) {
      console.error('Error updating session expiry:', error);
      throw error;
    }
  }

  /**
   * Update last activity
   */
  private async updateLastActivity(sessionId: string): Promise<void> {
    try {
      await client.models.PrivacySession.update({
        sessionId,
        lastActivity: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error updating last activity:', error);
      throw error;
    }
  }

  /**
   * Verify on-chain signature
   */
  private async verifyOnChainSignature(
    walletAddress: string,
    message: string,
    signature: string
  ): Promise<boolean> {
    try {
      // In a real implementation, this would verify the signature against the Cardano blockchain
      // For now, we'll do basic validation
      return signature.length >= 64 && message.includes('Cardano Online');
    } catch (error) {
      console.error('Error verifying on-chain signature:', error);
      return false;
    }
  }

  /**
   * Generate on-chain proof
   */
  private async generateOnChainProof(
    walletAddress: string,
    signature: string,
    message: string
  ): Promise<string> {
    const proofData = {
      walletAddress,
      signature,
      message,
      timestamp: Date.now()
    };
    
    return `proof_${Buffer.from(JSON.stringify(proofData)).toString('base64')}`;
  }

  /**
   * Clean up expired sessions
   */
  public async cleanupExpiredSessions(): Promise<number> {
    try {
      const now = new Date();
      const result = await client.models.PrivacySession.list({
        filter: { expiresAt: { le: now.toISOString() } }
      });

      let deletedCount = 0;
      for (const session of result.data || []) {
        await this.deleteSession(session.sessionId);
        deletedCount++;
      }

      return deletedCount;
    } catch (error) {
      console.error('Error cleaning up expired sessions:', error);
      return 0;
    }
  }

  /**
   * Get session statistics
   */
  public async getSessionStats(): Promise<{
    totalSessions: number;
    activeSessions: number;
    expiredSessions: number;
  }> {
    try {
      const allSessions = await client.models.PrivacySession.list();
      const now = new Date();
      
      let activeSessions = 0;
      let expiredSessions = 0;

      for (const session of allSessions.data || []) {
        if (new Date(session.expiresAt) > now) {
          activeSessions++;
        } else {
          expiredSessions++;
        }
      }

      return {
        totalSessions: allSessions.data?.length || 0,
        activeSessions,
        expiredSessions
      };
    } catch (error) {
      console.error('Error getting session stats:', error);
      return {
        totalSessions: 0,
        activeSessions: 0,
        expiredSessions: 0
      };
    }
  }
}

export default PrivacyFirstSessionService;
