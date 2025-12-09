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
import { AuthProvider, useAuth } from './src/context/UnifiedAuthContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { EpochProvider } from './src/context/EpochContext';
import { AccessibilityProvider } from './src/context/AccessibilityContext';

// Wrapper to provide userId to AccessibilityProvider
const AccessibilityProviderWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  return <AccessibilityProvider userId={user?.userId}>{children}</AccessibilityProvider>;
};
import { PhishingProtectionProvider } from './src/components/PhishingProtectionProvider';
import Button from './src/components/Button';

// No cookies - privacy-first approach

// Import app initialization service
import AppInitializationService from './src/services/AppInitializationService';

// Import navigation directly
import AppNavigator from './src/navigation';

// Import review prompt system
import ReviewPromptWrapper from './src/components/ReviewPromptWrapper';
// Import timeout overlay wrapper
import TimeoutOverlayWrapper from './src/components/TimeoutOverlayWrapper';
// Import theme sync component
import ThemeSync from './src/components/ThemeSync';
// Import overlay renderer
import OverlayRenderer from './src/components/OverlayRenderer';
// Import PWA install prompt wrapper
import PWAInstallPromptWrapper from './src/components/PWAInstallPromptWrapper';
// Import network check wrapper
import NetworkCheckWrapper from './src/components/NetworkCheckWrapper';
// Import loading screen with cost breakdown
import LoadingScreen from './src/components/LoadingScreen';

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
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('App: Starting initialization');
        
        // AWS is now configured by Amplify Gen 2
        console.log('🔧 AWS configured by Amplify Gen 2');

        // Initialize app services (including cron job for daily settlement)
        console.log('App: Initializing services...');
        await AppInitializationService.initialize();

        // No cookies - privacy-first approach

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

  // If not ready, show loading with cost breakdown
  if (!isReady) {
    return (
      <ErrorBoundary>
        <SafeAreaProvider>
          <GestureHandlerRootView style={styles.container}>
            <ThemeProvider>
              <LoadingScreen isLoading={true} />
            </ThemeProvider>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      </ErrorBoundary>
    );
  }

  // No cookies - privacy-first approach

  // Main app with error boundary
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.container}>
          <ThemeProvider>
            <EpochProvider>
              <AuthProvider>
                <AccessibilityProviderWrapper>
                  <ThemeSync />
                  <PhishingProtectionProvider>
                    <NetworkCheckWrapper>
                      <NavigationContainer>
                        <StatusBar style="auto" />
                          <AppNavigator />
                      </NavigationContainer>
                      <ReviewPromptWrapper />
                      <TimeoutOverlayWrapper />
                      <OverlayRenderer />
                      <PWAInstallPromptWrapper />
                    </NetworkCheckWrapper>
                  </PhishingProtectionProvider>
                </AccessibilityProviderWrapper>
              </AuthProvider>
            </EpochProvider>
          </ThemeProvider>
        </GestureHandlerRootView>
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