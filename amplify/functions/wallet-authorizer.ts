import { defineFunction } from '@aws-amplify/backend';
import { crypto } from 'crypto';

export const walletAuthorizer = defineFunction({
  name: 'wallet-authorizer',
  entry: './wallet-authorizer.ts',
  runtime: 'nodejs18.x',
  handler: 'index.handler',
  environment: {
    // Add any environment variables you need
  },
  permissions: [
    // Add permissions for DynamoDB, AppSync, etc.
  ]
});

// The actual authorizer logic
export const handler = async (event: any) => {
  try {
    const { authorizationToken, requestContext } = event;
    
    if (!authorizationToken) {
      throw new Error('No authorization token provided');
    }

    // Extract wallet address from token (you'll need to implement your own logic)
    const walletAddress = extractWalletAddress(authorizationToken);
    
    if (!walletAddress) {
      throw new Error('Invalid wallet address');
    }

    // Generate policy for the user
    const policy = generatePolicy(walletAddress, 'Allow', event.methodArn);
    
    return policy;
  } catch (error) {
    console.error('Authorization error:', error);
    throw new Error('Unauthorized');
  }
};

function extractWalletAddress(token: string): string | null {
  // Implement your wallet address extraction logic
  // This is just a placeholder - you'll need to implement based on your token format
  try {
    // Example: if token is base64 encoded wallet address
    const decoded = Buffer.from(token, 'base64').toString();
    if (decoded.startsWith('addr1') || decoded.startsWith('addr_test1')) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

function generatePolicy(principalId: string, effect: string, resource: string) {
  return {
    principalId,
    policyDocument: {
      Version: '2012-10-17',
      Statement: [
        {
          Action: 'execute-api:Invoke',
          Effect: effect,
          Resource: resource
        }
      ]
    }
  };
}
