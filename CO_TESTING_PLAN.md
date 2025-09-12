# CO Reward System Testing Plan

## Overview

This document outlines a comprehensive testing plan to verify that all components of the CO reward system are working correctly and contributing to the CO value being sent to the smart contract.

## Prerequisites

1. Ensure your app is running the latest code with all CO reward system components
2. Have test user accounts ready with different configurations
3. Set up a test environment that allows time manipulation for testing daily resets

## Test Cases

### 1. Base Rate Components

#### 1.1 Online Verification Test
- **Objective**: Verify that watching an ad grants the 10 CO base rate
- **Steps**:
  1. Log in as a test user
  2. Watch an advertisement to verify
  3. Check that 10 CO is added to the base rate
- **Expected Result**: Base rate shows 10 CO after verification
- **Verification**: Check `MiningVerificationService.verifyMiningSession()` output

#### 1.2 Walking Component Test
- **Objective**: Verify that steps are correctly converted to CO
- **Steps**:
  1. Log in as a verified user
  2. Simulate or record 5000 steps
  3. Check that 0.5 CO (5000 steps ÷ 1000 × 0.1) is added to the base rate
- **Expected Result**: Walking component adds 0.5 CO to base rate
- **Verification**: Check `RewardCalculationService.calculateReward()` output

#### 1.3 Clicking Component Test
- **Objective**: Verify that clicks are correctly converted to CO
- **Steps**:
  1. Log in as a verified user
  2. Perform 3000 clicks (respecting the 1 CPS limit)
  3. Check that 0.03 CO (3000 clicks ÷ 1000 × 0.01) is added to the base rate
- **Expected Result**: Clicking component adds 0.03 CO to base rate
- **Verification**: Check `RewardCalculationService.calculateReward()` output

### 2. Booster Components

#### 2.1 Online Booster Test
- **Objective**: Verify that being online provides the 1.0 booster
- **Steps**:
  1. Log in as a verified user
  2. Check that the online booster is set to 1.0
- **Expected Result**: Online booster is 1.0
- **Verification**: Check `RewardCalculationService.calculateReward()` output

#### 2.2 Circle of Trust Booster Test
- **Objective**: Verify that Circle of Trust members contribute to the booster
- **Steps**:
  1. Log in as a user with a Circle of Trust
  2. Ensure different numbers of members are online (test with 3, 7, and 10 members)
  3. Check that the booster is calculated correctly:
     - 3 members: 3 × 0.142857142857 = ~0.43
     - 7 members: 7 × 0.142857142857 = ~1.0
     - 10 members: max at 7 × 0.142857142857 = ~1.0
- **Expected Result**: Circle of Trust booster is calculated correctly based on online members
- **Verification**: Check `CircleOfTrustService.getCircleOfTrustBoost()` output

#### 2.3 Connect Booster Test
- **Objective**: Verify that wallet connection provides the 1.0 booster
- **Steps**:
  1. Log in as a verified user
  2. Connect a Cardano wallet
  3. Check that the connect booster is set to 1.0
  4. Disconnect the wallet and verify the booster is removed
- **Expected Result**: Connect booster is 1.0 when wallet is connected, 0 when disconnected
- **Verification**: Check wallet connection status and booster calculation

### 3. Bonus Components

#### 3.1 Online Bonus Test
- **Objective**: Verify that being online provides the 100% bonus
- **Steps**:
  1. Log in as a verified user
  2. Check that the online bonus is set to 1.0 (100%)
- **Expected Result**: Online bonus is 1.0
- **Verification**: Check `RewardCalculationService.calculateReward()` output

#### 3.2 Bonds Bonus Test
- **Objective**: Verify that bonds contribute to the bonus percentage
- **Steps**:
  1. Log in as a user with different numbers of bonds
  2. Ensure different numbers of bonds are online (test with 20, 50, and 120 bonds)
  3. Check that the bonus is calculated correctly:
     - 20 bonds: 20 × 1% = 20%
     - 50 bonds: 50 × 1% = 50%
     - 120 bonds: max at 100%
- **Expected Result**: Bonds bonus is calculated correctly based on online bonds
- **Verification**: Check bonus calculation in the reward service

#### 3.3 Streak Bonus Test
- **Objective**: Verify that consecutive days contribute to the streak bonus
- **Steps**:
  1. Log in as a user with different streak lengths
  2. Test with streaks of 5, 15, and 30 days
  3. Check that the bonus is calculated correctly:
     - 5 days: 5 × 1% = 5%
     - 15 days: 15 × 1% = 15%
     - 30 days: 30 × 1% = 30%
  4. Test streak reset by missing a day
- **Expected Result**: Streak bonus is calculated correctly based on consecutive days
- **Verification**: Check `DailyResetService` and streak calculation

### 4. Formula Integration Tests

