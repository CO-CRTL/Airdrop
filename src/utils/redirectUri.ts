import { makeRedirectUri } from 'expo-auth-session';
import { Platform } from 'react-native';

/**
 * Generate the correct redirect URI for OAuth based on the current build type
 * This handles:
 * - Expo Go development
 * - Custom development builds
 * - Production standalone builds
 */
export const getRedirectUri = (): string => {
  // For development and production builds, use makeRedirectUri()
  // This automatically handles the correct scheme based on your app configuration
  const redirectUri = makeRedirectUri({
    scheme: 'co.mining.app',
    path: 'redirect', // Optional: adds /redirect to the URI
  });

  console.log('Generated redirect URI:', redirectUri);
  return redirectUri;
};

/**
 * Get the logout redirect URI
 */
export const getLogoutRedirectUri = (): string => {
  const logoutUri = makeRedirectUri({
    scheme: 'co.mining.app',
    path: 'logout', // Optional: adds /logout to the URI
  });

  console.log('Generated logout redirect URI:', logoutUri);
  return logoutUri;
};

/**
 * Check if we're running in a development environment
 */
export const isDevelopment = (): boolean => {
  return __DEV__ || process.env.NODE_ENV === 'development';
};

/**
 * Get the appropriate redirect URI for the current environment
 */
export const getEnvironmentRedirectUri = (): string => {
  if (isDevelopment()) {
    // In development, prefer the custom scheme for better OAuth handling
    return 'co.mining.app://redirect';
  }
  
  // In production, use makeRedirectUri() which will generate the correct URI
  return getRedirectUri();
};
