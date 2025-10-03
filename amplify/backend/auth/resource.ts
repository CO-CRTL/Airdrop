import { defineAuth, secret } from '@aws-amplify/backend';

export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      google: {
        clientId: secret('GOOGLE_CLIENT_ID'),
        clientSecret: secret('GOOGLE_CLIENT_SECRET'),
        scopes: ['email', 'profile', 'openid'],
        callbackUrls: [
          // Development URLs
          'http://localhost:3000/',
          'exp://localhost:19000/',
          'exp://192.168.1.100:19000/',
          // Custom development build URLs (using your app scheme)
          'co.mining.app://redirect',
          // Production URLs (replace with your actual domain)
          'https://yourdomain.com/',
          // Standalone build URLs
          'co.mining.app://'
        ],
        logoutUrls: [
          // Development URLs
          'http://localhost:3000/',
          'exp://localhost:19000/',
          'exp://192.168.1.100:19000/',
          // Custom development build URLs
          'co.mining.app://redirect',
          // Production URLs
          'https://yourdomain.com/',
          // Standalone build URLs
          'co.mining.app://'
        ]
      },
      discord: {
        clientId: secret('DISCORD_CLIENT_ID'),
        clientSecret: secret('DISCORD_CLIENT_SECRET'),
        scopes: ['identify', 'email'],
        callbackUrls: [
          // Development URLs
          'http://localhost:3000/auth/discord/callback',
          'exp://localhost:19000/auth/discord/callback',
          'exp://192.168.1.100:19000/auth/discord/callback',
          // Custom development build URLs
          'co.mining.app://auth/discord/callback',
          // Production URLs
          'https://yourdomain.com/auth/discord/callback',
          // Standalone build URLs
          'co.mining.app://auth/discord/callback'
        ],
        logoutUrls: [
          // Development URLs
          'http://localhost:3000/',
          'exp://localhost:19000/',
          'exp://192.168.1.100:19000/',
          // Custom development build URLs
          'co.mining.app://redirect',
          // Production URLs
          'https://yourdomain.com/',
          // Standalone build URLs
          'co.mining.app://'
        ]
      }
    }
  }
});
