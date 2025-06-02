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

const awsConfig = {
  Auth: {
    region: extra?.AWS_REGION,
    userPoolId: extra?.AWS_COGNITO_USER_POOLS_ID,
    userPoolWebClientId: extra?.AWS_USER_POOL_CLIENT_ID,
    identityPoolId: extra?.AWS_IDENTITY_POOL_ID,
    aws_appsync_authenticationType: extra?.AWS_COGNITO_USER_POOLS_ID,
    mandatorySignIn: true,
  }
}

console.log('🏗️ AWS Config Object:', awsConfig);

let amplifyConfigured = false;

try {
  if (!extra?.AWS_REGION || !extra?.AWS_COGNITO_USER_POOLS_ID || !extra?.AWS_USER_POOL_CLIENT_ID) {
    const missing = [];
    if (!extra?.AWS_REGION) missing.push('AWS_REGION');
    if (!extra?.AWS_COGNITO_USER_POOLS_ID) missing.push('AWS_COGNITO_USER_POOLS_ID');
    if (!extra?.AWS_USER_POOL_CLIENT_ID) missing.push('AWS_USER_POOL_CLIENT_ID');
    
    console.warn('⚠️ Missing AWS configuration:', missing);
    console.warn('⚠️ App will continue without AWS services');
    throw new Error(`Missing required AWS configuration: ${missing.join(', ')}`);
  }
  
  Amplify.configure(awsConfig);
  amplifyConfigured = true;
  console.log('✅ AWS Amplify configured successfully');
} catch (error) {
  console.error('❌ Failed to configure AWS Amplify:', error);
  console.error('📋 Attempted config:', awsConfig);
  // Don't throw - let app continue without AWS
}

export default awsConfig;
export { amplifyConfigured };