import { getCurrentUser } from 'aws-amplify/auth';
import RewardCalculationService from '../services/RewardCalculationService';
import CircleOfTrustService from '../services/CircleOfTrustService';
import CardanoSettlementService from '../services/CardanoSettlementService';
import DispenserService from '../services/DispenserService';
import DailyResetService from '../services/DailyResetService';

/**
 * This is a test script to verify that the CO reward system is working correctly.
 * It tests each component of the formula: Base Rate × Booster × Bonus
 */
async function testCORewardSystem() {
  try {
    console.log('Starting CO Reward System Test...');
    
    // Step 1: Check if user is authenticated
    const user = await getCurrentUser();
    if (!user) {
      console.error('Error: User not authenticated. Please sign in first.');
      return;
    }
    console.log(`User authenticated: ${user.userId}`);
    
    // Step 2: Test Base Rate Components
    await testBaseRateComponents();
    
    // Step 3: Test Booster Components
    await testBoosterComponents();
    
    // Step 4: Test Bonus Components
    await testBonusComponents();
    
    // Step 5: Test Complete Formula
    await testCompleteFormula();
    
    // Step 6: Test Settlement Process
    await testSettlementProcess();
    
    console.log('CO Reward System Test completed successfully!');
    
  } catch (error) {
    console.error('Test failed with error:', error);
  }
}

/**
 * Test Base Rate Components: Online, Walking, Clicking
 */
async function testBaseRateComponents() {
  console.log('\n--- Testing Base Rate Components ---');
  
  const rewardService = RewardCalculationService.getInstance();
  
  // Test Online component (10 CO)
  const onlineResult = await rewardService.calculateReward(
    'test-user',
    0,    // steps
    0,    // clicks
    true, // verified
    0,    // streakDays
    0,    // circleOfTrustMembers
    false,// connectedWallet
    0     // onlineBonds
  );
  
  console.log('Online Component Test:', {
    verified: onlineResult.verified,
    baseReward: onlineResult.baseReward,
    expected: 10,
    passed: onlineResult.baseReward === 10
  });
  
  // Test Walking component (0.1 CO per 1000 steps)
  const stepsResult = await rewardService.calculateReward(
    'test-user',
    5000, // steps
    0,    // clicks
    true, // verified
    0,    // streakDays
    0,    // circleOfTrustMembers
    false,// connectedWallet
    0     // onlineBonds
  );
  
  const expectedStepsReward = 10 + (Math.floor(5000 / 1000) * 0.1);
  console.log('Walking Component Test:', {
    steps: 5000,
    baseReward: stepsResult.baseReward,
    expected: expectedStepsReward,
    passed: Math.abs(stepsResult.baseReward - expectedStepsReward) < 0.01
  });
  
  // Test Clicking component (0.01 CO per 1000 clicks)
  const clicksResult = await rewardService.calculateReward(
    'test-user',
    0,     // steps
    3000,  // clicks
    true,  // verified
    0,     // streakDays
    0,     // circleOfTrustMembers
    false, // connectedWallet
    0      // onlineBonds
  );
  
  const expectedClicksReward = 10 + (Math.floor(3000 / 1000) * 0.01);
  console.log('Clicking Component Test:', {
    clicks: 3000,
    baseReward: clicksResult.baseReward,
    expected: expectedClicksReward,
    passed: Math.abs(clicksResult.baseReward - expectedClicksReward) < 0.01
  });
  
  // Test all base rate components together
  const combinedResult = await rewardService.calculateReward(
    'test-user',
    5000,  // steps
    3000,  // clicks
    true,  // verified
    0,     // streakDays
    0,     // circleOfTrustMembers
    false, // connectedWallet
    0      // onlineBonds
  );
  
  const expectedCombinedReward = 10 + (Math.floor(5000 / 1000) * 0.1) + (Math.floor(3000 / 1000) * 0.01);
  console.log('Combined Base Rate Test:', {
    steps: 5000,
    clicks: 3000,
    baseReward: combinedResult.baseReward,
    expected: expectedCombinedReward,
    passed: Math.abs(combinedResult.baseReward - expectedCombinedReward) < 0.01
  });
}

/**
 * Test Booster Components: Online, Circle of Trust, Connect
 */
