import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Prevent AWS initialization during build time
const isBuildTime = typeof window === 'undefined' && typeof global !== 'undefined' && !(global as any).__DEV__;

const { extra } = Constants.expoConfig || {};

// Simple function to get environment variables with Expo web support
const getEnvVar = (key: string) => {
  try {
    // First try from Expo config
    if (extra?.[key]) {
      return extra[key];
    }
    
    // For web platform, try process.env with EXPO_PUBLIC_ prefix
    if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env) {
      // Try direct key first
      if (process.env[key]) {
        return process.env[key];
      }
      // Try with EXPO_PUBLIC_ prefix (required for Expo web)
      if (process.env[`EXPO_PUBLIC_${key}`]) {
        return process.env[`EXPO_PUBLIC_${key}`];
      }
    }
    
    return undefined;
  } catch (error) {
    console.warn(`Error getting environment variable ${key}:`, error);
    return undefined;
  }
};

// Only run debug logging at runtime, not during build
if (!isBuildTime) {
  // TEST: Check if ANY environment variables are working
  console.log('🔧 Environment Variable Test:');
  console.log('NODE_ENV:', typeof process !== 'undefined' ? process.env.NODE_ENV : 'N/A');
  console.log('APP_AWS_REGION:', getEnvVar('APP_AWS_REGION'));
  console.log('EXPO_PUBLIC_APP_AWS_REGION:', getEnvVar('EXPO_PUBLIC_APP_AWS_REGION'));

  // DEBUG: Check GraphQL-related variables
  console.log('📊 GraphQL Config Debug:');
  console.log('- APPSYNC_GRAPHQL_ENDPOINT:', getEnvVar('APPSYNC_GRAPHQL_ENDPOINT'));
  console.log('- APPSYNC_REALTIME_ENDPOINT:', getEnvVar('APPSYNC_REALTIME_ENDPOINT'));
  console.log('- COGNITO_USER_POOLS_ID:', getEnvVar('COGNITO_USER_POOLS_ID'));
  console.log('- COGNITO_USER_POOLS_CLIENT_ID:', getEnvVar('COGNITO_USER_POOLS_CLIENT_ID') ? '✅ Set' : '❌ Missing');
}

// Function to get env var with proper logging
const getEnvVarWithFallback = (key: string) => {
  const envValue = getEnvVar(key);
  if (envValue) {
    console.log(`✅ Found ${key} in environment`);
    return envValue;
  }
  
  console.log(`❌ Missing ${key}`);
  return undefined;
};

// Check if we have required AWS config
const hasRequiredConfig = () => {
  try {
    const required = [
      getEnvVar('APP_AWS_REGION'),
      getEnvVar('COGNITO_USER_POOLS_ID'),
      getEnvVar('COGNITO_USER_POOLS_CLIENT_ID'),
      getEnvVar('COGNITO_IDENTITY_POOL_ID')
    ];
    
    // Log what we have for debugging
    console.log('🔍 AWS Config Check:');
    console.log('- APP_AWS_REGION:', getEnvVar('APP_AWS_REGION'));
    console.log('- COGNITO_USER_POOLS_ID:', getEnvVar('COGNITO_USER_POOLS_ID') ? '✅ Set' : '❌ Missing');
    console.log('- COGNITO_USER_POOLS_CLIENT_ID:', getEnvVar('COGNITO_USER_POOLS_CLIENT_ID') ? '✅ Set' : '❌ Missing');
    console.log('- COGNITO_IDENTITY_POOL_ID:', getEnvVar('COGNITO_IDENTITY_POOL_ID') ? '✅ Set' : '❌ Missing');
    
    return required.every(val => val && val !== 'undefined');
  } catch (error) {
    console.error('Error checking AWS config:', error);
    return false;
  }
};

// Platform-specific OAuth configuration
const getOAuthConfig = () => {
  try {
    if (Platform.OS === 'web') {
      const domain = typeof window !== 'undefined' ? window.location.origin : 'https://localhost:3000';
      return {
        domain: getEnvVar('COGNITO_DOMAIN'),
        scope: ['email', 'openid', 'profile'],
        redirectSignIn: `${domain}/`,
        redirectSignOut: `${domain}/`,
        responseType: 'code'
      };
    } else {
      return {
        domain: getEnvVar('COGNITO_DOMAIN'),
        scope: ['email', 'openid', 'profile'],
        redirectSignIn: getEnvVar('COGNITO_REDIRECT_SIGNIN') || 'co.mining.app://',
        redirectSignOut: getEnvVar('COGNITO_REDIRECT_SIGNOUT') || 'co.mining.app://',
        responseType: 'code'
      };
    }
  } catch (error) {
    console.warn('Error creating OAuth config:', error);
    return null;
  }
};

