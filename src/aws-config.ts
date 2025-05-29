import { Amplify } from 'aws-amplify';
import Constants from 'expo-constants';

const { extra } = Constants.expoConfig || {};

const awsConfig = {
  Auth: {
    region: extra.awsRegion,
    userPoolId: extra.userPoolId,
    userPoolWebClientId: extra.userPoolClientId,
    identityPoolId: extra.identityPoolId,
    mandatorySignIn: true,
  },
  API: {
    graphql_endpoint: extra.graphqlEndpoint,
    graphql_endpoint_iam_region: extra.awsRegion,
  },
  aws_appsync_region: extra.awsRegion,
  aws_appsync_graphqlEndpoint: extra.graphqlEndpoint,
  aws_appsync_authenticationType: 'AMAZON_COGNITO_USER_POOLS',
};

try {
  Amplify.configure(awsConfig);
  console.log('✅ AWS Amplify configured successfully');
} catch (error) {
  console.error('❌ Failed to configure AWS Amplify:', error);
  throw error;
}

export default awsConfig;