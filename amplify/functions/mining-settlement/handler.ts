import type { Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import { downloadData } from 'aws-amplify/storage';
import type { Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

interface SettlementData {
  date: string;
  totalUsers: number;
  totalCOEarned: number;
  totalSteps: number;
  totalClicks: number;
  verifiedUsers: Array<{
    userId: string;
    date: string;
    isVerified: boolean;
    adWatched: boolean;
    verificationTime: string;
    stepsCount: number;
    clicksCount: number;
    coEarned: number;
    settlementStatus: string;
  }>;
  settlementStatus: string;
  processedAt: string;
}

interface CardanoTransaction {
  txHash: string;
  blockHeight: number;
  timestamp: string;
  status: 'pending' | 'confirmed' | 'failed';
}

export const handler: Handler = async (event) => {
  try {
    console.log('Mining settlement handler triggered:', event);
    
    // Get the settlement date from the event or use yesterday
    const settlementDate = event.settlementDate || 
      new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    // Get the daily settlement record
    const { data: dailySettlements } = await client.models.DailySettlement.list({
      filter: {
        date: { eq: settlementDate },
        settlementStatus: { eq: 'processing' }
      }
    });

    if (!dailySettlements || dailySettlements.length === 0) {
      console.log('No settlement data found for processing');
      return {
        statusCode: 404,
        body: JSON.stringify({
          message: 'No settlement data found',
          date: settlementDate
        })
      };
    }

    const settlement = dailySettlements[0];
    
    if (!settlement.s3Key) {
      throw new Error('S3 key not found in settlement record');
    }

    // Download settlement data from S3
    const settlementDataResult = await downloadData({
      key: settlement.s3Key,
      options: {
        onProgress: ({ transferredBytes, totalBytes }) => {
          console.log(`Download progress: ${transferredBytes}/${totalBytes}`);
        }
      }
    });

    // Handle the download result properly
    let settlementData: SettlementData;
    if (settlementDataResult.result instanceof Blob) {
      const text = await settlementDataResult.result.text();
      settlementData = JSON.parse(text);
    } else {
      throw new Error('Invalid download result format');
    }

    console.log(`Processing settlement for ${settlementData.totalUsers} users`);
    console.log(`Total CO to settle: ${settlementData.totalCOEarned}`);

    // Process blockchain settlement
    const transactionResult = await processBlockchainSettlement(settlementData);

    if (transactionResult.status === 'confirmed') {
      // Update daily settlement record
      await client.models.DailySettlement.update({
        id: settlement.id,
        settlementStatus: 'completed',
        transactionHash: transactionResult.txHash,
        processedAt: new Date().toISOString()
      });

      // Update all mining verification records
      for (const userData of settlementData.verifiedUsers) {
        const { data: miningRecords } = await client.models.MiningVerification.list({
          filter: {
            userId: { eq: userData.userId },
            date: { eq: settlementDate }
          }
        });

        if (miningRecords && miningRecords.length > 0) {
          await client.models.MiningVerification.update({
            id: miningRecords[0].id,
            settlementStatus: 'settled',
            transactionHash: transactionResult.txHash
          });
        }
      }

      console.log(`Settlement completed successfully: ${transactionResult.txHash}`);
    } else {
      // Mark settlement as failed
      await client.models.DailySettlement.update({
        id: settlement.id,
        settlementStatus: 'failed',
        processedAt: new Date().toISOString()
      });

      throw new Error(`Blockchain settlement failed: ${transactionResult.status}`);
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Settlement processed successfully',
        date: settlementDate,
        totalUsers: settlementData.totalUsers,
        totalCOEarned: settlementData.totalCOEarned,
        transactionHash: transactionResult.txHash,
        blockHeight: transactionResult.blockHeight
      })
    };

  } catch (error) {
    console.error('Error in mining settlement handler:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Failed to process blockchain settlement',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};

async function processBlockchainSettlement(settlementData: SettlementData): Promise<CardanoTransaction> {
  try {
    // This is where you would integrate with your Aiken smart contract
    // For now, we'll simulate the blockchain transaction
    
    console.log('Processing blockchain settlement...');
    console.log(`Settling ${settlementData.totalCOEarned} CO for ${settlementData.totalUsers} users`);
    
    // Simulate blockchain transaction processing
    await new Promise(resolve => setTimeout(resolve, 5000)); // 5 second delay
    
    // In a real implementation, you would:
    // 1. Connect to Cardano network
    // 2. Build transaction with your Aiken smart contract
    // 3. Submit transaction to the network
    // 4. Wait for confirmation
    
    const mockTransaction: CardanoTransaction = {
      txHash: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      blockHeight: Math.floor(Math.random() * 1000000) + 10000000,
      timestamp: new Date().toISOString(),
      status: 'confirmed'
    };

    console.log(`Mock transaction created: ${mockTransaction.txHash}`);
    
    return mockTransaction;
    
  } catch (error) {
    console.error('Blockchain settlement error:', error);
    throw error;
  }
}
