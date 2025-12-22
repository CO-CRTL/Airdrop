import type { Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import { uploadData } from 'aws-amplify/storage';
import type { Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

interface MiningVerificationData {
  userId: string;
  date: string;
  isVerified: boolean;
  adWatched: boolean;
  verificationTime: string;
  coEarned: number;
  settlementStatus: string;
}

interface SettlementData {
  date: string;
  totalUsers: number;
  totalCOEarned: number;
  verifiedUsers: MiningVerificationData[];
  settlementStatus: string;
  processedAt: string;
}

export const handler: Handler = async (event) => {
  try {
    // Only log in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('Daily settlement scheduler triggered');
    }
    
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    // Get all verified mining data from yesterday
    const { data: verifiedMiningData } = await client.models.MiningVerification.list({
      filter: {
        date: { eq: yesterday },
        isVerified: { eq: true },
        adWatched: { eq: true }
      }
    });

    if (!verifiedMiningData || verifiedMiningData.length === 0) {
      // Only log when there's no data in development
      if (process.env.NODE_ENV !== 'production') {
        console.log('No verified mining data found for settlement');
      }
      return {
        statusCode: 200,
        body: JSON.stringify({
          message: 'No verified mining data to settle',
          date: yesterday,
          totalUsers: 0
        })
      };
    }

    // Calculate settlement totals
    const totalUsers = verifiedMiningData.length;
    const totalCOEarned = verifiedMiningData.reduce((sum, data) => sum + (data.coEarned || 0), 0);

    // Prepare settlement data (steps/clicks removed - crypto-only mining)
    const settlementData: SettlementData = {
      date: yesterday,
      totalUsers,
      totalCOEarned,
      verifiedUsers: verifiedMiningData.map(data => ({
        userId: data.userId,
        date: data.date,
        isVerified: data.isVerified,
        adWatched: data.adWatched,
        verificationTime: data.verificationTime || '',
        coEarned: data.coEarned || 0,
        settlementStatus: data.settlementStatus || 'pending'
      })),
      settlementStatus: 'processing',
      processedAt: new Date().toISOString()
    };

    // Upload settlement data to S3
    const s3Key = `settlement-data/${yesterday}/settlement-${Date.now()}.json`;
    await uploadData({
      key: s3Key,
      data: JSON.stringify(settlementData, null, 2),
      options: {
        contentType: 'application/json',
        onProgress: ({ transferredBytes, totalBytes }) => {
          // Only log progress in development
          if (process.env.NODE_ENV !== 'production') {
            console.log(`Upload progress: ${transferredBytes}/${totalBytes}`);
          }
        }
      }
    });

    // Create daily settlement record (steps/clicks removed)
    await client.models.DailySettlement.create({
      date: yesterday,
      totalUsers,
      totalCOEarned,
      settlementStatus: 'processing',
      s3Bucket: 'mining-data-storage',
      s3Key,
      processedAt: new Date().toISOString()
    });

    // Update mining verification records with S3 key
    for (const miningData of verifiedMiningData) {
      await client.models.MiningVerification.update({
        id: miningData.id,
        settlementStatus: 'uploaded',
        s3Key
      });
    }

    // Only log success in development or when there are users
    if (process.env.NODE_ENV !== 'production' || totalUsers > 0) {
      console.log(`Settlement data uploaded successfully: ${s3Key}`);
      console.log(`Total users: ${totalUsers}, Total CO: ${totalCOEarned}`);
    }

    // === Create/update SettlementWindow for yesterday ===
    try {
      // Determine eligible users with a single query (cotOnlineCount == 7)
      const eligibleUserIds: string[] = [];
      try {
        const { data: eligibleUsers } = await client.models.User.list({
          filter: { cotOnlineCount: { eq: 7 } }
        });
        for (const u of eligibleUsers || []) {
          if ((u as any).id) eligibleUserIds.push((u as any).id);
        }
      } catch (eligErr) {
        console.error('Error querying eligible users by cotOnlineCount:', eligErr);
      }

      // Compute totalPoolAda from recorded airdrop pool for the window
      let totalPoolAda = 0;
      try {
        const { data: pools } = await client.models.AirdropPool.list({
          filter: { windowId: { eq: yesterday } }
        });
        totalPoolAda = (pools || []).reduce((sum, p: any) => sum + (p.amountAda || 0), 0);
      } catch (poolErr) {
        console.error('Error reading AirdropPool:', poolErr);
      }
      const isSettled = totalPoolAda >= 50; // enforce 50 ADA minimum per window

      // Upsert SettlementWindow (windowId = yesterday)
      // Upsert via list/update to avoid get() variability across clients
      const existingList = await client.models.SettlementWindow.list({ filter: { windowId: { eq: yesterday } } });
      if ((existingList.data || []).length > 0) {
        await client.models.SettlementWindow.update({
          id: yesterday,
          isSettled,
          settledAt: new Date().toISOString(),
          totalPoolAda,
          eligibleUserIds
        });
      } else {
        await client.models.SettlementWindow.create({
          windowId: yesterday,
          startDate: yesterday,
          endDate: yesterday,
          isSettled,
          settledAt: new Date().toISOString(),
          totalPoolAda,
          eligibleUserIds
        });
      }
    } catch (e) {
      console.error('Error creating SettlementWindow:', e);
    }

    // === Record plays for trophy calculation ===
    try {
      // Get current epoch
      const cardanoEpoch0Start = new Date('2017-09-23T21:44:51Z').getTime();
      const epochDurationMs = 5 * 24 * 60 * 60 * 1000; // 5 days
      const currentEpoch = Math.floor((Date.now() - cardanoEpoch0Start) / epochDurationMs);
      const priorEpoch = currentEpoch - 1;
      
      // Trophy system: Unlimited minting, QP capped at 1B per epoch (1000 trophies max)
      // Distribution: (yourSoulBoundHp / totalSoulBoundHp) * 1B QP
      // Cost: (totalPlaysPriorEpoch / 5) * 0.0005 PY
      // Last epoch's unique window count represents cost for current epoch
      // Windows are per-account internal clock (24-hour windows starting from first sign)
      
      // Query plays from prior epoch for cost calculation
      // This would typically query from queue mint activities or verified mining
      // For now, we'll use verified mining users as a proxy
      const uniqueWindows = new Set<string>();
      let totalPlays = 0;
      
      // Get unique windows and total plays from verified mining data
      if (verifiedMiningData && verifiedMiningData.length > 0) {
        verifiedMiningData.forEach(data => {
          if (data.userId && data.walletAddress) {
            // Create unique window ID (account-specific 24h window)
            // In production, this would use actual window tracking from CustomQueueService
            const windowId = `main_${priorEpoch}_${data.walletAddress}`;
            if (!uniqueWindows.has(windowId)) {
              uniqueWindows.add(windowId);
            }
            totalPlays += 1;
          }
        });
      }
      
      const uniqueWindowCount = uniqueWindows.size;
      const playsPerDay = totalPlays / 5; // Total plays / 5 days
      const mintingCost = playsPerDay * 0.0005; // Cost: (totalPlays / 5) * 0.0005 PY
      
      if (process.env.NODE_ENV !== 'production') {
        console.log(`Epoch ${currentEpoch} Trophy System:`);
        console.log(`- Prior epoch (${priorEpoch}) unique windows: ${uniqueWindowCount}`);
        console.log(`- Prior epoch total plays: ${totalPlays}`);
        console.log(`- Plays per day: ${playsPerDay}`);
        console.log(`- Minting cost for current epoch: ${mintingCost} PY`);
        console.log(`- Max QP per epoch: 1,000,000,000 (1000 trophies max)`);
        console.log(`- Distribution: (yourSoulBoundHp / totalSoulBoundHp) * 1B QP`);
      }
      
      // In production, this would call PYTrophyCalculationService to record epoch play data
      // Plays are already recorded when recordQueueMint is called
      // This section is for logging/aggregation purposes
    } catch (e) {
      console.error('Error recording plays for trophy calculation:', e);
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Settlement data processed successfully',
        date: yesterday,
        totalUsers,
        totalCOEarned,
        s3Key
      })
    };

  } catch (error) {
    console.error('Error in daily settlement scheduler:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Failed to process settlement data',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};
