import { defineAuth } from '@aws-amplify/backend';

export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  userAttributes: {
    // Custom attributes for wallet integration
    'custom:walletAddress': {
      dataType: 'String',
      mutable: true,
    },
    'custom:authMethod': {
      dataType: 'String', 
      mutable: true,
    },
  },
});
