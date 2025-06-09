import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const { extra } = Constants.expoConfig || {};

// Check if we have required AWS config
const hasRequiredConfig = () => {
  const required = [
    extra?.APP_AWS_REGION,
    extra?.COGNITO_USER_POOL_ID,
    extra?.COGNITO_CLIENT_ID,
    extra?.COGNITO_IDENTITY_POOL_ID
  ];
  return required.every(val => val && val !== 'undefined');
};

// Platform-specific OAuth configuration
const getOAuthConfig = () => {
  if (Platform.OS === 'web') {
    return {
      domain: extra?.COGNITO_DOMAIN,
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: window.location.origin + '/',
      redirectSignOut: window.location.origin + '/',
      responseType: 'code'
    };
  } else {
    // Mobile platforms
    return {
      domain: extra?.COGNITO_DOMAIN,
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: extra?.COGNITO_REDIRECT_SIGNIN || 'co.mining.app://',
      redirectSignOut: extra?.COGNITO_REDIRECT_SIGNOUT || 'co.mining.app://',
      responseType: 'code'
    };
  }
};

// Real AWS configuration
const config = {
  Auth: {
    region: extra?.APP_AWS_REGION,
    userPoolId: extra?.COGNITO_USER_POOL_ID,
    userPoolWebClientId: extra?.COGNITO_CLIENT_ID,
    identityPoolId: extra?.COGNITO_IDENTITY_POOL_ID,
    mandatorySignIn: true,
    // Only include OAuth if we have a domain configured
    ...(extra?.COGNITO_DOMAIN && { oauth: getOAuthConfig() })
  },
  API: {
    aws_appsync_graphqlEndpoint: extra?.APPSYNC_GRAPHQL_ENDPOINT,
    aws_appsync_region: extra?.APP_AWS_REGION,
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
    ...(extra?.APPSYNC_REALTIME_ENDPOINT && { 
      aws_appsync_realtime_endpoint: extra.APPSYNC_REALTIME_ENDPOINT 
    })
  },
  // Add Storage configuration for web compatibility
  Storage: {
    AWSS3: {
      bucket: extra?.S3_BUCKET_NAME || '',
      region: extra?.APP_AWS_REGION || 'us-east-1',
    }
  },
  // Lambda configuration for daily settlement
  Lambda: {
    region: extra?.APP_AWS_REGION || 'us-east-1',
    dailySettlementFunction: extra?.LAMBDA_DAILY_SETTLEMENT || 'daily-settlement-function'
  },
  // DynamoDB configuration
  DynamoDB: {
    region: extra?.APP_AWS_REGION || 'us-east-1',
    usersTable: extra?.DYNAMODB_USERS_TABLE || 'Users',
    settlementsTable: extra?.DYNAMODB_SETTLEMENTS_TABLE || 'Settlements',
    airdropsTable: extra?.DYNAMODB_AIRDROPS_TABLE || 'Airdrops',
    claimsTable: extra?.DYNAMODB_CLAIMS_TABLE || 'AirdropClaims'
  },
  // Cardano blockchain configuration
  Cardano: {
    network: extra?.CARDANO_NETWORK || 'testnet',
    contractAddress: extra?.CARDANO_CONTRACT_ADDRESS || 'addr1qxy8m9h80pfz73hmxvhwehyaunnfnl05xhyczmzajf3jn5phqf950gzp6g3g39rz4l0c8yt2lmzc3l58qmeymm7tjcs2j0yyn',
    blockfrostApiKey: extra?.BLOCKFROST_API_KEY || '',
    lockPeriodDays: 365
  }
};

let isConfigured = false;

try {
  console.log('🔧 Configuring AWS with production settings');
  console.log('Platform:', Platform.OS);
  
  // Check if we have the minimum required configuration
  if (hasRequiredConfig()) {
    console.log('✅ Required AWS configuration found');
    Amplify.configure(config);
    isConfigured = true;
    console.log('✅ AWS configuration successful');
  } else {
    console.warn('⚠️ Missing required AWS configuration values');
    console.log('Available config:', {
      region: !!extra?.AWS_REGION,
      userPoolId: !!extra?.AWS_COGNITO_USER_POOLS_ID,
      clientId: !!extra?.AWS_USER_POOL_CLIENT_ID,
      identityPoolId: !!extra?.AWS_IDENTITY_POOL_ID,
      domain: !!extra?.AWS_COGNITO_DOMAIN,
      graphqlEndpoint: !!extra?.AWS_GRAPHQL_ENDPOINT
    });
    
    // In development, continue without throwing error
    if (Platform.OS === 'web') {
      console.log('🔧 Web platform - continuing without full AWS config');
      isConfigured = false;
    } else {
      console.warn('Missing required AWS configuration - continuing without AWS features');
      isConfigured = false;
    }
  }
} catch (error) {
  console.error('❌ Failed to configure AWS:', error);
  
  // Don't throw on web platform to prevent crashes
  if (Platform.OS !== 'web') {
    throw error;
  } else {
    console.warn('⚠️ Continuing without AWS configuration on web platform');
    isConfigured = false;
  }
}

export default config;
export { isConfigured };