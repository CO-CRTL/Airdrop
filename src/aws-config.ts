import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const { extra } = Constants.expoConfig || {};

// Check if we have required AWS config
const hasRequiredConfig = () => {
  const required = [
    extra?.AWS_REGION,
    extra?.AWS_COGNITO_USER_POOLS_ID,
    extra?.AWS_USER_POOL_CLIENT_ID,
    extra?.AWS_IDENTITY_POOL_ID
  ];
  return required.every(val => val && val !== 'undefined');
};

// Platform-specific OAuth configuration
const getOAuthConfig = () => {
  if (Platform.OS === 'web') {
    return {
      domain: extra?.AWS_COGNITO_DOMAIN,
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: window.location.origin + '/',
      redirectSignOut: window.location.origin + '/',
      responseType: 'code'
    };
  } else {
    // Mobile platforms
    return {
      domain: extra?.AWS_COGNITO_DOMAIN,
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: extra?.AWS_COGNITO_REDIRECT_SIGNIN || 'co.mining.app://',
      redirectSignOut: extra?.AWS_COGNITO_REDIRECT_SIGNOUT || 'co.mining.app://',
      responseType: 'code'
    };
  }
};

// Real AWS configuration
const config = {
  Auth: {
    region: extra?.AWS_REGION,
    userPoolId: extra?.AWS_COGNITO_USER_POOLS_ID,
    userPoolWebClientId: extra?.AWS_USER_POOL_CLIENT_ID,
    identityPoolId: extra?.AWS_IDENTITY_POOL_ID,
    mandatorySignIn: true,
    // Only include OAuth if we have a domain configured
    ...(extra?.AWS_COGNITO_DOMAIN && { oauth: getOAuthConfig() })
  },
  API: {
    aws_appsync_graphqlEndpoint: extra?.AWS_GRAPHQL_ENDPOINT,
    aws_appsync_region: extra?.AWS_REGION,
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
    ...(extra?.AWS_REALTIME_ENDPOINT && { 
      aws_appsync_realtime_endpoint: extra.AWS_REALTIME_ENDPOINT 
    })
  },
  // Add Storage configuration for web compatibility
  Storage: {
    AWSS3: {
      bucket: extra?.AWS_S3_BUCKET || '',
      region: extra?.AWS_REGION || 'us-east-1',
    }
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
      throw new Error('Missing required AWS configuration');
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