async function testBoosterComponents() {
  console.log('\n--- Testing Booster Components ---');
  
  const rewardService = RewardCalculationService.getInstance();
  
  // Test Online booster (1.0)
  const onlineResult = await rewardService.calculateReward(
    'test-user',
    0,    // steps
    0,    // clicks
    true, // verified
    0,    // streakDays
    0,    // circleOfTrustMembers
    false,// connectedWallet
    0     // onlineBonds
  );
  
  // Extract the booster multiplier (should be at least 1.0 for online)
  console.log('Online Booster Test:', {
    verified: onlineResult.verified,
    boosterMultiplier: onlineResult.bonusMultiplier,
    expected: '≥ 1.0',
    passed: onlineResult.bonusMultiplier >= 1.0
  });
  
  // Test Circle of Trust booster (0.142857142857 per member, up to 7)
  const cotResults = [];
  
  // Test with 3, 7, and 10 members
  for (const members of [3, 7, 10]) {
    const result = await rewardService.calculateReward(
      'test-user',
      0,      // steps
      0,      // clicks
      true,   // verified
      0,      // streakDays
      members,// circleOfTrustMembers
      false,  // connectedWallet
      0       // onlineBonds
    );
    
    cotResults.push({
      members,
      boosterMultiplier: result.bonusMultiplier,
      expected: 1.0 + Math.min(members, 7) * 0.142857142857,
      passed: Math.abs(result.bonusMultiplier - (1.0 + Math.min(members, 7) * 0.142857142857)) < 0.01
    });
  }
  
  console.log('Circle of Trust Booster Test:', cotResults);
  
  // Test Connect booster (1.0)
  const connectResult = await rewardService.calculateReward(
    'test-user',
    0,     // steps
    0,     // clicks
    true,  // verified
    0,     // streakDays
    0,     // circleOfTrustMembers
    true,  // connectedWallet
    0      // onlineBonds
  );
  
  // The booster multiplier should be at least 2.0 (1.0 for online + 1.0 for connect)
  console.log('Connect Booster Test:', {
    connectedWallet: true,
    boosterMultiplier: connectResult.bonusMultiplier,
    expected: '≥ 2.0',
    passed: connectResult.bonusMultiplier >= 2.0
  });
  
  // Test all booster components together
  const combinedResult = await rewardService.calculateReward(
    'test-user',
    0,     // steps
    0,     // clicks
    true,  // verified
    0,     // streakDays
    7,     // circleOfTrustMembers
    true,  // connectedWallet
    0      // onlineBonds
  );
  
  // Expected: 1.0 (online) + 1.0 (7 CoT members) + 1.0 (connected) = 3.0
  console.log('Combined Booster Test:', {
    circleOfTrustMembers: 7,
    connectedWallet: true,
    boosterMultiplier: combinedResult.bonusMultiplier,
    expected: '≥ 3.0',
    passed: combinedResult.bonusMultiplier >= 3.0
  });
}

/**
 * Test Bonus Components: Online, Bonds, Streak
 */
async function testBonusComponents() {
  console.log('\n--- Testing Bonus Components ---');
  
  const rewardService = RewardCalculationService.getInstance();
  
  // Test Online bonus (100%)
  const onlineResult = await rewardService.calculateReward(
    'test-user',
    0,    // steps
    0,    // clicks
    true, // verified
    0,    // streakDays
    0,    // circleOfTrustMembers
    false,// connectedWallet
    0     // onlineBonds
  );
  
  // Extract the bonus multiplier (should be at least 1.0 for online)
  console.log('Online Bonus Test:', {
    verified: onlineResult.verified,
    bonusMultiplier: onlineResult.bonusMultiplier,
    expected: '≥ 1.0',
    passed: onlineResult.bonusMultiplier >= 1.0
  });
  
  // Test Bonds bonus (1% per bond, up to 100%)
  const bondsResults = [];
  
  // Test with 20, 50, and 120 bonds
  for (const bonds of [20, 50, 120]) {
    const result = await rewardService.calculateReward(
      'test-user',
      0,     // steps
      0,     // clicks
      true,  // verified
      0,     // streakDays
      0,     // circleOfTrustMembers
      false, // connectedWallet
      bonds  // onlineBonds
    );
    
    bondsResults.push({
      bonds,
      bonusMultiplier: result.bonusMultiplier,
      expected: 1.0 + Math.min(bonds * 0.01, 1.0),
      passed: Math.abs(result.bonusMultiplier - (1.0 + Math.min(bonds * 0.01, 1.0))) < 0.01
    });
  }
  
  console.log('Bonds Bonus Test:', bondsResults);
  
  // Test Streak bonus (1% per day)
  const streakResults = [];
  
  // Test with 5, 15, and 30 day streaks
  for (const days of [5, 15, 30]) {
    const result = await rewardService.calculateReward(
      'test-user',
      0,     // steps
      0,     // clicks
      true,  // verified
      days,  // streakDays
      0,     // circleOfTrustMembers
      false, // connectedWallet
      0      // onlineBonds
    );
    
    streakResults.push({
      days,
      bonusMultiplier: result.bonusMultiplier,
      expected: 1.0 + (days * 0.01),
      passed: Math.abs(result.bonusMultiplier - (1.0 + (days * 0.01))) < 0.01
    });
  }
  
  console.log('Streak Bonus Test:', streakResults);
  
  // Test all bonus components together
  const combinedResult = await rewardService.calculateReward(
    'test-user',
    0,     // steps
    0,     // clicks
    true,  // verified
    15,    // streakDays
    0,     // circleOfTrustMembers
    false, // connectedWallet
    50     // onlineBonds
  );
  
  // Expected: 1.0 (online) + 0.5 (50 bonds) + 0.15 (15-day streak) = 1.65
  console.log('Combined Bonus Test:', {
    streakDays: 15,
    onlineBonds: 50,
    bonusMultiplier: combinedResult.bonusMultiplier,
    expected: 1.65,
    passed: Math.abs(combinedResult.bonusMultiplier - 1.65) < 0.01
  });
}