// Safe configuration builder
const buildSafeConfig = () => {
  try {
    const config: any = {};
    
    // Auth configuration with validation
    const authConfig: any = {};
    
    const region = getEnvVar('APP_AWS_REGION');
    if (region) {
      authConfig.region = region;
    }
    
    const userPoolId = getEnvVar('COGNITO_USER_POOLS_ID');
    if (userPoolId) {
      authConfig.userPoolId = userPoolId;
    }
    
    const userPoolWebClientId = getEnvVar('COGNITO_USER_POOLS_CLIENT_ID');
    if (userPoolWebClientId) {
      authConfig.userPoolWebClientId = userPoolWebClientId;
    }
    
    const identityPoolId = getEnvVar('COGNITO_IDENTITY_POOL_ID');
    if (identityPoolId) {
      authConfig.identityPoolId = identityPoolId;
    }
    
    authConfig.mandatorySignIn = false; // Set to false to prevent crashes
    
    config.Auth = authConfig;
    
    // API configuration
    const apiConfig: any = {};
    const graphqlEndpoint = getEnvVar('APPSYNC_GRAPHQL_ENDPOINT');
    if (graphqlEndpoint) {
      apiConfig.aws_appsync_graphqlEndpoint = graphqlEndpoint;
      apiConfig.aws_appsync_region = region || 'us-east-1';
      apiConfig.aws_appsync_authenticationType = 'AMAZON_COGNITO_USER_POOLS';
      
      const realtimeEndpoint = getEnvVar('APPSYNC_REALTIME_ENDPOINT');
      if (realtimeEndpoint) {
        apiConfig.aws_appsync_realtime_endpoint = realtimeEndpoint;
      }
    }
    
    if (Object.keys(apiConfig).length > 0) {
      config.API = apiConfig;
    }
    
    // Storage configuration
    config.Storage = {
      AWSS3: {
        bucket: getEnvVar('S3_BUCKET_NAME') || getEnvVar('EXPO_PUBLIC_S3_BUCKET_NAME') || '',
        region: region || 'us-east-1',
      }
    };
    
    return config;
  } catch (error) {
    console.error('Error building config:', error);
    return {};
  }
};

// AWS configuration
const config = buildSafeConfig();

// Extended configuration for our app services
const extendedConfig = {
  ...config,
  Lambda: {
    region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
    dailySettlementFunction: getEnvVar('LAMBDA_DAILY_SETTLEMENT') || 'Mining-Function'
  },
  DynamoDB: {
    region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
    usersTable: getEnvVar('DYNAMODB_USERS_TABLE') || 'Users',
    settlementsTable: getEnvVar('DYNAMODB_SETTLEMENTS_TABLE') || 'Settlements',
    airdropsTable: getEnvVar('DYNAMODB_AIRDROPS_TABLE') || 'Airdrops',
    claimsTable: getEnvVar('DYNAMODB_CLAIMS_TABLE') || 'AirdropClaims'
  },
  Cardano: {
    network: getEnvVar('CARDANO_NETWORK') || 'testnet',
    contractAddress: getEnvVar('CARDANO_CONTRACT_ADDRESS') || 'addr1qxy8m9h80pfz73hmxvhwehyaunnfnl05xhyczmzajf3jn5phqf950gzp6g3g39rz4l0c8yt2lmzc3l58qmeymm7tjcs2j0yyn',
    blockfrostApiKey: getEnvVar('BLOCKFROST_API_KEY') || '',
    lockPeriodDays: 365
  }
};

let isConfigured = false;

// Only initialize AWS at runtime, not during build
if (!isBuildTime) {
  try {
    console.log('🔧 Configuring AWS...');
    
    // Always attempt configuration, even with minimal config
    if (Object.keys(config).length > 0) {
      console.log('📋 Attempting Amplify configuration...');
      
      // Use a try-catch for the actual Amplify.configure call
      try {
        Amplify.configure(config);
        isConfigured = true;
        console.log('✅ AWS configuration successful');
      } catch (amplifyError) {
        console.warn('⚠️ Amplify configuration failed, but continuing:', amplifyError);
        isConfigured = false;
      }
    } else {
      console.warn('⚠️ No valid AWS configuration found - authentication will be limited');
      console.warn('💡 For Expo web, make sure your environment variables are prefixed with EXPO_PUBLIC_');
      console.warn('Example: EXPO_PUBLIC_APP_AWS_REGION, EXPO_PUBLIC_COGNITO_USER_POOLS_ID, etc.');
      isConfigured = false;
    }
  } catch (error) {
    console.error('❌ Failed to configure AWS (non-fatal):', error);
    isConfigured = false;
  }
} else {
  console.log('🏗️ Build time detected - skipping AWS initialization');
  isConfigured = false;
}

// TODO: After testing, replace this entire file with aws-config-minimal.ts
// For now, we'll use the minimal config
import minimalConfig, { isConfigured as minimalConfigured } from './aws-config-minimal';

export default minimalConfig;
export { minimalConfigured as isConfigured };