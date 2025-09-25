import { getEnvironmentRedirectUri, getLogoutRedirectUri } from '../utils/redirectUri';

/**
 * OAuth Configuration for different environments
 * This ensures your OAuth providers are configured with the correct callback URLs
 */

export const getOAuthConfig = () => {
  const redirectUri = getEnvironmentRedirectUri();
  const logoutUri = getLogoutRedirectUri();

  return {
    // Google OAuth Configuration
    google: {
      clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '',
      redirectUri,
      scopes: ['email', 'profile', 'openid'],
    },
    
    // Apple OAuth Configuration
    apple: {
      clientId: process.env.EXPO_PUBLIC_APPLE_CLIENT_ID || '',
      redirectUri,
      scopes: ['email', 'name'],
    },
    
    // Common configuration
    redirectUri,
    logoutUri,
  };
};

/**
 * Get the callback URLs that need to be registered with OAuth providers
 * Use these URLs when configuring your OAuth apps in Google Console and Apple Developer Console
 */
export const getCallbackUrls = () => {
  return {
    // Development URLs
    development: [
      'http://localhost:3000/',
      'exp://localhost:19000/',
      'exp://192.168.1.100:19000/',
    ],
    
    // Custom development build URLs
    customDev: [
      'co.mining.app://redirect',
      'co.mining.app://',
    ],
    
    // Production URLs (replace with your actual domain)
    production: [
      'https://yourdomain.com/', // Replace with your actual domain
      'co.mining.app://redirect',
      'co.mining.app://',
    ],
    
    // All URLs (for easy copy-paste to OAuth provider consoles)
    all: [
      'http://localhost:3000/',
      'exp://localhost:19000/',
      'exp://192.168.1.100:19000/',
      'co.mining.app://redirect',
      'co.mining.app://',
      'https://yourdomain.com/', // Replace with your actual domain
    ],
  };
};

/**
 * Instructions for setting up OAuth providers
 */
export const getOAuthSetupInstructions = () => {
  const urls = getCallbackUrls();
  
  return {
    google: {
      console: 'https://console.developers.google.com/',
      steps: [
        '1. Go to Google Cloud Console',
        '2. Select your project or create a new one',
        '3. Enable Google+ API',
        '4. Go to Credentials → Create OAuth 2.0 Client ID',
        '5. Set Application type to "Web application"',
        '6. Add these Authorized redirect URIs:',
        ...urls.all.map(url => `   - ${url}`),
        '7. Copy the Client ID and Client Secret to your environment variables',
      ],
    },
    
    apple: {
      console: 'https://developer.apple.com/account/',
      steps: [
        '1. Go to Apple Developer Console',
        '2. Navigate to Certificates, Identifiers & Profiles',
        '3. Go to Identifiers → App IDs',
        '4. Select your app or create a new one',
        '5. Enable "Sign In with Apple" capability',
        '6. Configure the service with these return URLs:',
        ...urls.all.map(url => `   - ${url}`),
        '7. Create a Service ID for web authentication',
        '8. Add these return URLs to your Service ID:',
        ...urls.all.map(url => `   - ${url}`),
        '9. Copy the Service ID and other credentials to your environment variables',
      ],
    },
  };
};