#### 4.1 Complete Formula Test
- **Objective**: Verify that the complete formula (Base Rate × Booster × Bonus) calculates correctly
- **Steps**:
  1. Set up a test scenario with known values:
     - Base Rate: 10 (online) + 0.5 (steps) + 0.03 (clicks) = 10.53
     - Booster: 1.0 (online) + 0.43 (3 CoT members) + 1.0 (connected) = 2.43
     - Bonus: 1.0 (online) + 0.2 (20 bonds) + 0.05 (5-day streak) = 1.25
  2. Calculate expected result: 10.53 × 2.43 × 1.25 = ~32.0 CO
  3. Run the actual calculation
- **Expected Result**: Final CO calculation matches the expected result
- **Verification**: Check `RewardCalculationService.calculateReward()` output

#### 4.2 Edge Cases Test
- **Objective**: Verify that the formula handles edge cases correctly
- **Steps**:
  1. Test with minimum values (just verified, no steps, no clicks, no CoT, no bonds, no streak)
  2. Test with maximum values (all components at their maximum)
  3. Test with invalid values (negative steps, etc.)
- **Expected Result**: Formula handles edge cases gracefully
- **Verification**: Check error handling and boundary conditions

### 5. Blockchain Integration Tests

#### 5.1 Settlement Transaction Test
- **Objective**: Verify that CO values are correctly included in settlement transactions
- **Steps**:
  1. Complete a mining session with known CO value
  2. Trigger a daily reset
  3. Verify that the settlement transaction includes the correct CO amount
- **Expected Result**: Settlement transaction contains the correct CO value
- **Verification**: Check transaction details in `CardanoSettlementService`

#### 5.2 Claiming Test
- **Objective**: Verify that claiming burns 50% of CO and sends tokens correctly
- **Steps**:
  1. Accumulate a known amount of CO
  2. Initiate a claim
  3. Verify that 50% of CO is burned
  4. Verify that tokens are sent to the wallet
- **Expected Result**: 50% of CO is burned and tokens are received
- **Verification**: Check `DispenserService.processClaim()` output

#### 5.3 Airdrop Allocation Test
- **Objective**: Verify that airdrop allocation is calculated correctly
- **Steps**:
  1. Set up a test environment with known CO balances
  2. Create an airdrop with a known amount
  3. Verify that each user's allocation is proportional to their CO balance
- **Expected Result**: Airdrop allocations are proportional to CO balances
- **Verification**: Check `CardanoSettlementService.calculateUserAirdropAllocation()` output

### 6. System Integration Tests

#### 6.1 Daily Reset Test
- **Objective**: Verify that the daily reset at 02:00 UTC works correctly
- **Steps**:
  1. Set up test users with mining activity
  2. Simulate time passing to 02:00 UTC
  3. Verify that reset operations occur:
     - Settlement transactions are created
     - Streaks are updated
     - Global stats are updated
- **Expected Result**: All reset operations occur correctly at 02:00 UTC
- **Verification**: Check `DailyResetService.performDailyReset()` output

#### 6.2 Circle of Trust Requirement Test
- **Objective**: Verify that the 7-member requirement for CNA airdrops works
- **Steps**:
  1. Set up test users with different Circle of Trust configurations
  2. Test airdrop allocation with < 7 members and ≥ 7 members
- **Expected Result**: Only users with ≥ 7 CoT members receive CNA airdrops
- **Verification**: Check airdrop allocation calculations

## Debugging Tools

### Console Logging
Add strategic console logs to track values through the calculation process:

```typescript
console.log('Base Rate Components:', {
  online: onlineReward,
  walking: stepReward,
  clicking: clickReward,
  total: baseReward
});

console.log('Booster Components:', {
  online: onlineBooster,
  circleOfTrust: circleOfTrustBooster,
  connect: connectBooster,
  total: boosterMultiplier
});

console.log('Bonus Components:', {
  online: onlineBonus,
  bonds: bondsBonus,
  streak: streakBonus,
  total: bonusMultiplier
});

console.log('Final Calculation:', {
  baseReward,
  boosterMultiplier,
  bonusMultiplier,
  finalReward
});
```

### Test Mode
Create a test mode that allows you to manually set values for testing:

```typescript
// Add to RewardCalculationService
public setTestValues(testValues: {
  steps?: number;
  clicks?: number;
  verified?: boolean;
  streakDays?: number;
  circleOfTrustMembers?: number;
  connectedWallet?: boolean;
  onlineBonds?: number;
}): void {
  this.testMode = true;
  this.testValues = testValues;
}

public disableTestMode(): void {
  this.testMode = false;
  this.testValues = {};
}
```

## Conclusion

By systematically testing each component of the CO reward system, you can ensure that all features are working correctly and contributing to the CO value being sent to the smart contract. Document any issues found during testing and address them before deploying to production.
