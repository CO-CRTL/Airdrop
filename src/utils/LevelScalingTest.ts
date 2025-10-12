/**
 * Test utility to verify level scaling formula
 * V = 10,000 × (1.2215)^(L-1)
 * Level 1 = 10,000
 * Level 100 = $1 trillion
 */

import LevelScalingService from '../services/LevelScalingService';

export const testLevelScaling = () => {
  const service = LevelScalingService.getInstance();
  
  console.log('🧪 Testing Level Scaling Formula');
  console.log('Formula: V = 10,000 × (1.2215)^(L-1)');
  console.log('');

  // Test level 1
  const level1Value = service.getValueForLevel(1);
  console.log(`Level 1: $${level1Value.toLocaleString()} (Expected: $10,000)`);
  console.log(`✅ Level 1 correct: ${level1Value === 10000}`);

  // Test level 100
  const level100Value = service.getValueForLevel(100);
  console.log(`Level 100: $${level100Value.toLocaleString()} (Expected: $1,000,000,000,000)`);
  console.log(`✅ Level 100 correct: ${service.verifyLevel100Value()}`);

  // Test some milestone levels
  const milestones = [10, 25, 50, 75, 100];
  console.log('\n📊 Milestone Levels:');
  milestones.forEach(level => {
    const value = service.getValueForLevel(level);
    const formatted = service.getLevelInfo(value);
    console.log(`Level ${level}: ${formatted.valueFormatted}`);
  });

  // Test reverse calculation
  console.log('\n🔄 Reverse Calculation Test:');
  const testValues = [10000, 100000, 1000000, 1000000000, 1000000000000];
  testValues.forEach(value => {
    const calculatedLevel = service.getLevelForValue(value);
    const backToValue = service.getValueForLevel(calculatedLevel);
    const isAccurate = Math.abs(backToValue - value) / value < 0.01; // 1% tolerance
    console.log(`Value $${value.toLocaleString()} → Level ${calculatedLevel} → $${backToValue.toLocaleString()} (${isAccurate ? '✅' : '❌'})`);
  });

  // Test scaling stats
  const stats = service.getScalingStats();
  console.log('\n📈 Scaling Statistics:');
  console.log(`Base Value: $${stats.baseValue.toLocaleString()}`);
  console.log(`Scaling Factor: ${stats.scalingFactor}`);
  console.log(`Level 100 Value: ${stats.level100ValueFormatted}`);
  console.log(`Is Level 100 Correct: ${stats.isLevel100Correct ? '✅' : '❌'}`);

  return {
    level1Correct: level1Value === 10000,
    level100Correct: service.verifyLevel100Value(),
    stats
  };
};

export default testLevelScaling;
