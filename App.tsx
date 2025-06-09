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

// Import AWS configuration
import awsConfig from './src/aws-config';

// Import AWS auth provider
import { AuthProvider } from './src/context/AWSAuthContext';
import Button from './src/components/Button';

// Import storage utilities
import { testStorageAccess, getStorageInfo } from './src/utils/storageUtils';

// Conditionally import AppNavigator
let AppNavigator: any;
try {
  AppNavigator = require('./src/navigation').default;
} catch (error) {
  console.error('Failed to load AppNavigator:', error);
}

// Check if we're in development mode
const isDev = process.env.NODE_ENV === 'development' || __DEV__;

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

// Simple development home screen
function DevModeScreen({ onContinue }: { onContinue: () => void }) {
  const [storageInfo, setStorageInfo] = useState<{ platform: string; available: boolean; type: string } | null>(null);
  const [storageTest, setStorageTest] = useState<boolean | null>(null);

  useEffect(() => {
    const checkStorage = async () => {
      const info = getStorageInfo();
      const testResult = await testStorageAccess();
      setStorageInfo(info);
      setStorageTest(testResult);
      
      console.log('Storage Info:', info);
      console.log('Storage Test:', testResult);
    };
    
    checkStorage();
  }, []);

  return (
    <View style={styles.devContainer}>
      <Text style={styles.title}>Cardano Online</Text>
      <Text style={styles.subtitle}>Development Mode</Text>
      
      <View style={styles.infoBox}>
        <Text style={styles.infoText}>
          Running in development mode with AWS services.
        </Text>
        <Text style={styles.infoText}>
          Status information:
        </Text>
        <Text style={styles.listItem}>• Storage Provider: AWS S3</Text>
        <Text style={styles.listItem}>• Authentication: AWS Cognito</Text>
        <Text style={styles.listItem}>• API: AWS AppSync</Text>
        
        {storageInfo && (
          <>
            <Text style={styles.infoText}>Storage Status:</Text>
            <Text style={styles.listItem}>• Platform: {storageInfo.platform}</Text>
            <Text style={styles.listItem}>• Type: {storageInfo.type}</Text>
            <Text style={[styles.listItem, { color: storageInfo.available ? '#28a745' : '#dc3545' }]}>
              • Available: {storageInfo.available ? 'Yes' : 'No'}
            </Text>
            <Text style={[styles.listItem, { color: storageTest ? '#28a745' : '#dc3545' }]}>
              • Test Result: {storageTest ? 'Pass' : 'Fail'}
            </Text>
          </>
        )}
      </View>
      
      <Button
        title="Continue in Dev Mode"
        onPress={onContinue}
      />
    </View>
  );
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('App: Starting initialization');
        
        // Test storage first
        const storageInfo = getStorageInfo();
        const storageWorks = await testStorageAccess();
        console.log('Storage diagnostic:', { storageInfo, storageWorks });
        
        // AWS is already configured in aws-config.ts when imported
        console.log('AWS configuration loaded from aws-config.ts');

        // Register for push notifications
        const token = await registerForPushNotificationsAsync();
        if (token) {
          console.log('Push Notification Token:', token);
        }

        // Set ready state
        console.log('App: Setting ready state');
        setIsReady(true);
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

  // If not ready or AppNavigator failed to load, show dev screen
  if (!isReady || !AppNavigator) {
    console.log('App: Not ready or AppNavigator failed to load', { isReady, hasAppNavigator: !!AppNavigator });
    return (
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.container}>
          <AuthProvider>
            <StatusBar style="auto" />
            <DevModeScreen onContinue={() => setIsReady(true)} />
          </AuthProvider>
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
  devContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#212529',
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 30,
    color: '#6c757d',
  },
  infoBox: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    marginBottom: 30,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoText: {
    fontSize: 16,
    marginBottom: 10,
    color: '#495057',
  },
  listItem: {
    fontSize: 16,
    marginBottom: 5,
    marginLeft: 10,
    color: '#495057',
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
    color: '#dc3545',
    marginBottom: 20,
    textAlign: 'center',
  },
});