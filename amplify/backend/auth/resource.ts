import { defineAuth } from '@aws-amplify/backend';

export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID || 'your_google_client_id',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'your_google_client_secret',
        scopes: ['email', 'profile', 'openid']
      },
      apple: {
        clientId: process.env.IOS_CLIENT_ID || 'your_ios_client_id',
        teamId: process.env.APPLE_TEAM_ID || 'your_apple_team_id',
        keyId: process.env.APPLE_KEY_ID || 'your_apple_key_id',
        privateKey: process.env.APPLE_PRIVATE_KEY || 'your_apple_private_key'
      },
      callbackUrls: [
        'http://localhost:3000/',
        'https://yourdomain.com/',
        'exp://localhost:19000/',
        'exp://192.168.1.100:19000/'
      ],
      logoutUrls: [
        'http://localhost:3000/',
        'https://yourdomain.com/',
        'exp://localhost:19000/',
        'exp://192.168.1.100:19000/'
      ]
    }
  }
});
