// Test script for wallet-only authentication
const { WalletAuthService } = require('./src/services/WalletAuthService');

async function testWalletAuth() {
  console.log('🧪 Testing Wallet-Only Authentication...\n');
  
  const walletAuth = WalletAuthService.getInstance();
  
  try {
    // Test 1: Create new wallet
    console.log('1️⃣ Creating new wallet...');
    const newWallet = await walletAuth.createNewWallet();
    
    if (newWallet) {
      console.log('✅ New wallet created successfully!');
      console.log('   Seed Phrase:', newWallet.seedPhrase);
      console.log('   User ID:', newWallet.user.id);
      console.log('   Wallet Address:', newWallet.user.walletAddress);
      console.log('   Username:', newWallet.user.username);
    } else {
      console.log('❌ Failed to create new wallet');
      return;
    }
    
    console.log('\n2️⃣ Testing wallet sign-in...');
    const signInResult = await walletAuth.signInWithSeedPhrase(newWallet.seedPhrase);
    
    if (signInResult.success) {
      console.log('✅ Wallet sign-in successful!');
      console.log('   User:', signInResult.user);
    } else {
      console.log('❌ Wallet sign-in failed:', signInResult.error);
    }
    
    console.log('\n3️⃣ Testing authentication status...');
    const isAuth = await walletAuth.isAuthenticated();
    console.log('   Is Authenticated:', isAuth);
    
    const currentUser = walletAuth.getCurrentUser();
    console.log('   Current User:', currentUser);
    
    console.log('\n4️⃣ Testing wallet balance...');
    const balance = await walletAuth.getWalletBalance(newWallet.user.walletAddress);
    console.log('   Wallet Balance:', balance);
    
    console.log('\n5️⃣ Testing sign out...');
    await walletAuth.signOut();
    
    const isAuthAfterSignOut = await walletAuth.isAuthenticated();
    console.log('   Is Authenticated after sign out:', isAuthAfterSignOut);
    
    console.log('\n🎉 All tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testWalletAuth();