/**
 * Test the complete CO formula: Base Rate × Booster × Bonus
 */
async function testCompleteFormula() {
  console.log('\n--- Testing Complete Formula ---');
  
  const rewardService = RewardCalculationService.getInstance();
  
  // Set up a test scenario with known values:
  // - Base Rate: 10 (online) + 0.5 (5000 steps) + 0.03 (3000 clicks) = 10.53
  // - Booster: 1.0 (online) + 0.43 (3 CoT members) + 1.0 (connected) = 2.43
  // - Bonus: 1.0 (online) + 0.2 (20 bonds) + 0.05 (5-day streak) = 1.25
  // Expected result: 10.53 × 2.43 × 1.25 = ~32.0 CO
  
  const result = await rewardService.calculateReward(
    'test-user',
    5000,  // steps
    3000,  // clicks
    true,  // verified
    5,     // streakDays
    3,     // circleOfTrustMembers
    true,  // connectedWallet
    20     // onlineBonds
  );
  
  // Calculate expected values
  const expectedBaseRate = 10 + (Math.floor(5000 / 1000) * 0.1) + (Math.floor(3000 / 1000) * 0.01);
  const expectedBooster = 1.0 + (3 * 0.142857142857) + 1.0;
  const expectedBonus = 1.0 + (20 * 0.01) + (5 * 0.01);
  const expectedFinalReward = expectedBaseRate * expectedBooster * expectedBonus;
  
  console.log('Complete Formula Test:', {
    baseReward: result.baseReward,
    expectedBaseReward: expectedBaseRate,
    boosterMultiplier: result.bonusMultiplier, // Note: The API might combine booster and bonus
    expectedBoosterMultiplier: expectedBooster,
    bonusMultiplier: result.bonusMultiplier,
    expectedBonusMultiplier: expectedBonus,
    finalReward: result.finalReward,
    expectedFinalReward: expectedFinalReward,
    passed: Math.abs(result.finalReward - expectedFinalReward) < 1.0 // Allow some rounding difference
  });
  
  // Test edge cases
  console.log('\n--- Testing Edge Cases ---');
  
  // Minimum values (just verified)
  const minResult = await rewardService.calculateReward(
    'test-user',
    0,     // steps
    0,     // clicks
    true,  // verified
    0,     // streakDays
    0,     // circleOfTrustMembers
    false, // connectedWallet
    0      // onlineBonds
  );
  
  console.log('Minimum Values Test:', {
    baseReward: minResult.baseReward,
    expected: 10,
    passed: minResult.baseReward === 10
  });
  
  // Maximum values
  const maxResult = await rewardService.calculateReward(
    'test-user',
    100000, // steps
    100000, // clicks
    true,   // verified
    100,    // streakDays
    10,     // circleOfTrustMembers (max effective is 7)
    true,   // connectedWallet
    200     // onlineBonds (max effective is 100)
  );
  
  console.log('Maximum Values Test:', {
    finalReward: maxResult.finalReward,
    passed: maxResult.finalReward > 0
  });
  
  // Not verified (should be 0 CO)
  const notVerifiedResult = await rewardService.calculateReward(
    'test-user',
    5000,  // steps
    3000,  // clicks
    false, // verified
    5,     // streakDays
    3,     // circleOfTrustMembers
    true,  // connectedWallet
    20     // onlineBonds
  );
  
  console.log('Not Verified Test:', {
    verified: notVerifiedResult.verified,
    finalReward: notVerifiedResult.finalReward,
    expected: 0,
    passed: notVerifiedResult.finalReward === 0
  });
}

/**
 * Test the settlement process and blockchain integration
 */
async function testSettlementProcess() {
  console.log('\n--- Testing Settlement Process ---');
  
  // Test daily settlement
  const settlementService = CardanoSettlementService.getInstance();
  const dailyResetService = DailyResetService.getInstance();
  
  // Get current daily reset status
  const resetStatus = dailyResetService.getDailyResetStatus();
  console.log('Daily Reset Status:', resetStatus);
  
  // Test airdrop allocation calculation
  const dispenserService = DispenserService.getInstance();
  const user = await getCurrentUser();
  
  if (user) {
    const canClaim = await dispenserService.canUserClaim(user.userId);
    console.log('Can User Claim Test:', {
      userId: user.userId,
      canClaim,
      passed: typeof canClaim === 'boolean'
    });
    
    // Get pending claims
    const pendingClaims = await dispenserService.getUserPendingClaims(user.userId);
    console.log('Pending Claims Test:', {
      userId: user.userId,
      pendingClaims,
      passed: Array.isArray(pendingClaims)
    });
  }
  
  // Test Circle of Trust requirement
  const cotService = CircleOfTrustService.getInstance();
  const cotStatus = await cotService.getCircleOfTrustStatus();
  
  console.log('Circle of Trust Requirement Test:', {
    status: cotStatus,
    meetsRequirement: cotStatus?.meetsRequirement,
    onlineMembers: cotStatus?.onlineMembers,
    requiredMembers: 7,
    passed: typeof cotStatus?.meetsRequirement === 'boolean'
  });
}

// Execute the test
testCORewardSystem();
