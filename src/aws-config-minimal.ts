// Wallet-only AWS configuration (no Cognito)
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AppSyncClient from './services/AppSyncClient';

// Get environment variables from EAS build
const getEnvVar = (key: string) => {
  // In EAS builds, environment variables are injected directly
  // We can access them through Constants.expoConfig.extra
  const { extra } = Constants.expoConfig || {};
  
  // Debug: Log what's available
  console.log(`🔍 Looking for env var: ${key}`);
  console.log(`📱 Platform: ${Platform.OS}`);
  console.log(`📋 Available config keys:`, extra ? Object.keys(extra) : 'No extra config');
  
  // Try Expo config first (this is where EAS env vars end up)
  if (extra?.[key]) {
    console.log(`✅ Found ${key} in Expo config:`, extra[key]?.substring(0, 10) + '...');
    return extra[key];
  }
  
  // Fallback for web development
  if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env) {
    const value = process.env[key];
    if (value) {
      console.log(`✅ Found ${key} in process.env:`, value.substring(0, 10) + '...');
      return value;
    }
  }
  
  console.log(`❌ ${key} not found anywhere`);
  return undefined;
};

// Wallet-only AWS configuration
const walletConfig = {
  region: getEnvVar('APP_AWS_REGION') || getEnvVar('EXPO_PUBLIC_APP_AWS_REGION') || 'us-east-1',
  graphqlEndpoint: getEnvVar('APPSYNC_GRAPHQL_ENDPOINT') || getEnvVar('EXPO_PUBLIC_APPSYNC_GRAPHQL_ENDPOINT') || 'https://placeholder.appsync-api.us-east-1.amazonaws.com/graphql',
};

// Validate required configuration for wallet-only auth
const validateConfig = () => {
  const graphqlEndpoint = walletConfig.graphqlEndpoint;
  
  // Check if we have real values (not placeholders)
  const hasRealConfig = graphqlEndpoint && !graphqlEndpoint.includes('placeholder');
  
  if (!hasRealConfig) {
    console.warn('⚠️ Using placeholder AWS configuration. Set these environment variables for full functionality:');
    if (graphqlEndpoint?.includes('placeholder')) console.warn('- APPSYNC_GRAPHQL_ENDPOINT');
    return false;
  }
  
  return true;
};



// Check if configuration is valid without configuring
let isConfigured = validateConfig();

// Function to check if AWS is configured (call this instead of importing isConfigured)
const checkIfConfigured = () => {
  return isConfigured;
};

// Update the isConfigured flag when configureAWS is called
const configureAWS = () => {
  try {
    if (validateConfig()) {
      console.log('🔧 Configuring wallet-only AWS setup...');
      
      // Configure AppSync client for wallet authentication
      AppSyncClient.getInstance().configure({
        endpoint: walletConfig.graphqlEndpoint
        // No API key - will use Lambda authorizer
      });
      
      console.log('✅ AWS AppSync configured successfully for wallet authentication');
      console.log('📊 Configuration:');
      console.log(`- Region: ${walletConfig.region}`);
      console.log(`- GraphQL: ${walletConfig.graphqlEndpoint ? '✅ Set' : '❌ Missing'}`);
      
      // Update the isConfigured flag
      isConfigured = true;
      return true;
    } else {
      console.warn('⚠️ AWS configuration incomplete - some features will be limited');
      isConfigured = false;
      return false;
    }
  } catch (error) {
    console.error('❌ Failed to configure AWS:', error);
    isConfigured = false;
    return false;
  }
};

export { checkIfConfigured, configureAWS, isConfigured };
export default walletConfig; 