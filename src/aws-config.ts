import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

// Configuration from amplify_outputs.json (hardcoded for web compatibility)
const amplifyConfig = {
  Auth: {
    Cognito: {
      userPoolId: 'eu-north-1_WY5mr0W2s',
      userPoolClientId: '6c00c51arq29vb8odpqceumhm',
      identityPoolId: 'eu-north-1:5001f7d4-8cb5-4020-9e0b-07c0feeab3b7',
      region: 'eu-north-1',
    }
  },
  API: {
    GraphQL: {
      endpoint: 'https://brq2qlom2bdddolmf6ai7xkdli.appsync-api.eu-north-1.amazonaws.com/graphql',
      region: 'eu-north-1',
      defaultAuthMode: 'userPool',
    }
  },
  Storage: {
    S3: {
      bucket: 'amplify-co-cardm-sandbox--miningdatastoragebucketa-odl19qmkhdkj',
      region: 'eu-north-1',
    }
  }
};

// Configure Amplify
Amplify.configure(amplifyConfig);

// Generate the data client for Amplify Gen 2
export const client = generateClient<Schema>();

export default amplifyConfig;
