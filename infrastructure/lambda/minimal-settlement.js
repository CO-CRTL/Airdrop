// Minimal Daily Settlement Lambda
// Runs at 02:00 UTC daily via EventBridge
// Processes all users' CO balances and settles to Cardano

import AWS from 'aws-sdk';

const dynamodb = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = process.env.USER_TABLE_NAME || 'User';

export const handler = async (event) => {
    console.log('🕐 Starting daily settlement at 02:00 UTC');
    
    try {
        const today = new Date().toISOString().split('T')[0];
        
        // 1. Get all users with CO balances > 0
        const users = await getAllUsersWithBalance();
        console.log(`Found ${users.length} users with CO balances`);
        
        if (users.length === 0) {
            return { statusCode: 200, body: 'No users to settle' };
        }
        
        // 2. Process each user's settlement
        const settlements = [];
        for (const user of users) {
            try {
                const settlement = await processUserSettlement(user, today);
                settlements.push(settlement);
            } catch (error) {
                console.error(`Failed to settle user ${user.id}:`, error);
                settlements.push({
                    userId: user.id,
                    status: 'FAILED',
                    error: error.message
                });
            }
        }
        
        // 3. Log results
        const successful = settlements.filter(s => s.status === 'COMPLETED').length;
        const failed = settlements.filter(s => s.status === 'FAILED').length;
        
        console.log(`Settlement complete: ${successful} successful, ${failed} failed`);
        
        return {
            statusCode: 200,
            body: JSON.stringify({
                date: today,
                totalUsers: users.length,
                successful,
                failed,
                settlements
            })
        };
        
    } catch (error) {
        console.error('Settlement process failed:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};

// Get all users with CO balance > 0
async function getAllUsersWithBalance() {
    try {
        const params = {
            TableName: TABLE_NAME,
            FilterExpression: 'coBalance > :zero',
            ExpressionAttributeValues: {
                ':zero': 0
            },
            ProjectionExpression: 'id, coBalance, walletAddress'
        };
        
        const result = await dynamodb.scan(params).promise();
        return result.Items || [];
    } catch (error) {
        console.error('Failed to get users:', error);
        throw error;
    }
}

// Process settlement for individual user
async function processUserSettlement(user, date) {
    const { id: userId, coBalance, walletAddress } = user;
    
    try {
        // Skip if no wallet address
        if (!walletAddress) {
            console.log(`User ${userId} has no wallet address, skipping`);
            return {
                userId,
                status: 'SKIPPED',
                reason: 'No wallet address'
            };
        }
        
        // Skip if balance too low (minimum 1 CO)
        if (coBalance < 1) {
            console.log(`User ${userId} balance too low: ${coBalance}`);
            return {
                userId,
                status: 'SKIPPED', 
                reason: 'Balance too low'
            };
        }
        
        // 1. Send to Cardano blockchain
        const txHash = await sendToCardano(walletAddress, coBalance);
        
        if (!txHash) {
            throw new Error('Cardano transaction failed');
        }
        
        // 2. Reset user's CO balance and create settlement record
        await Promise.all([
            resetUserBalance(userId),
            createSettlementRecord(userId, date, coBalance, txHash)
        ]);
        
        console.log(`✅ Settled ${coBalance} CO for user ${userId}, tx: ${txHash}`);
        
        return {
            userId,
            amount: coBalance,
            txHash,
            status: 'COMPLETED'
        };
        
    } catch (error) {
        console.error(`Settlement failed for user ${userId}:`, error);
        return {
            userId,
            status: 'FAILED',
            error: error.message
        };
    }
}

// Send CO tokens to Cardano wallet
async function sendToCardano(walletAddress, amount) {
    try {
        // Simplified Cardano integration
        // In production, you'd use Cardano CLI or SDK
        console.log(`Sending ${amount} CO to ${walletAddress}`);
        
        // Mock transaction for now - replace with real Cardano integration
        const mockTxHash = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        return mockTxHash;
    } catch (error) {
        console.error('Cardano transaction failed:', error);
        throw error;
    }
}

// Reset user's CO balance to 0
async function resetUserBalance(userId) {
    const params = {
        TableName: TABLE_NAME,
        Key: { id: userId },
        UpdateExpression: 'SET coBalance = :zero',
        ExpressionAttributeValues: {
            ':zero': 0
        }
    };
    
    return dynamodb.update(params).promise();
}

// Create settlement record
async function createSettlementRecord(userId, date, amount, txHash) {
    const settlement = {
        id: `settlement_${userId}_${date}`,
        userId,
        date,
        coAmount: amount,
        cardanoTxHash: txHash,
        status: 'COMPLETED',
        createdAt: new Date().toISOString()
    };
    
    const params = {
        TableName: process.env.SETTLEMENT_TABLE_NAME || 'Settlement',
        Item: settlement
    };
    
    return dynamodb.put(params).promise();
} 