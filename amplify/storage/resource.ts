import { defineStorage } from '@aws-amplify/backend';

export const storage = defineStorage({
  name: 'mining-data-storage',
  access: (allow) => ({
    'mining-data/{identity_id}/*': [
      allow.authenticated.to(['read', 'write', 'delete']),
      allow.guest.to(['read']), // For settlement processing
    ],
    'settlement-data/*': [
      allow.authenticated.to(['read', 'write']),
      allow.guest.to(['read']), // For settlement processing
    ],
  }),
});
