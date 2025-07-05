import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const { extra } = Constants.expoConfig || {};

// Check if we're in a build environment
const isBuildTime = process.env.EAS_BUILD_RUNNER || 
                   process.env.EXPO_BUILD_RUNNER || 
                   process.env.EAS_BUILD || 
                   process.env.CI;

// Simple function to get environment variables with Expo web support
const getEnvVar = (key: string) => {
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
};

// Only log debug info if not in build time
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
  if (envValue && !isBuildTime) {
    console.log(`✅ Found ${key} in environment`);
    return envValue;
  }
  
  if (!isBuildTime) {
    console.log(`❌ Missing ${key}`);
  }
  return undefined;
};

// Check if we have required AWS config
const hasRequiredConfig = () => {
  if (isBuildTime) return false;
  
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
};

// Platform-specific OAuth configuration
const getOAuthConfig = () => {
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
};

// AWS configuration - only create if not in build time
const config = isBuildTime ? {} : {
  Auth: {
    region: getEnvVar('APP_AWS_REGION'),
    userPoolId: getEnvVar('COGNITO_USER_POOLS_ID'),
    userPoolWebClientId: getEnvVar('COGNITO_USER_POOLS_CLIENT_ID'),
    // identityPoolId: getEnvVar('COGNITO_IDENTITY_POOL_ID'), // Temporarily commented out
    mandatorySignIn: true,
    // Temporarily disable OAuth configuration to fix initialization errors
    // ...(getEnvVar('COGNITO_DOMAIN') && { oauth: getOAuthConfig() })
  },
  API: {
    aws_appsync_graphqlEndpoint: getEnvVar('APPSYNC_GRAPHQL_ENDPOINT'),
    aws_appsync_region: getEnvVar('APP_AWS_REGION'),
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
    ...(getEnvVar('APPSYNC_REALTIME_ENDPOINT') && { 
      aws_appsync_realtime_endpoint: getEnvVar('APPSYNC_REALTIME_ENDPOINT')
    })
  },
  Storage: {
    AWSS3: {
      bucket: getEnvVar('S3_BUCKET_NAME') || getEnvVar('EXPO_PUBLIC_S3_BUCKET_NAME') || '',
      region: getEnvVar('APP_AWS_REGION') || getEnvVar('EXPO_PUBLIC_APP_AWS_REGION') || 'us-east-1',
    }
  },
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

if (isBuildTime) {
  console.log('🚫 Build environment detected - completely skipping all AWS configuration');
  isConfigured = false;
} else {
  try {
    console.log('🔧 Configuring AWS...');
    
    if (hasRequiredConfig()) {
      console.log('📋 Attempting Amplify configuration with valid config...');
      Amplify.configure(config);
      isConfigured = true;
      console.log('✅ AWS configuration successful');
    } else {
      console.warn('⚠️ Missing required AWS environment variables - authentication will be limited');
      console.warn('💡 For Expo web, make sure your environment variables are prefixed with EXPO_PUBLIC_');
      console.warn('Example: EXPO_PUBLIC_APP_AWS_REGION, EXPO_PUBLIC_COGNITO_USER_POOLS_ID, etc.');
      
      // For development, we can still initialize without full config
      if (getEnvVar('APP_AWS_REGION')) {
        console.log('🧪 Attempting partial configuration for development...');
        try {
          Amplify.configure({
            Auth: {
              region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
              // Only include valid configs
              ...(getEnvVar('COGNITO_USER_POOLS_ID') && {
                userPoolId: getEnvVar('COGNITO_USER_POOLS_ID'),
              }),
              ...(getEnvVar('COGNITO_USER_POOLS_CLIENT_ID') && {
                userPoolWebClientId: getEnvVar('COGNITO_USER_POOLS_CLIENT_ID'),
              }),
              mandatorySignIn: false, // More lenient for development
            }
          });
          console.log('✅ Partial AWS configuration successful for development');
          isConfigured = true;
        } catch (partialError) {
          console.warn('⚠️ Partial configuration also failed:', partialError);
          isConfigured = false;
        }
      } else {
        isConfigured = false;
      }
    }
  } catch (error) {
    console.error('❌ Failed to configure AWS:', error);
    console.error('🔧 This may be due to missing environment variables or invalid OAuth configuration');
    isConfigured = false;
  }
}

export default config;
export { isConfigured };