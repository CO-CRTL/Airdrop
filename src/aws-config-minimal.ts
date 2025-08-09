import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get environment variables with EXPO_PUBLIC_ support
const getEnvVar = (key: string) => {
  const { extra } = Constants.expoConfig || {};
  
  // Try Expo config first
  if (extra?.[key]) {
    return extra[key];
  }
  
  // Try process.env with EXPO_PUBLIC_ prefix for web
  if (Platform.OS === 'web' && typeof process !== 'undefined' && process.env) {
    return process.env[key] || process.env[`EXPO_PUBLIC_${key}`];
  }
  
  return undefined;
};

// Minimal AWS configuration - only what we actually need
const minimalConfig = {
  Auth: {
    region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
    userPoolId: getEnvVar('COGNITO_USER_POOLS_ID'),
    userPoolWebClientId: getEnvVar('COGNITO_USER_POOLS_CLIENT_ID'),
    mandatorySignIn: false
  },
  API: {
    aws_appsync_graphqlEndpoint: getEnvVar('APPSYNC_GRAPHQL_ENDPOINT'),
    aws_appsync_region: getEnvVar('APP_AWS_REGION') || 'us-east-1',
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS'
  }
};

// Validate required configuration
const validateConfig = () => {
  const required = [
    minimalConfig.Auth.userPoolId,
    minimalConfig.Auth.userPoolWebClientId,
    minimalConfig.API.aws_appsync_graphqlEndpoint
  ];
  
  const missing = required.filter(val => !val);
  
  if (missing.length > 0) {
    console.error('❌ Missing required AWS configuration. Please set these environment variables:');
    if (!minimalConfig.Auth.userPoolId) console.error('- EXPO_PUBLIC_COGNITO_USER_POOLS_ID');
    if (!minimalConfig.Auth.userPoolWebClientId) console.error('- EXPO_PUBLIC_COGNITO_USER_POOLS_CLIENT_ID');
    if (!minimalConfig.API.aws_appsync_graphqlEndpoint) console.error('- EXPO_PUBLIC_APPSYNC_GRAPHQL_ENDPOINT');
    return false;
  }
  
  return true;
};

// Initialize AWS configuration
let isConfigured = false;

try {
  if (validateConfig()) {
    console.log('🔧 Configuring minimal AWS setup...');
    Amplify.configure(minimalConfig);
    isConfigured = true;
    console.log('✅ AWS configured successfully');
    console.log('📊 Configuration:');
    console.log(`- Region: ${minimalConfig.Auth.region}`);
    console.log(`- User Pool: ${minimalConfig.Auth.userPoolId ? '✅ Set' : '❌ Missing'}`);
    console.log(`- GraphQL: ${minimalConfig.API.aws_appsync_graphqlEndpoint ? '✅ Set' : '❌ Missing'}`);
  } else {
    console.warn('⚠️ AWS configuration incomplete - some features will be limited');
    isConfigured = false;
  }
} catch (error) {
  console.error('❌ Failed to configure AWS:', error);
  isConfigured = false;
}

export { isConfigured };
export default minimalConfig; 