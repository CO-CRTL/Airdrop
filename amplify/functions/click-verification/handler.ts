import { type Handler } from 'aws-lambda';
import { generateClient } from 'aws-amplify/data';
import { type Schema } from '../../data/resource.js';

const client = generateClient<Schema>();

export const handler: Handler = async (event) => {
  // Only log in development or for errors
  if (process.env.NODE_ENV !== 'production') {
    console.log('Click verification handler triggered');
  }

  try {
    // Get all unverified click batches
    const { data: unverifiedBatches } = await client.models.ClickBatch.list({
      filter: { isVerified: { eq: false } }
    });

    // Only log batch count if there are batches to process
    if (unverifiedBatches.length > 0 && process.env.NODE_ENV !== 'production') {
      console.log(`Found ${unverifiedBatches.length} unverified click batches`);
    }

    let verifiedCount = 0;
    let errorCount = 0;

    for (const batch of unverifiedBatches) {
      try {
        // Verify the batch (add your verification logic here)
        // For now, we'll just mark as verified after a simple validation
        const isValid = await validateClickBatch(batch);
        
        if (isValid) {
          // Update the batch as verified
          await client.models.ClickBatch.update({
            id: batch.id,
            isVerified: true,
            verificationTime: new Date().toISOString(),
            coEarned: calculateCoEarned(batch.clickCount)
          });

          verifiedCount++;
        }
      } catch (error) {
        errorCount++;
        console.error(`Error verifying batch ${batch.batchId}:`, error);
      }
    }

    // Log summary only
    if (process.env.NODE_ENV !== 'production' || verifiedCount > 0 || errorCount > 0) {
      console.log(`Processed ${unverifiedBatches.length} batches: ${verifiedCount} verified, ${errorCount} errors`);
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `Processed ${unverifiedBatches.length} click batches`,
        verified: unverifiedBatches.length
      })
    };
  } catch (error) {
    console.error('Error in click verification handler:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
};

async function validateClickBatch(batch: any): Promise<boolean> {
  // Add your validation logic here
  // Examples:
  // - Check if click count is reasonable (not too high for time period)
  // - Verify user exists and is active
  // - Check for suspicious patterns
  
  const timeDiff = new Date(batch.endTime).getTime() - new Date(batch.startTime).getTime();
  const maxClicksPerSecond = 1; // 1 CPS limit
  const maxClicksForPeriod = Math.ceil(timeDiff / 1000) * maxClicksPerSecond;
  
  // Basic validation: click count shouldn't exceed reasonable limits
  if (batch.clickCount > maxClicksForPeriod) {
    // Only log validation failures in development
    if (process.env.NODE_ENV !== 'production') {
      console.log(`Batch ${batch.batchId} failed validation: ${batch.clickCount} clicks in ${timeDiff}ms`);
    }
    return false;
  }
  
  return true;
}

function calculateCoEarned(clickCount: number): number {
  // Calculate CO earned based on click count
  // This should match your reward calculation logic
  const base = 0.1; // 0.1 CO per 1000 clicks
  return (clickCount / 1000) * base;
}
