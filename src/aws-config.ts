import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';

const { extra } = Constants.expoConfig || {};

console.log('🔍 AWS Config Debug - Full Extra Object:', extra);
console.log('🔍 AWS Config Debug - Individual Values:', {
  AWS_REGION: extra?.AWS_REGION,
  AWS_COGNITO_USER_POOLS_ID: extra?.AWS_COGNITO_USER_POOLS_ID,
  AWS_USER_POOL_CLIENT_ID: extra?.AWS_USER_POOL_CLIENT_ID,
  AWS_IDENTITY_POOL_ID: extra?.AWS_IDENTITY_POOL_ID,
  AWS_GRAPHQL_ENDPOINT: extra?.AWS_GRAPHQL_ENDPOINT,
});

// Check if we're using mock values
const isMockEnvironment = extra?.AWS_COGNITO_USER_POOLS_ID?.includes('MOCK') || 
                         extra?.AWS_REGION === 'us-east-1' && extra?.AWS_USER_POOL_CLIENT_ID?.includes('mock');

const awsConfig = {
  Auth: {
    region: extra?.AWS_REGION || 'us-east-1',
    userPoolId: extra?.AWS_COGNITO_USER_POOLS_ID || 'us-east-1_MOCK123456',
    userPoolWebClientId: extra?.AWS_USER_POOL_CLIENT_ID || 'mock-client-id-1234567890abcdef',
    identityPoolId: extra?.AWS_IDENTITY_POOL_ID || 'us-east-1:mock-identity-pool-id-1234567890',
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
    mandatorySignIn: !isMockEnvironment, // Don't require sign in for mock environment
  },
  API: {
    aws_appsync_graphqlEndpoint: extra?.AWS_GRAPHQL_ENDPOINT || 'https://mock-api.appsync-api.us-east-1.amazonaws.com/graphql',
    aws_appsync_region: extra?.AWS_REGION || 'us-east-1',
    aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
  }
}

console.log('🏗️ AWS Config Object:', awsConfig);
console.log('🔧 Mock Environment Detected:', isMockEnvironment);

let amplifyConfigured = false;

try {
  if (isMockEnvironment) {
    console.warn('⚠️ Running in MOCK mode - AWS services will not work');
    console.warn('⚠️ This is intended for local development only');
    // For mock environment, we'll configure Amplify but services won't actually work
    amplifyConfigured = false; // Keep as false to indicate mock mode
  } else if (!extra?.AWS_REGION || !extra?.AWS_COGNITO_USER_POOLS_ID || !extra?.AWS_USER_POOL_CLIENT_ID) {
    const missing = [];
    if (!extra?.AWS_REGION) missing.push('AWS_REGION');
    if (!extra?.AWS_COGNITO_USER_POOLS_ID) missing.push('AWS_COGNITO_USER_POOLS_ID');
    if (!extra?.AWS_USER_POOL_CLIENT_ID) missing.push('AWS_USER_POOL_CLIENT_ID');
    
    console.warn('⚠️ Missing AWS configuration:', missing);
    console.warn('⚠️ App will continue without AWS services');
    throw new Error(`Missing required AWS configuration: ${missing.join(', ')}`);
  } else {
    // Configure Amplify with real AWS credentials
    Amplify.configure(awsConfig);
    amplifyConfigured = true;
    console.log('✅ AWS Amplify configured successfully');
  }
} catch (error) {
  console.error('❌ Failed to configure AWS Amplify:', error);
  console.error('📋 Attempted config:', awsConfig);
  // Don't throw - let app continue without AWS
}

export default awsConfig;
export { amplifyConfigured, isMockEnvironment };