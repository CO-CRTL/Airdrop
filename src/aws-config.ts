import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';

const { extra } = Constants.expoConfig || {};

// Check if we're in development mode
const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;

// Mock configuration for development
const mockConfig = {
  Auth: {
    region: 'us-east-1',
    userPoolId: 'us-east-1_MOCK123456',
    userPoolWebClientId: 'mock-client-id-1234567890abcdef',
    identityPoolId: 'us-east-1:mock-identity-pool-id-1234567890',
    mandatorySignIn: false,
    // Add these to prevent Google Play Services issues
    oauth: {
      domain: 'mock-domain.auth.us-east-1.amazoncognito.com',
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: 'myapp://',
      redirectSignOut: 'myapp://',
      responseType: 'code'
    }
  },
  API: {
    aws_appsync_graphqlEndpoint: 'https://mock-api.appsync-api.us-east-1.amazonaws.com/graphql',
    aws_appsync_region: 'us-east-1',
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
  }
};

// Real configuration
const realConfig = {
  Auth: {
    region: extra?.AWS_REGION,
    userPoolId: extra?.AWS_COGNITO_USER_POOLS_ID,
    userPoolWebClientId: extra?.AWS_USER_POOL_CLIENT_ID,
    identityPoolId: extra?.AWS_IDENTITY_POOL_ID,
    mandatorySignIn: true,
    oauth: {
      domain: extra?.AWS_COGNITO_DOMAIN,
      scope: ['email', 'openid', 'profile'],
      redirectSignIn: extra?.AWS_COGNITO_REDIRECT_SIGNIN || 'myapp://',
      redirectSignOut: extra?.AWS_COGNITO_REDIRECT_SIGNOUT || 'myapp://',
      responseType: 'code'
    }
  },
  API: {
    aws_appsync_graphqlEndpoint: extra?.AWS_GRAPHQL_ENDPOINT,
    aws_appsync_region: extra?.AWS_REGION,
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
  }
};

// Use mock config in development, real config in production
const config = isDevelopment ? mockConfig : realConfig;

let isConfigured = false;

try {
  if (isDevelopment) {
    console.log('🔧 Using mock AWS configuration for development');
    // In development, we'll try to configure but won't throw if it fails
    try {
      Amplify.configure(config);
      isConfigured = true;
    } catch (devError) {
      console.warn('⚠️ Development AWS configuration failed, continuing without AWS:', devError);
      isConfigured = false;
    }
  } else {
    console.log('🔧 Using real AWS configuration');
    Amplify.configure(config);
    isConfigured = true;
  }
} catch (error) {
  console.error('❌ Failed to configure AWS:', error);
  // Don't throw - let app continue without AWS in development
  if (!isDevelopment) {
    throw error;
  }
}

// Export the mock environment flag for use in other components
export const isMockEnvironment = isDevelopment;

export default config;
export { isConfigured };