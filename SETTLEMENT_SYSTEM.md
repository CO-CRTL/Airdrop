# CO Token Settlement System

## Overview

This document describes the comprehensive off-chain to on-chain settlement system for CO tokens, integrating AWS services with Cardano blockchain smart contracts written in Aiken.

## Architecture

### AWS Services Used
- **Lambda**: Daily settlement processing at 02:00 UTC
- **S3 Bucket**: Storage for daily user data and settlement batches
- **Cognito**: User authentication and management
- **AppSync**: GraphQL API for real-time data operations
- **DynamoDB**: User stats, settlements, and airdrop records

### Cardano Integration
- **Smart Contract**: Written in Aiken for on-chain settlement
- **Future Dispenser Wallet**: Holds all CO tokens and airdropped tokens
- **365-day Lock Period**: All CO tokens locked for first year
- **Native Token Support**: Any Cardano native token can be airdropped

## Daily Settlement Flow

### 1. User Mining (Throughout the Day)
- Users accumulate steps and clicks locally
- Data is only confirmed if user "mines" (watches an advertisement)
- Mining verification triggers `VerificationService.startVerification()`
- Verified data is stored to S3 via `SettlementOrchestratorService.prepareDailyData()`

### 2. Daily Settlement (02:00 UTC)
Lambda function `dailySettlement.js` executes:

1. **Data Collection**: Retrieves all user data from S3 for the day
2. **Reward Calculation**: Applies the formula: `Base Rate × Booster × Bonuses`
3. **Verification Check**: Only processes users who watched ads (mined)
4. **Batch Creation**: Creates settlement batch with all verified users
5. **Blockchain Submission**: Submits batch to Cardano smart contract
6. **Token Minting**: CO tokens minted to Future Dispenser wallet
7. **Balance Updates**: User balances updated in DynamoDB

### 3. Reward Calculation Formula

```
Final Reward = Base Rate × Booster × Bonuses

Base Rate:
- Steps: 0.0001 CO per step (bundled every 1,000 steps)
- Clicks: 0.00001 CO per click (bundled every 1,000 clicks)
- Mine: 10 CO per daily mine (watching ad)

Booster:
- Circle of Trust: Multiplier based on trusted connections (capped at 7)
- Shares: Multiplier based on social media sharing

Bonuses:
- Bonds: Additional multiplier for bond purchases
- Streak: +5% per consecutive day (max 100%)
```

## Airdrop System

### Creating Airdrops
- Any user can airdrop Cardano native tokens
- Minimum value: 50 ADA equivalent
- Tokens transferred to Future Dispenser wallet
- No maximum duration or amount limits

### Distribution Logic
- Airdrops distributed proportionally based on CO balance
- Only eligible if exactly 7 users were online in the settlement window
- User's share = (User CO Balance / Total CO Supply) × Airdrop Amount

### Claiming Process
- Users can claim airdropped tokens anytime via WalletScreen
- Tokens transferred from Future Dispenser to user's wallet
- Claims tracked in DynamoDB

## Key Services

### RewardCalculationService
- Calculates daily rewards using the formula
- Handles base rates, boosters, and bonuses
- Returns detailed breakdown of reward calculation

### S3StorageService
- Stores daily user data packages
- Manages settlement batches
- Handles data retention and cleanup

### CardanoBlockchainService
- Interfaces with Cardano blockchain
- Submits settlements to smart contract
- Handles wallet connections and token operations

### SettlementOrchestratorService
- Coordinates the entire settlement process
- Manages data flow between services
- Handles error recovery and status tracking

### AirdropService
- Manages airdrop creation and distribution
- Calculates user shares based on CO balances
- Handles token claiming process

## Data Flow

```
1. User Activity (Steps/Clicks) → Local Storage
2. User Mines (Watches Ad) → VerificationService
3. Verified Data → S3StorageService
4. Daily at 02:00 UTC → Lambda Function
5. Process All Users → RewardCalculationService
6. Create Settlement Batch → S3StorageService
7. Submit to Blockchain → CardanoBlockchainService
8. Update Balances → DynamoDB
9. Process Airdrops → AirdropService (if exactly 7 users)
```

## Security Features

### Data Verification
- Only users who watch ads get rewards
- All data cryptographically signed
- Blockchain provides immutable record

### Token Security
- 365-day lock period prevents immediate withdrawals
- Future Dispenser wallet controlled by smart contract
- Multi-signature requirements for contract updates

### Airdrop Protection
- Minimum 50 ADA value prevents spam
- 7-user minimum prevents gaming
- Proportional distribution ensures fairness

## Configuration

### Environment Variables
```bash
# AWS Configuration
AWS_REGION=us-east-1
AWS_S3_BUCKET=co-mining-data
AWS_LAMBDA_DAILY_SETTLEMENT=daily-settlement-function
AWS_DYNAMODB_USERS_TABLE=Users
AWS_DYNAMODB_SETTLEMENTS_TABLE=Settlements
AWS_DYNAMODB_AIRDROPS_TABLE=Airdrops
AWS_DYNAMODB_CLAIMS_TABLE=AirdropClaims

# Cardano Configuration
CARDANO_NETWORK=testnet
CARDANO_CONTRACT_ADDRESS=addr1qxy8m9h80pfz73hmxvhwehyaunnfnl05xhyczmzajf3jn5phqf950gzp6g3g39rz4l0c8yt2lmzc3l58qmeymm7tjcs2j0yyn
BLOCKFROST_API_KEY=your_blockfrost_api_key
```

## Monitoring and Analytics

### Settlement Tracking
- All settlements recorded in DynamoDB
- Success/failure rates monitored
- Blockchain transaction hashes stored

### User Analytics
- Daily active users tracked
- Reward distribution analytics
- Airdrop participation metrics

### Error Handling
- Failed settlements automatically retried
- Error notifications sent to administrators
- Detailed logging for debugging

## Future Enhancements

### Planned Features
1. **Circle of Trust**: Social verification system
2. **Bonds**: Staking mechanism for bonus multipliers
3. **Advanced Boosters**: Dynamic multipliers based on activity
4. **Cross-chain Support**: Support for other blockchain networks
5. **Governance**: Community voting on reward parameters

### Scalability
- Horizontal scaling of Lambda functions
- S3 partitioning for large user bases
- DynamoDB auto-scaling configuration
- Cardano layer-2 integration for faster settlements

## Troubleshooting

### Common Issues
1. **Settlement Failures**: Check Lambda logs and blockchain status
2. **Missing Rewards**: Verify user watched ad and data was stored
3. **Airdrop Issues**: Confirm minimum user threshold was met
4. **Wallet Connection**: Ensure proper Cardano wallet integration

### Support Contacts
- Technical Issues: tech-support@co-mining.app
- Blockchain Issues: blockchain@co-mining.app
- General Support: support@co-mining.app

---

*This system ensures fair, transparent, and secure distribution of CO tokens while maintaining the gamification elements that drive user engagement.* 