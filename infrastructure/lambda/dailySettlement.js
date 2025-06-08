const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');

// Initialize AWS services
const s3 = new AWS.S3();
const dynamodb = new AWS.DynamoDB.DocumentClient();
const lambda = new AWS.Lambda();

// Configuration
const BUCKET_NAME = process.env.S3_BUCKET_NAME;
const CONTRACT_ENDPOINT = process.env.CARDANO_CONTRACT_ENDPOINT;
const USERS_TABLE = process.env.USERS_TABLE_NAME;
const SETTLEMENTS_TABLE = process.env.SETTLEMENTS_TABLE_NAME;

exports.handler = async (event) => {
    console.log('Starting daily settlement process at 02:00 UTC');
    
    try {
        const today = new Date().toISOString().split('T')[0];
        const batchId = `settlement-${today}-${uuidv4()}`;
        
        // 1. Get list of users who have data for today
        const userDataList = await getUsersWithDataForDate(today);
        console.log(`Found ${userDataList.length} users with data for ${today}`);
        
        if (userDataList.length === 0) {
            return {
                statusCode: 200,
                body: JSON.stringify({
                    message: 'No users to process',
                    date: today
                })
            };
        }
        
        // 2. Process each user's data and calculate rewards
        const processedUsers = [];
        let totalRewards = 0;
        let verifiedUsers = 0;
        
        for (const userId of userDataList) {
            try {
                const userData = await getUserDailyData(userId, today);
                
                if (userData && userData.miningVerified) {
                    const rewardCalculation = calculateRewards(userData);
                    processedUsers.push({
                        userId,
                        ...userData,
                        rewardAmount: rewardCalculation.finalReward,
                        processed: true
                    });
                    
                    totalRewards += rewardCalculation.finalReward;
                    verifiedUsers++;
                } else {
                    console.log(`User ${userId} did not verify by mining - no rewards`);
                    processedUsers.push({
                        userId,
                        ...userData,
                        rewardAmount: 0,
                        processed: false,
                        reason: 'Not verified by mining'
                    });
                }
            } catch (error) {
                console.error(`Error processing user ${userId}:`, error);
                processedUsers.push({
                    userId,
                    rewardAmount: 0,
                    processed: false,
                    error: error.message
                });
            }
        }
        
        // 3. Create settlement batch
        const settlementBatch = {
            batchId,
            timestamp: new Date().toISOString(),
            date: today,
            totalUsers: userDataList.length,
            verifiedUsers,
            totalRewards,
            users: processedUsers,
            onlineUsersWindow: verifiedUsers,
            eligibleForAirdrops: verifiedUsers >= 7
        };
        
        // 4. Store settlement batch in S3
        await storeSettlementBatch(settlementBatch);
        
        // 5. Submit to Cardano blockchain if there are verified users
        let blockchainTxHash = null;
        if (verifiedUsers > 0) {
            blockchainTxHash = await submitToCardanoBlockchain(settlementBatch);
        }
        
        // 6. Store settlement record in DynamoDB
        await storeSettlementRecord({
            batchId,
            date: today,
            totalUsers: userDataList.length,
            verifiedUsers,
            totalRewards,
            blockchainTxHash,
            status: blockchainTxHash ? 'completed' : 'failed',
            timestamp: new Date().toISOString()
        });
        
        // 7. Update user balances if blockchain submission was successful
        if (blockchainTxHash) {
            await updateUserBalances(processedUsers.filter(u => u.processed));
        }
        
        // 8. Process airdrops if eligible (7+ users online)
        if (settlementBatch.eligibleForAirdrops) {
            await processAirdrops(settlementBatch);
        }
        
        console.log(`Daily settlement completed successfully. Batch ID: ${batchId}, TX Hash: ${blockchainTxHash}`);
        
        return {
            statusCode: 200,
            body: JSON.stringify({
                message: 'Daily settlement completed successfully',
                batchId,
                date: today,
                totalUsers: userDataList.length,
                verifiedUsers,
                totalRewards,
                blockchainTxHash,
                eligibleForAirdrops: settlementBatch.eligibleForAirdrops
            })
        };
        
    } catch (error) {
        console.error('Error in daily settlement:', error);
        
        // Store error record
        await storeSettlementRecord({
            batchId: `error-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            totalUsers: 0,
            verifiedUsers: 0,
            totalRewards: 0,
            status: 'error',
            error: error.message,
            timestamp: new Date().toISOString()
        });
        
        return {
            statusCode: 500,
            body: JSON.stringify({
                message: 'Daily settlement failed',
                error: error.message
            })
        };
    }
};

// Helper Functions

async function getUsersWithDataForDate(date) {
    try {
        const params = {
            Bucket: BUCKET_NAME,
            Prefix: `daily-data/${date}/`
        };
        
        const data = await s3.listObjectsV2(params).promise();
        
        return data.Contents?.map(obj => {
            const filename = obj.Key.split('/').pop();
            return filename.replace('.json', '');
        }).filter(Boolean) || [];
    } catch (error) {
        console.error('Error listing users with data:', error);
        return [];
    }
}

async function getUserDailyData(userId, date) {
    try {
        const params = {
            Bucket: BUCKET_NAME,
            Key: `daily-data/${date}/${userId}.json`
        };
        
        const data = await s3.getObject(params).promise();
        return JSON.parse(data.Body.toString());
    } catch (error) {
        console.error(`Error getting daily data for user ${userId}:`, error);
        return null;
    }
}

function calculateRewards(userData) {
    // Base rates
    const BASE_RATES = {
        steps: 0.0001, // 1 CO per 10,000 steps (bundled every 1000)
        clicks: 0.00001, // 1 CO per 100,000 clicks (bundled every 1000)
        mine: 10 // 10 CO per daily mine
    };
    
    // Calculate base rewards
    const baseReward = {
        steps: Math.floor(userData.steps / 1000) * BASE_RATES.steps * 1000, // Bundled every 1000 steps
        clicks: Math.floor(userData.clicks / 1000) * BASE_RATES.clicks * 1000, // Bundled every 1000 clicks
        mine: userData.miningVerified ? BASE_RATES.mine : 0
    };
    
    const totalBase = baseReward.steps + baseReward.clicks + baseReward.mine;
    
    // Apply multipliers (simplified for now)
    const boosterMultiplier = 1.0; // TODO: Implement circle of trust (max 7) and shares
    const bonusMultiplier = 1.0; // TODO: Implement bonds and streak bonuses (max 100%)
    
    const finalReward = totalBase * boosterMultiplier * bonusMultiplier;
    
    return {
        baseReward,
        boosterMultiplier,
        bonusMultiplier,
        finalReward,
        verified: userData.miningVerified
    };
}

async function storeSettlementBatch(batch) {
    const params = {
        Bucket: BUCKET_NAME,
        Key: `settlement-batches/${batch.date}/${batch.batchId}.json`,
        Body: JSON.stringify(batch),
        ContentType: 'application/json',
        Metadata: {
            batchId: batch.batchId,
            date: batch.date,
            totalUsers: batch.totalUsers.toString(),
            verifiedUsers: batch.verifiedUsers.toString(),
            totalRewards: batch.totalRewards.toString()
        }
    };
    
    await s3.putObject(params).promise();
    console.log(`Settlement batch stored: ${batch.batchId}`);
}

async function submitToCardanoBlockchain(batch) {
    try {
        // In a real implementation, this would:
        // 1. Build Cardano transaction with Aiken smart contract
        // 2. Submit transaction to Cardano network
        // 3. Mint CO tokens to Future Dispenser wallet
        // 4. Apply 365-day lock period
        
        console.log('Submitting to Cardano blockchain:', {
            users: batch.verifiedUsers,
            totalRewards: batch.totalRewards
        });
        
        // Mock transaction hash for development
        const txHash = `cardano-tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        console.log('Blockchain submission successful:', txHash);
        return txHash;
    } catch (error) {
        console.error('Error submitting to blockchain:', error);
        return null;
    }
}

async function storeSettlementRecord(record) {
    const params = {
        TableName: SETTLEMENTS_TABLE,
        Item: record
    };
    
    await dynamodb.put(params).promise();
    console.log(`Settlement record stored: ${record.batchId}`);
}

async function updateUserBalances(processedUsers) {
    for (const user of processedUsers) {
        if (user.processed && user.rewardAmount > 0) {
            try {
                const params = {
                    TableName: USERS_TABLE,
                    Key: { userId: user.userId },
                    UpdateExpression: 'ADD totalBalance :reward SET lastSettlement = :timestamp',
                    ExpressionAttributeValues: {
                        ':reward': user.rewardAmount,
                        ':timestamp': new Date().toISOString()
                    }
                };
                
                await dynamodb.update(params).promise();
                console.log(`Updated balance for user ${user.userId}: +${user.rewardAmount} CO`);
            } catch (error) {
                console.error(`Error updating balance for user ${user.userId}:`, error);
            }
        }
    }
}

async function processAirdrops(batch) {
    try {
        console.log('Processing airdrops for eligible users');
        
        // TODO: Implement airdrop processing
        // 1. Get active airdrops
        // 2. Calculate user shares based on CO balances
        // 3. Update airdrop distribution records
        
        console.log(`Airdrop processing completed for ${batch.verifiedUsers} users`);
    } catch (error) {
        console.error('Error processing airdrops:', error);
    }
} 