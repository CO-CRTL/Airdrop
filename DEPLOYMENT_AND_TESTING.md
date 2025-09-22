# Cardano Online - Deployment & Testing Guide

This guide will help you deploy your Cardano Online app to testnet and production environments.

## 🚀 Quick Start

### 1. Deploy Backend (Amplify)

```bash
# Generate and deploy backend
npx ampx generate client-config
npx ampx sandbox
```

### 2. Test on Testnet

```bash
# Set testnet environment
export NODE_ENV=development
export BLOCKFROST_API_KEY=your_testnet_api_key

# Start the app
npm start
```

## 📋 Prerequisites

### Required Accounts & Keys

1. **AWS Account** (for Amplify backend)
2. **Blockfrost API Key** (for Cardano testnet/mainnet)
3. **EAS Account** (for app builds)

### Get Blockfrost API Key

1. Go to [Blockfrost.io](https://blockfrost.io/)
2. Sign up for free account
3. Create a new project
4. Copy your API key

**Testnet API Key**: Use for development/testing
**Mainnet API Key**: Use for production

## 🔧 Environment Setup

### 1. Create Environment Files

Create `.env.local` in your project root:

```bash
# .env.local
NODE_ENV=development
BLOCKFROST_API_KEY=testnet_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
EXPO_PUBLIC_AMPLIFY_REGION=us-east-1
```

### 2. Update app.config.js

Add environment variables to your app config:

```javascript
// app.config.js
export default {
  expo: {
    // ... existing config
    extra: {
      eas: {
        projectId: "e2812b61-d573-426c-8909-1aebd3b13d83"
      },
      blockfrostApiKey: process.env.BLOCKFROST_API_KEY,
      nodeEnv: process.env.NODE_ENV || 'development'
    }
  }
}
```

## 🚀 Deployment Steps

### Step 1: Deploy Backend

```bash
# 1. Generate client configuration
npx ampx generate client-config

# 2. Deploy to sandbox (development)
npx ampx sandbox

# 3. For production deployment
npx ampx deploy --branch main
```
GIT
### Step 2: Test Backend Functions

```bash
# Test reward calculation function
curl -X POST https://your-api-gateway-url/calculate-reward \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user-123",
    "steps": 5000,
    "clicks": 1000,
    "verified": true,
    "streakDays": 5
  }'
```

### Step 3: Deploy Frontend

```bash
# For development
npm start

# For production build
npx expo build:web
npx expo build:android
npx expo build:ios
```

## 🧪 Testing on Cardano Testnet

### 1. Testnet Configuration

The app automatically switches to testnet when `NODE_ENV=development`:

- **Testnet APIs**: Uses testnet endpoints
- **Testnet Fees**: Lower fees for testing
- **Testnet Tokens**: Use testnet ADA and tokens

### 2. Test Real-Time Fee Fetching

```typescript
// Test in your app
import CardanoBlockchainService from './src/services/CardanoBlockchainService';

const testFees = async () => {
  const cardanoService = CardanoBlockchainService;
  
  // Test network fee fetching
  const networkFees = await cardanoService.fetchNetworkFees();
  console.log('Testnet fees:', networkFees);
  
  // Test transaction calculation
  const details = await cardanoService.calculateClaimingTransactionDetails();
  console.log('Transaction details:', details);
};

testFees();
```

### 3. Test Claiming Flow

```typescript
// Test claiming with validation
import ClaimingService from './src/services/ClaimingService';

const testClaiming = async () => {
  const claimingService = ClaimingService.getInstance();
  
  // Get transaction details
  const details = await claimingService.getClaimingTransactionDetails();
  console.log('Required amount:', details.totalRequiredADA, 'ADA');
  
  // Test validation
  const validation = await claimingService.validateTransactionAmount(
    1.5, // User sent amount
    details.totalRequiredADA
  );
  console.log('Validation result:', validation);
};

testClaiming();
```

## 🔍 Testing Checklist

### Backend Testing

- [ ] Amplify functions deploy successfully
- [ ] GraphQL API accessible
- [ ] Lambda functions respond correctly
- [ ] Database models work
- [ ] Environment variables loaded

### Frontend Testing

- [ ] App starts without errors
- [ ] Real-time fee fetching works
- [ ] Transaction calculation accurate
- [ ] UI components render correctly
- [ ] Error handling works

### Cardano Integration Testing

- [ ] Testnet API calls successful
- [ ] Fee calculation accurate
- [ ] Transaction validation works
- [ ] Security features active
- [ ] Fallback mechanisms work

## 🐛 Troubleshooting

### Common Issues

#### 1. Amplify Deployment Fails

```bash
# Check Amplify CLI version
npx ampx --version

# Update if needed
npm install -g @aws-amplify/backend-cli@latest

# Clear cache and retry
npx ampx sandbox --delete
npx ampx sandbox
```

#### 2. API Key Issues

```bash
# Check if API key is set
echo $BLOCKFROST_API_KEY

# Test API key manually
curl -H "project_id: $BLOCKFROST_API_KEY" \
  https://cardano-testnet.blockfrost.io/api/v0/epochs/latest/parameters
```

#### 3. Network Fee Fetching Fails

```typescript
// Check API endpoints
console.log('Blockfrost URL:', cardanoService.BLOCKFROST_API_URL);
console.log('Koios URL:', cardanoService.KOIOS_API_URL);

// Test individual APIs
const blockfrostFees = await cardanoService.fetchFeesFromBlockfrost();
const koiosFees = await cardanoService.fetchFeesFromKoios();
```

#### 4. Environment Variables Not Loading

```bash
# Check .env.local exists
ls -la .env.local

# Restart development server
npm start -- --clear
```

## 📊 Monitoring & Logs

### CloudWatch Logs

Monitor your Lambda functions:

1. Go to AWS CloudWatch Console
2. Navigate to Log Groups
3. Look for `/aws/lambda/` functions
4. Check for errors and performance

### Key Metrics to Monitor

- **Function Invocations**: Should increase with usage
- **Function Errors**: Should be minimal
- **Function Duration**: Should be under 30 seconds
- **API Calls**: Monitor Blockfrost/Koios usage

### Debug Mode

Enable detailed logging:

```typescript
// In your app
console.log('Network fees:', await cardanoService.fetchNetworkFees());
console.log('Transaction details:', await cardanoService.calculateClaimingTransactionDetails());
```

## 🚀 Production Deployment

### 1. Update Environment

```bash
# Set production environment
export NODE_ENV=production
export BLOCKFROST_API_KEY=mainnet_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 2. Deploy Backend

```bash
# Deploy to production
npx ampx deploy --branch main
```

### 3. Build Production App

```bash
# Build for production
npx expo build:web
npx expo build:android
npx expo build:ios
```

### 4. Test Production

- [ ] All testnet tests pass
- [ ] Mainnet APIs accessible
- [ ] Production fees calculated correctly
- [ ] Security features active
- [ ] Performance acceptable

## 🔐 Security Checklist

- [ ] API keys stored securely
- [ ] Environment variables not exposed
- [ ] Transaction validation active
- [ ] Random security values generated
- [ ] Error messages don't leak sensitive info
- [ ] Rate limiting implemented
- [ ] Input validation active

## 📱 Mobile Testing

### Android

```bash
# Build and test on Android
npx expo run:android

# Test on physical device
npx expo run:android --device
```

### iOS

```bash
# Build and test on iOS
npx expo run:ios

# Test on physical device
npx expo run:ios --device
```

## 🌐 Web Testing

```bash
# Start web development server
npx expo start --web

# Build for production
npx expo build:web
```

## 📈 Performance Testing

### Load Testing

```bash
# Test API endpoints
curl -X POST https://your-api-url/calculate-reward \
  -H "Content-Type: application/json" \
  -d '{"userId":"test","steps":1000,"clicks":100,"verified":true}' \
  -w "Time: %{time_total}s\n"
```

### Memory Testing

Monitor memory usage in development:

```typescript
// Add to your app
console.log('Memory usage:', process.memoryUsage());
```

## 🎯 Next Steps

1. **Deploy to testnet** using this guide
2. **Test all features** thoroughly
3. **Monitor performance** and fix issues
4. **Deploy to production** when ready
5. **Set up monitoring** and alerts
6. **Plan for scaling** as user base grows

## 📞 Support

If you encounter issues:

1. Check this troubleshooting guide
2. Review CloudWatch logs
3. Test API endpoints manually
4. Check environment variables
5. Verify network connectivity

## 🔄 Updates

To update the real-time fee system:

1. Make changes to `CardanoBlockchainService.ts`
2. Test locally
3. Deploy backend: `npx ampx sandbox`
4. Test on testnet
5. Deploy to production when ready

---

**Happy Testing! 🚀**
