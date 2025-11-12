/**
 * Login Stats Archive Service
 * 
 * Archives login screen stats for each epoch
 * Separate from trophy leaderboard
 * Tracks login metrics, OAuth connections, user activity per epoch
 */

import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';
import RealTimeEpochService from './RealTimeEpochService';

const client = generateClient<Schema>();

export interface LoginStats {
  epoch: number;
  epochStart: Date;
  epochEnd: Date;
  totalLogins: number;
  uniqueUsers: number;
  oauthConnections: number;
  newOAuthConnections: number;
  loginMethods: {
    wallet: number;
    oauth: number;
    email: number;
    other: number;
  };
  topOAuthProviders: Array<{
    providerId: string;
    connections: number;
  }>;
  averageSessionDuration: number; // minutes
  peakLoginTimes: Array<{
    hour: number;
    logins: number;
  }>;
  archivedAt: Date;
}

export default class LoginStatsArchiveService {
  private static instance: LoginStatsArchiveService;
  private archives: Map<number, LoginStats> = new Map();

  private constructor() {}

  public static getInstance(): LoginStatsArchiveService {
    if (!LoginStatsArchiveService.instance) {
      LoginStatsArchiveService.instance = new LoginStatsArchiveService();
    }
    return LoginStatsArchiveService.instance;
  }

  /**
   * Archive login stats for current epoch
   */
  async archiveEpochStats(epoch: number): Promise<LoginStats | null> {
    try {
      const epochService = RealTimeEpochService.getInstance();
      const epochInfo = await epochService.getCurrentEpoch();
      
      if (epochInfo.epoch !== epoch) {
        console.warn(`Epoch mismatch: requested ${epoch}, current ${epochInfo.epoch}`);
      }

      const epochStart = epochInfo.epochStart;
      const epochEnd = epochInfo.epochEnd;

      // Get login logs for this epoch
      const { data: loginLogs } = await client.models.LoginLog?.list({
        filter: {
          loggedInAt: {
            ge: epochStart.toISOString(),
            le: epochEnd.toISOString(),
          },
        },
        limit: 10000,
      }) || { data: [] };

      // Get OAuth connections for this epoch
      const { data: oauthConnections } = await client.models.OAuthConnection.list({
        filter: {
          connectedAt: {
            ge: epochStart.toISOString(),
            le: epochEnd.toISOString(),
          },
        },
        limit: 10000,
      });

      // Calculate stats
      const uniqueUsers = new Set(loginLogs?.map((log: any) => log.userId) || []).size;
      const totalLogins = loginLogs?.length || 0;

      // Login methods breakdown
      const loginMethods = {
        wallet: loginLogs?.filter((log: any) => log.method === 'wallet').length || 0,
        oauth: loginLogs?.filter((log: any) => log.method === 'oauth').length || 0,
        email: loginLogs?.filter((log: any) => log.method === 'email').length || 0,
        other: loginLogs?.filter((log: any) => log.method === 'other').length || 0,
      };

      // OAuth provider breakdown
      const providerMap = new Map<string, number>();
      oauthConnections?.forEach((conn: any) => {
        const provider = conn.provider || 'unknown';
        providerMap.set(provider, (providerMap.get(provider) || 0) + 1);
      });

      const topOAuthProviders = Array.from(providerMap.entries())
        .map(([providerId, connections]) => ({ providerId, connections }))
        .sort((a, b) => b.connections - a.connections)
        .slice(0, 10);

      // Calculate average session duration
      const sessions = loginLogs?.filter((log: any) => log.sessionDuration) || [];
      const averageSessionDuration =
        sessions.length > 0
          ? sessions.reduce((sum: number, log: any) => sum + (log.sessionDuration || 0), 0) /
            sessions.length
          : 0;

      // Peak login times (by hour)
      const hourMap = new Map<number, number>();
      loginLogs?.forEach((log: any) => {
        const hour = new Date(log.loggedInAt).getHours();
        hourMap.set(hour, (hourMap.get(hour) || 0) + 1);
      });

      const peakLoginTimes = Array.from(hourMap.entries())
        .map(([hour, logins]) => ({ hour, logins }))
        .sort((a, b) => b.logins - a.logins)
        .slice(0, 24);

      const stats: LoginStats = {
        epoch,
        epochStart,
        epochEnd,
        totalLogins,
        uniqueUsers,
        oauthConnections: oauthConnections?.length || 0,
        newOAuthConnections: oauthConnections?.length || 0, // New in this epoch
        loginMethods,
        topOAuthProviders,
        averageSessionDuration,
        peakLoginTimes,
        archivedAt: new Date(),
      };

      // Store archive
      this.archives.set(epoch, stats);

      // In production, would save to database
      // await client.models.EpochLoginStats.create(stats);

      return stats;
    } catch (error) {
      console.error('Error archiving epoch login stats:', error);
      return null;
    }
  }

  /**
   * Get archived login stats for an epoch
   */
  async getEpochStats(epoch: number): Promise<LoginStats | null> {
    // Check cache
    if (this.archives.has(epoch)) {
      return this.archives.get(epoch)!;
    }

    // In production, would fetch from database
    // const { data } = await client.models.EpochLoginStats.list({
    //   filter: { epoch: { eq: epoch } },
    // });
    // return data?.[0] || null;

    return null;
  }

  /**
   * Get all archived epochs
   */
  async getAllArchivedEpochs(): Promise<LoginStats[]> {
    return Array.from(this.archives.values()).sort(
      (a, b) => b.epoch - a.epoch
    );
  }

  /**
   * Auto-archive stats when epoch ends
   */
  async autoArchiveOnEpochEnd(): Promise<void> {
    try {
      const epochService = RealTimeEpochService.getInstance();
      const epochInfo = await epochService.getCurrentEpoch();
      
      // Check if we've already archived this epoch
      const existing = await this.getEpochStats(epochInfo.epoch);
      if (existing) {
        return; // Already archived
      }

      // Archive previous epoch
      await this.archiveEpochStats(epochInfo.epoch - 1);
    } catch (error) {
      console.error('Error auto-archiving epoch stats:', error);
    }
  }
}

