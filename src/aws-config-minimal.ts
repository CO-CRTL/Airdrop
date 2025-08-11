// Required shims for Amplify on React Native
import '@aws-amplify/react-native';
import 'react-native-url-polyfill/auto';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/api';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables with EXPO_PUBLIC_ support
const getEnvVar = (key: string) => {
  const { extra } = Constants.expoConfig || {};
  
  // Debug: Log what's available
  console.log(`🔍 Looking for env var: ${key}`);
  console.log(`📱 Platform: ${Platform.OS}`);
  console.log(`📋 Expo extra keys:`, extra ? Object.keys(extra) : 'No extra config');
  
  // Try Expo config first
  if (extra?.[key]) {
    console.log(`✅ Found ${key} in Expo config:`, extra[key]?.substring(0, 10) + '...');
    return extra[key];
  }
  
  // Try process.env with EXPO_PUBLIC_ prefix for web
  if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env) {
    const value = process.env[key] || process.env[`EXPO_PUBLIC_${key}`];
    if (value) {
      console.log(`✅ Found ${key} in process.env:`, value.substring(0, 10) + '...');
      return value;
    }
  }
  
  console.log(`❌ ${key} not found anywhere`);
  return undefined;
};

// Minimal AWS configuration for Amplify v6 - only what we actually need
const minimalConfig = {
  Auth: {
    Cognito: {
      region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
      userPoolId: getEnvVar('COGNITO_USER_POOLS_ID') || 'us-east-1_PLACEHOLDER',
      userPoolClientId: getEnvVar('COGNITO_USER_POOLS_CLIENT_ID') || 'placeholder-client-id',
      signUpVerificationMethod: 'code' as const,
      loginWith: {
        email: true,
        username: false,
      }
    }
  },
  API: {
    GraphQL: {
      endpoint: getEnvVar('APPSYNC_GRAPHQL_ENDPOINT') || 'https://placeholder.appsync-api.us-east-1.amazonaws.com/graphql',
      region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
      defaultAuthMode: 'userPool' as const
    }
  }
};

// Validate required configuration for Amplify v6
const validateConfig = () => {
  const userPoolId = minimalConfig.Auth.Cognito.userPoolId;
  const userPoolClientId = minimalConfig.Auth.Cognito.userPoolClientId;
  const graphqlEndpoint = minimalConfig.API.GraphQL.endpoint;
  
  // Check if we have real values (not placeholders)
  const hasRealConfig = 
    userPoolId && !userPoolId.includes('PLACEHOLDER') &&
    userPoolClientId && !userPoolClientId.includes('placeholder') &&
    graphqlEndpoint && !graphqlEndpoint.includes('placeholder');
  
  if (!hasRealConfig) {
    console.warn('⚠️ Using placeholder AWS configuration. Set these environment variables for full functionality:');
    if (userPoolId?.includes('PLACEHOLDER')) console.warn('- EXPO_PUBLIC_COGNITO_USER_POOLS_ID');
    if (userPoolClientId?.includes('placeholder')) console.warn('- EXPO_PUBLIC_COGNITO_USER_POOLS_CLIENT_ID');
    if (graphqlEndpoint?.includes('placeholder')) console.warn('- EXPO_PUBLIC_APPSYNC_GRAPHQL_ENDPOINT');
    return false;
  }
  
  return true;
};

// Export configuration without auto-initialization
// This prevents conflicts when imported multiple times
const configureAWS = () => {
  try {
    if (validateConfig()) {
      console.log('🔧 Configuring minimal AWS setup...');
      Amplify.configure(minimalConfig);
      console.log('✅ AWS configured successfully');
      console.log('📊 Configuration:');
      console.log(`- Region: ${minimalConfig.Auth.Cognito.region}`);
      console.log(`- User Pool: ${minimalConfig.Auth.Cognito.userPoolId ? '✅ Set' : '❌ Missing'}`);
      console.log(`- GraphQL: ${minimalConfig.API.GraphQL.endpoint ? '✅ Set' : '❌ Missing'}`);
      return true;
    } else {
      console.warn('⚠️ AWS configuration incomplete - some features will be limited');
      return false;
    }
  } catch (error) {
    console.error('❌ Failed to configure AWS:', error);
    return false;
  }
};

// Check if configuration is valid without configuring
const isConfigured = validateConfig();

export { isConfigured, configureAWS };
export default minimalConfig; 