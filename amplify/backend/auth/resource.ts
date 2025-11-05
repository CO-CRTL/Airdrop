import { defineAuth, secret } from '@aws-amplify/backend';

export const auth = defineAuth({
  loginWith: {
    email: false, // Disabled for security - OAuth only
    phone: false, // Disabled for security - OAuth only
    externalProviders: {
      callbackUrls: [
        // Web dev (Expo web)
        'http://localhost:8081/',
        // Native dev/prod via custom scheme
        'co.mining.app://redirect'
      ],
      logoutUrls: [
        // Web dev (Expo web)
        'http://localhost:8081/',
        // Native dev/prod via custom scheme
        'co.mining.app://logout'
      ],
      google: {
        clientId: secret('GOOGLE_CLIENT_ID'),
        clientSecret: secret('GOOGLE_CLIENT_SECRET'),
        scopes: ['email', 'profile', 'openid']
      },
      microsoft: {
        clientId: secret('MICROSOFT_CLIENT_ID'),
        clientSecret: secret('MICROSOFT_CLIENT_SECRET'),
        scopes: ['openid', 'email', 'profile']
      }
    }
  }
});
