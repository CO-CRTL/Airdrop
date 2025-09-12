const { execSync } = require('child_process');

console.log('Building and running CO Reward System test...');

try {
  // Build the TypeScript file
  execSync('npx tsc src/tests/CORewardSystemTest.ts --outDir dist/tests --esModuleInterop --resolveJsonModule', { stdio: 'inherit' });
  
  // Run the compiled JavaScript file
  execSync('node dist/tests/CORewardSystemTest.js', { stdio: 'inherit' });
  
  console.log('Test completed successfully!');
} catch (error) {
  console.error('Error running test:', error.message);
  process.exit(1);
}
