import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';

const { extra } = Constants.expoConfig || {};

const awsConfig = {
  Auth: {
    region: extra.AWS_REGION,
    userPoolId: extra.USER_POOL_ID,
    userPoolWebClientId: extra.USER_POOL_CLIENT_ID,
    identityPoolId: extra.IDENTITY_POOL_ID,
    aws_appsync_authenticationType: extra.AWS_COGNITO_USER_POOLS_ID,
    mandatorySignIn: true,
  }
}

try {
  Amplify.configure(awsConfig);
  console.log('✅ AWS Amplify configured successfully');
} catch (error) {
  console.error('❌ Failed to configure AWS Amplify:', error);
  throw error;
}

export default awsConfig;