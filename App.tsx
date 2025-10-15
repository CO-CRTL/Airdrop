// CRITICAL: This import MUST be first for React Native to work properly
import 'react-native-get-random-values';

import React, { useState, useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, Text, View, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

// AWS configuration is now handled by Amplify Gen 2
import './src/aws-config';

// Import unified auth provider
import { AuthProvider } from './src/context/UnifiedAuthContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { EpochProvider } from './src/context/EpochContext';
import Button from './src/components/Button';

// Import modals
import CookieConsentModal from './src/components/CookieConsentModal';
import CookieConsentService from './src/services/CookieConsentService';

// Import app initialization service
import AppInitializationService from './src/services/AppInitializationService';

// Import navigation directly
import AppNavigator from './src/navigation';

// Error Boundary Component
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('App Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaProvider>
          <GestureHandlerRootView style={styles.container}>
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>
                App crashed: {this.state.error?.message || 'Unknown error'}
              </Text>
              <Button
                title="Restart App"
                onPress={() => {
                  this.setState({ hasError: false, error: null });
                }}
              />
            </View>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      );
    }

    return this.props.children;
  }
}

// Check if we're in development mode
const isDev = __DEV__ || process.env.NODE_ENV === 'development';

// Configure notifications safely
let notificationsConfigured = false;
try {
  if (!isDev && Platform.OS !== 'web') {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
    notificationsConfigured = true;
  }
} catch (error) {
  console.warn('Failed to configure notifications:', error);
  notificationsConfigured = false;
}

async function registerForPushNotificationsAsync() {
  // Skip notification registration in development or if configuration failed
  if (isDev || !notificationsConfigured) {
    console.log('Skipping push notification registration in development');
    return null;
  }

  try {
    let token;
    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus === 'granted') {
        token = (await Notifications.getExpoPushTokenAsync()).data;
      }
    }
    return token;
  } catch (error) {
    console.warn('Failed to register for push notifications:', error);
    return null;
  }
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCookieConsent, setShowCookieConsent] = useState(false);
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('App: Starting initialization');
        
        // AWS is now configured by Amplify Gen 2
        console.log('🔧 AWS configured by Amplify Gen 2');

        // Initialize app services (including cron job for daily settlement)
        console.log('App: Initializing services...');
        await AppInitializationService.initialize();

        // Check cookie consent
        const cookieService = CookieConsentService.getInstance();
        const hasAcceptedCookies = await cookieService.hasAcceptedCookies();
        if (!hasAcceptedCookies) {
          setShowCookieConsent(true);
        }

        // Set ready state after AWS configuration and service initialization
        console.log('App: Setting ready state');
        setIsReady(true);

        // Register for push notifications in the background (non-blocking)
        if (notificationsConfigured) {
          registerForPushNotificationsAsync()
            .then((token) => {
              if (token) {
                console.log('Push Notification Token:', token);
              }
            })
            .catch((err) => {
              console.log('Notification registration failed (non-critical):', err);
            });
        }

      } catch (err) {
        console.error('Failed to initialize app:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize app');
      }
    };

    initializeApp();
  }, []);

  // If there's an error, show it
  if (error) {
    return (
      <ErrorBoundary>
        <SafeAreaProvider>
          <GestureHandlerRootView style={styles.container}>
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <Button
                title="Retry"
                onPress={() => {
                  setError(null);
                  setIsReady(false);
                }}
              />
            </View>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      </ErrorBoundary>
    );
  }

  // If not ready, show loading
  if (!isReady) {
    return (
      <ErrorBoundary>
        <SafeAreaProvider>
          <GestureHandlerRootView style={styles.container}>
            <View style={styles.loadingContainer}>
              <Text>Loading...</Text>
            </View>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      </ErrorBoundary>
    );
  }

  const handleCookieAccept = async () => {
    try {
      const cookieService = CookieConsentService.getInstance();
      await cookieService.acceptCookies();
      setShowCookieConsent(false);
    } catch (error) {
      console.error('Failed to accept cookies:', error);
    }
  };

  // Main app with error boundary
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.container}>
          <ThemeProvider>
            <EpochProvider>
              <AuthProvider>
                <NavigationContainer>
                  <StatusBar style="auto" />
                    <AppNavigator />
                </NavigationContainer>
              </AuthProvider>
            </EpochProvider>
          </ThemeProvider>
        </GestureHandlerRootView>
        
        {/* Cookie Consent Modal */}
        <CookieConsentModal
          visible={showCookieConsent}
          onAccept={handleCookieAccept}
        />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
});