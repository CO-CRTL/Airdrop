import React, { useState, useEffect } from 'react';
import 'react-native-get-random-values';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Amplify } from 'aws-amplify';

// Import AWS auth provider
import { AuthProvider } from './src/context/AWSAuthContext';
import Button from './src/components/Button';

// Conditionally import AppNavigator
let AppNavigator: any;
try {
  AppNavigator = require('./src/navigation').default;
} catch (error) {
  console.error('Failed to load AppNavigator:', error);
}

// Check if we're in development mode
const isDev = process.env.NODE_ENV === 'development' || __DEV__;

// Check if we're in a build environment
const isBuildTime = process.env.EAS_BUILD_RUNNER || 
                   process.env.EXPO_BUILD_RUNNER || 
                   process.env.EAS_BUILD || 
                   process.env.CI;

// Configure notifications only if not in Expo Go
if (!__DEV__ || !isDev) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

async function registerForPushNotificationsAsync() {
  // Skip notification registration in Expo Go
  if (__DEV__ && isDev) {
    console.log('Skipping push notification registration in Expo Go');
    return null;
  }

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
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('App: Starting initialization');
        
        // Only import and configure AWS at runtime, not during build
        if (!isBuildTime) {
          console.log('App: Loading AWS configuration...');
          // Dynamic import to avoid loading during build
          const { default: awsConfig } = await import('./src/aws-config');
          console.log('AWS configuration loaded from aws-config.ts');
        } else {
          console.log('App: Skipping AWS configuration during build');
        }

        // Set ready state first, before notification registration
        console.log('App: Setting ready state');
        setIsReady(true);

        // Register for push notifications in the background (non-blocking)
        registerForPushNotificationsAsync()
          .then((token) => {
            if (token) {
              console.log('Push Notification Token:', token);
            }
          })
          .catch((err) => {
            console.log('Notification registration failed (non-critical):', err);
          });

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
    );
  }

  // If not ready, show loading or wait
  if (!isReady) {
    return (
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.container}>
          <View style={styles.loadingContainer}>
            <Text>Loading...</Text>
          </View>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    );
  }

  // If AppNavigator failed to load, show error
  if (!AppNavigator) {
    return (
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.container}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Failed to load navigation</Text>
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
    );
  }

  // Use the regular app with AWS configuration
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.container}>
        <AuthProvider>
          <NavigationContainer>
            <StatusBar style="auto" />
            <AppNavigator />
          </NavigationContainer>
        </AuthProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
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
    padding: 20,
    backgroundColor: '#fff',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
});