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
  stepsCount: number;
  clicksCount: number;
  coEarned: number;
  settlementStatus: string;
}

interface SettlementData {
  date: string;
  totalUsers: number;
  totalCOEarned: number;
  totalSteps: number;
  totalClicks: number;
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
    const totalSteps = verifiedMiningData.reduce((sum, data) => sum + (data.stepsCount || 0), 0);
    const totalClicks = verifiedMiningData.reduce((sum, data) => sum + (data.clicksCount || 0), 0);

    // Prepare settlement data
    const settlementData: SettlementData = {
      date: yesterday,
      totalUsers,
      totalCOEarned,
      totalSteps,
      totalClicks,
      verifiedUsers: verifiedMiningData.map(data => ({
        userId: data.userId,
        date: data.date,
        isVerified: data.isVerified,
        adWatched: data.adWatched,
        verificationTime: data.verificationTime || '',
        stepsCount: data.stepsCount || 0,
        clicksCount: data.clicksCount || 0,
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

    // Create daily settlement record
    await client.models.DailySettlement.create({
      date: yesterday,
      totalUsers,
      totalCOEarned,
      totalSteps,
      totalClicks,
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

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Settlement data processed successfully',
        date: yesterday,
        totalUsers,
        totalCOEarned,
        totalSteps,
        totalClicks,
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
