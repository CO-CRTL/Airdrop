import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const { extra } = Constants.expoConfig || {};

// For web platform, also try to get env vars directly from process.env as fallback
const getEnvVar = (key: string) => {
  // First try from Expo config
  const expoValue = extra?.[key];
  if (expoValue && expoValue !== 'undefined') {
    return expoValue;
  }
  
  // Fallback for web platform - try process.env directly
  if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env) {
    const processValue = process.env[key];
    if (processValue && processValue !== 'undefined') {
      return processValue;
    }
  }
  
  return undefined;
};

// Check if we have required AWS config
const hasRequiredConfig = () => {
  const required = [
    getEnvVar('APP_AWS_REGION'),
    getEnvVar('COGNITO_USER_POOL_ID'),
    getEnvVar('COGNITO_CLIENT_ID'),
    getEnvVar('COGNITO_IDENTITY_POOL_ID')
  ];
  return required.every(val => val && val !== 'undefined');
};

// Platform-specific OAuth configuration
const getOAuthConfig = () => {
  if (Platform.OS === 'web') {
    // For web/Amplify deployment, use the current domain
    const domain = typeof window !== 'undefined' ? window.location.origin : 'https://localhost:3000';
    return {
      domain: getEnvVar('COGNITO_DOMAIN'),
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: `${domain}/`,
      redirectSignOut: `${domain}/`,
      responseType: 'code'
    };
  } else {
    // Mobile platforms
    return {
      domain: getEnvVar('COGNITO_DOMAIN'),
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: getEnvVar('COGNITO_REDIRECT_SIGNIN') || 'co.mining.app://',
      redirectSignOut: getEnvVar('COGNITO_REDIRECT_SIGNOUT') || 'co.mining.app://',
      responseType: 'code'
    };
  }
};

// Real AWS configuration
const config = {
  Auth: {
    region: getEnvVar('APP_AWS_REGION'),
    userPoolId: getEnvVar('COGNITO_USER_POOL_ID'),
    userPoolWebClientId: getEnvVar('COGNITO_CLIENT_ID'),
    identityPoolId: getEnvVar('COGNITO_IDENTITY_POOL_ID'),
    mandatorySignIn: true,
    // Only include OAuth if we have a domain configured
    ...(getEnvVar('COGNITO_DOMAIN') && { oauth: getOAuthConfig() })
  },
  API: {
    aws_appsync_graphqlEndpoint: getEnvVar('APPSYNC_GRAPHQL_ENDPOINT'),
    aws_appsync_region: getEnvVar('APP_AWS_REGION'),
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
    ...(getEnvVar('APPSYNC_REALTIME_ENDPOINT') && { 
      aws_appsync_realtime_endpoint: getEnvVar('APPSYNC_REALTIME_ENDPOINT')
    })
  },
  // Add Storage configuration for web compatibility
  Storage: {
    AWSS3: {
      bucket: getEnvVar('S3_BUCKET_NAME') || '',
      region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
    }
  },
  // Lambda configuration for daily settlement
  Lambda: {
    region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
    dailySettlementFunction: getEnvVar('LAMBDA_DAILY_SETTLEMENT') || 'daily-settlement-function'
  },
  // DynamoDB configuration
  DynamoDB: {
    region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
    usersTable: getEnvVar('DYNAMODB_USERS_TABLE') || 'Users',
    settlementsTable: getEnvVar('DYNAMODB_SETTLEMENTS_TABLE') || 'Settlements',
    airdropsTable: getEnvVar('DYNAMODB_AIRDROPS_TABLE') || 'Airdrops',
    claimsTable: getEnvVar('DYNAMODB_CLAIMS_TABLE') || 'AirdropClaims'
  },
  // Cardano blockchain configuration
  Cardano: {
    network: getEnvVar('CARDANO_NETWORK') || 'testnet',
    contractAddress: getEnvVar('CARDANO_CONTRACT_ADDRESS') || 'addr1qxy8m9h80pfz73hmxvhwehyaunnfnl05xhyczmzajf3jn5phqf950gzp6g3g39rz4l0c8yt2lmzc3l58qmeymm7tjcs2j0yyn',
    blockfrostApiKey: getEnvVar('BLOCKFROST_API_KEY') || '',
    lockPeriodDays: 365
  }
};

let isConfigured = false;

try {
  console.log('🔧 Configuring AWS with production settings');
  console.log('Platform:', Platform.OS);
  console.log('Environment variables from Expo config:', {
    region: !!extra?.APP_AWS_REGION,
    userPoolId: !!extra?.COGNITO_USER_POOL_ID,
    clientId: !!extra?.COGNITO_CLIENT_ID,
    identityPoolId: !!extra?.COGNITO_IDENTITY_POOL_ID,
    graphqlEndpoint: !!extra?.APPSYNC_GRAPHQL_ENDPOINT
  });
  
  // Add debugging for web platform
  if (Platform.OS === 'web') {
    console.log('Web platform - checking process.env fallback:', {
      region: !!getEnvVar('APP_AWS_REGION'),
      userPoolId: !!getEnvVar('COGNITO_USER_POOL_ID'),
      clientId: !!getEnvVar('COGNITO_CLIENT_ID'),
      identityPoolId: !!getEnvVar('COGNITO_IDENTITY_POOL_ID'),
      graphqlEndpoint: !!getEnvVar('APPSYNC_GRAPHQL_ENDPOINT')
    });
    
    // Show actual values for debugging (only first few characters for security)
    console.log('Actual values (masked):', {
      region: getEnvVar('APP_AWS_REGION')?.substring(0, 5) + '...',
      userPoolId: getEnvVar('COGNITO_USER_POOL_ID')?.substring(0, 10) + '...',
      clientId: getEnvVar('COGNITO_CLIENT_ID')?.substring(0, 10) + '...',
      identityPoolId: getEnvVar('COGNITO_IDENTITY_POOL_ID')?.substring(0, 10) + '...'
    });
  }
  
  // Check if we have the minimum required configuration
  if (hasRequiredConfig()) {
    console.log('✅ Required AWS configuration found');
    Amplify.configure(config);
    isConfigured = true;
    console.log('✅ AWS configuration successful');
  } else {
    console.error('❌ Missing required AWS configuration values');
    console.error('Required environment variables missing. Please check:');
    console.error('- APP_AWS_REGION:', getEnvVar('APP_AWS_REGION'));
    console.error('- COGNITO_USER_POOL_ID:', getEnvVar('COGNITO_USER_POOL_ID'));
    console.error('- COGNITO_CLIENT_ID:', getEnvVar('COGNITO_CLIENT_ID'));
    console.error('- COGNITO_IDENTITY_POOL_ID:', getEnvVar('COGNITO_IDENTITY_POOL_ID'));
    
    // Continue without AWS features but log the issue clearly
    if (Platform.OS === 'web') {
      console.warn('🔧 Web platform - Authentication will not work without proper AWS configuration');
    } else {
      console.warn('Missing required AWS configuration - continuing without AWS features');
    }
    isConfigured = false;
  }
} catch (error) {
  console.error('❌ Failed to configure AWS:', error);
  
  // Don't throw on web platform to prevent crashes, but ensure it's logged
  if (Platform.OS !== 'web') {
    throw error;
  } else {
    console.error('⚠️ Continuing without AWS configuration on web platform - AUTH WILL NOT WORK');
    isConfigured = false;
  }
}

export default config;
export { isConfigured };