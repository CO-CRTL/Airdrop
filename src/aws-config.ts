import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const { extra } = Constants.expoConfig || {};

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

// TEST: Check if ANY environment variables are working
console.log('🔧 Environment Variable Test:');
console.log('NODE_ENV:', typeof process !== 'undefined' ? process.env.NODE_ENV : 'N/A');
console.log('APP_AWS_REGION:', getEnvVar('APP_AWS_REGION'));
console.log('EXPO_PUBLIC_APP_AWS_REGION:', getEnvVar('EXPO_PUBLIC_APP_AWS_REGION'));

// TEMPORARY: Hardcoded values for testing (REMOVE AFTER TESTING)
// Fill these with your actual AWS values:
  const TEMP_TEST_VALUES = {
    APP_AWS_REGION: 'eu-north-1',
    COGNITO_USER_POOLS_ID: 'eu-north-1_a5MDRaYsb',
    COGNITO_USER_POOL_CLIENT_ID: '4guebm581bvhmdg65dl2ive6gi',
    COGNITO_IDENTITY_POOL_ID: 'eu-north-1:d86670d4-3534-4f2c-93eb-44aaf06cf139'
  };

// Function to get env var with temp fallback for testing
const getEnvVarWithFallback = (key: string) => {
  const envValue = getEnvVar(key);
  if (envValue) {
    console.log(`✅ Found ${key} in environment`);
    return envValue;
  }
  
  // TEMPORARY: Use hardcoded values if environment fails
  if (TEMP_TEST_VALUES[key as keyof typeof TEMP_TEST_VALUES]) {
    console.log(`⚠️ Using hardcoded ${key} for testing`);
    return TEMP_TEST_VALUES[key as keyof typeof TEMP_TEST_VALUES];
  }
  
  console.log(`❌ Missing ${key}`);
  return undefined;
};

// Check if we have required AWS config
const hasRequiredConfig = () => {
  const required = [
    getEnvVarWithFallback('APP_AWS_REGION'),
    getEnvVarWithFallback('COGNITO_USER_POOLS_ID'),
    getEnvVarWithFallback('COGNITO_USER_POOL_CLIENT_ID'),
    getEnvVarWithFallback('COGNITO_IDENTITY_POOL_ID')
  ];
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

// AWS configuration
const config = {
  Auth: {
    region: getEnvVarWithFallback('APP_AWS_REGION'),
    userPoolId: getEnvVarWithFallback('COGNITO_USER_POOLS_ID'),
    userPoolWebClientId: getEnvVarWithFallback('COGNITO_USER_POOL_CLIENT_ID'),
    identityPoolId: getEnvVarWithFallback('COGNITO_IDENTITY_POOL_ID'),
    mandatorySignIn: true,
    ...(getEnvVar('COGNITO_DOMAIN') && { oauth: getOAuthConfig() })
  },
  API: {
    aws_appsync_graphqlEndpoint: getEnvVar('APPSYNC_GRAPHQL_ENDPOINT'),
    aws_appsync_region: getEnvVarWithFallback('APP_AWS_REGION'),
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
    ...(getEnvVar('APPSYNC_REALTIME_ENDPOINT') && { 
      aws_appsync_realtime_endpoint: getEnvVar('APPSYNC_REALTIME_ENDPOINT')
    })
  },
  Storage: {
    AWSS3: {
      bucket: getEnvVar('S3_BUCKET_NAME') || '',
      region: getEnvVarWithFallback('APP_AWS_REGION') || 'us-east-1',
    }
  },
  Lambda: {
    region: getEnvVarWithFallback('APP_AWS_REGION') || 'us-east-1',
    dailySettlementFunction: getEnvVar('LAMBDA_DAILY_SETTLEMENT') || 'daily-settlement-function'
  },
  DynamoDB: {
    region: getEnvVarWithFallback('APP_AWS_REGION') || 'us-east-1',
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

try {
  console.log('🔧 Configuring AWS...');
  
  if (hasRequiredConfig()) {
    Amplify.configure(config);
    isConfigured = true;
    console.log('✅ AWS configuration successful');
  } else {
    console.error('❌ Missing required AWS environment variables');
    console.error('💡 For Expo web, make sure your environment variables are prefixed with EXPO_PUBLIC_');
    console.error('Example: EXPO_PUBLIC_APP_AWS_REGION, EXPO_PUBLIC_COGNITO_USER_POOLS_ID, etc.');
    isConfigured = false;
  }
} catch (error) {
  console.error('❌ Failed to configure AWS:', error);
  isConfigured = false;
}

export default config;
export { isConfigured };