# Real-Time ADA Transaction Fee Calculation

This document explains the implementation of real-time ADA transaction fee fetching for the Cardano Online (CO) claiming system.

## Overview

The claiming system now fetches real-time network fees from Cardano blockchain APIs and combines them with a fixed service fee and random security value to create a secure, dynamic transaction amount that users must send to claim their tokens.

## Components

### 1. CardanoBlockchainService Enhancements

**New Interfaces:**
- `CardanoNetworkFees`: Real-time network fee data
- `ClaimingTransactionDetails`: Complete transaction breakdown

**New Methods:**
- `fetchNetworkFees()`: Fetches real-time fees from multiple APIs
- `calculateClaimingTransactionDetails()`: Calculates final transaction amount
- `validateClaimingTransaction()`: Validates user-sent amounts

### 2. ClaimingService

A wrapper service that provides easy-to-use methods for:
- Getting transaction details for UI display
- Processing token claims with validation
- Fetching network fee information

### 3. ClaimingTransactionModal

A React Native component that displays:
- Real-time transaction breakdown
- Current network fee information
- Security notices
- Interactive fee refresh

## Fee Calculation Formula

```
Total Required ADA = Network Fee + Service Fee + Security Value

Where:
- Network Fee = Real-time fee from Cardano APIs (based on transaction size)
- Service Fee = Fixed 1 ADA
- Security Value = Random value between 0.1-0.2 ADA
```

## API Sources

The system uses multiple Cardano API sources for redundancy:

1. **Blockfrost API** (Primary)
   - Endpoint: `https://cardano-mainnet.blockfrost.io/api/v0/epochs/latest/parameters`
   - Requires: `BLOCKFROST_API_KEY` environment variable

2. **Koios API** (Fallback)
   - Endpoint: `https://api.koios.rest/api/v0/epoch_params`
   - No API key required

## Usage Examples

### Basic Usage

```typescript
import CardanoBlockchainService from './services/CardanoBlockchainService';

const cardanoService = CardanoBlockchainService;

// Get real-time transaction details
const details = await cardanoService.calculateClaimingTransactionDetails();
console.log(`Total required: ${details.totalRequiredADA} ADA`);
console.log(`Breakdown:`, details.breakdown);
```

### With Validation

```typescript
import ClaimingService from './services/ClaimingService';

const claimingService = ClaimingService.getInstance();

// Process a claim with validation
const result = await claimingService.processTokenClaim(
  userAddress,
  tokenPolicyId,
  tokenName,
  amount,
  userSentAmount
);

if (result.success) {
  console.log('Claim successful:', result.txHash);
} else {
  console.log('Claim failed:', result.message);
}
```

### UI Integration

```typescript
import ClaimingTransactionModal from './components/ClaimingTransactionModal';

// In your component
<ClaimingTransactionModal
  visible={showModal}
  onClose={() => setShowModal(false)}
  onConfirm={(details) => handleClaim(details)}
  userAddress={userAddress}
  tokenPolicyId={tokenPolicyId}
  tokenName={tokenName}
  amount={amount}
/>
```

## Security Features

1. **Real-time Fee Fetching**: Prevents fee manipulation attacks
2. **Random Security Value**: Makes transaction amounts unpredictable
3. **Exact Amount Validation**: Users must send the exact calculated amount
4. **Multiple API Sources**: Redundancy prevents single point of failure
5. **Fee Caching**: Reduces API calls while maintaining accuracy

## Configuration

### Environment Variables

```bash
# Required for Blockfrost API
BLOCKFROST_API_KEY=your_blockfrost_api_key_here
```

### Constants

```typescript
// In CardanoBlockchainService
private readonly SERVICE_FEE_ADA = 1; // Fixed 1 ADA service fee
private readonly SECURITY_FEE_MIN = 0.1; // Minimum random security value
private readonly SECURITY_FEE_MAX = 0.2; // Maximum random security value
private readonly FEE_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache
```

## Error Handling

The system includes comprehensive error handling:

1. **API Failures**: Falls back to estimated fees if all APIs fail
2. **Network Issues**: Retries with exponential backoff
3. **Validation Errors**: Clear error messages for users
4. **Cache Misses**: Graceful degradation to real-time fetching

## Monitoring

The system logs important events:

- Fee fetching attempts and results
- Cache hits and misses
- Validation successes and failures
- API response times and errors

## Future Enhancements

1. **Babel Fees**: Support for using CNAs to cover transaction fees
2. **Dynamic Fee Estimation**: More sophisticated fee prediction
3. **Fee Optimization**: Batch transactions to reduce costs
4. **Multi-currency Support**: Support for other Cardano native assets

## Testing

To test the fee calculation:

```typescript
// Test with different transaction sizes
const smallTx = await cardanoService.calculateClaimingTransactionDetails(100);
const largeTx = await cardanoService.calculateClaimingTransactionDetails(500);

console.log('Small transaction:', smallTx.totalRequiredADA);
console.log('Large transaction:', largeTx.totalRequiredADA);
```

## Troubleshooting

### Common Issues

1. **API Key Missing**: Ensure `BLOCKFROST_API_KEY` is set
2. **Network Timeout**: Check internet connection and API availability
3. **Validation Failures**: Ensure user sends exact calculated amount
4. **Cache Issues**: Clear cache by restarting the application

### Debug Mode

Enable detailed logging by setting:

```typescript
console.log('Network fees:', await cardanoService.fetchNetworkFees());
console.log('Transaction details:', await cardanoService.calculateClaimingTransactionDetails());
```
