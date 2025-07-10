import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AWSAuthContext';
import type { RootStackParamList, MainTabParamList, AuthStackParamList } from './types';

// Safe imports for screens
const safeImport = (importFn: () => any, fallbackName: string) => {
  try {
    return importFn();
  } catch (error) {
    console.error(`Failed to import ${fallbackName}:`, error);
    return () => (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to load {fallbackName}</Text>
      </View>
    );
  }
};

// Import screens with error handling
const HomeScreen = safeImport(() => require('../screens/HomeScreen').default, 'HomeScreen');
const ChatScreen = safeImport(() => require('../screens/ChatScreen').default, 'ChatScreen');
const WalletScreen = safeImport(() => require('../screens/WalletScreen').default, 'WalletScreen');
const ProfileScreen = safeImport(() => require('../screens/ProfileScreen').default, 'ProfileScreen');
const MiningScreen = safeImport(() => require('../screens/MiningScreen').default, 'MiningScreen');
const MiningRateScreen = safeImport(() => require('../screens/MiningRateScreen').default, 'MiningRateScreen');
const SignInScreen = safeImport(() => require('../screens/SignInScreen').default, 'SignInScreen');
const SignUpScreen = safeImport(() => require('../screens/SignUpScreen').default, 'SignUpScreen');

// Create navigators
const Stack = createStackNavigator<RootStackParamList>();
const AuthStack = createStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Error component
const ErrorScreen = ({ error }: { error: string }) => (
  <View style={styles.errorContainer}>
    <Text style={styles.errorText}>{error}</Text>
  </View>
);

// Auth navigator
const AuthNavigator = () => {
  try {
    return (
      <AuthStack.Navigator
        screenOptions={{
          headerShown: false,
        }}
        initialRouteName="SignIn"
      >
        <AuthStack.Screen name="SignIn" component={SignInScreen} />
        <AuthStack.Screen name="SignUp" component={SignUpScreen} />
      </AuthStack.Navigator>
    );
  } catch (error) {
    console.error('Auth Navigator error:', error);
    return <ErrorScreen error="Failed to load authentication" />;
  }
};

// Main tab navigator
const MainNavigator = () => {
  try {
    return (
      <Tab.Navigator
        screenOptions={({ route }: { route: { name: keyof MainTabParamList } }) => ({
          headerShown: false,
          tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home';

            try {
              if (route.name === 'Home') {
                iconName = focused ? 'home' : 'home-outline';
              } else if (route.name === 'Chat') {
                iconName = focused ? 'chatbubble' : 'chatbubble-outline';
              } else if (route.name === 'Mining Rate') {
                iconName = focused ? 'flash' : 'flash-outline';
              } else if (route.name === 'Dispenser') {
                iconName = focused ? 'wallet' : 'wallet-outline';
              } else if (route.name === 'Profile') {
                iconName = focused ? 'person' : 'person-outline';
              }

              return <Ionicons name={iconName} size={size} color={color} />;
            } catch (error) {
              console.error('Tab icon error:', error);
              return <Ionicons name="home" size={size} color={color} />;
            }
          },
          tabBarActiveTintColor: '#3154A5',
          tabBarInactiveTintColor: '#6B7280',
          tabBarLabelStyle: {
            fontSize: 12,
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Chat" component={ChatScreen} />
        <Tab.Screen name="Mining Rate" component={MiningRateScreen} />
        <Tab.Screen name="Dispenser" component={WalletScreen} />
        <Tab.Screen name="Profile" component={ProfileScreen} />
      </Tab.Navigator>
    );
  } catch (error) {
    console.error('Main Navigator error:', error);
    return <ErrorScreen error="Failed to load main navigation" />;
  }
};

// Safe hook usage
const useSafeAuth = () => {
  try {
    return useAuth();
  } catch (error) {
    console.error('Auth hook error:', error);
    return {
      isAuthenticated: false,
      isLoading: false,
      user: null,
      login: async () => false,
      bypassLogin: async () => false,
      register: async () => false,
      logout: async () => {},
      forgotPassword: async () => false,
      confirmForgotPassword: async () => false,
      updateProfile: async () => false,
    };
  }
};

// Root navigator
const AppNavigator = () => {
  try {
    const { isAuthenticated } = useSafeAuth();

    return (
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen name="AuthStack" component={AuthNavigator} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainNavigator} />
            <Stack.Screen name="Mining" component={MiningScreen} />
            <Stack.Screen name="Wallet" component={WalletScreen} />
          </>
        )}
      </Stack.Navigator>
    );
  } catch (error) {
    console.error('App Navigator error:', error);
    return <ErrorScreen error="Failed to load application navigation" />;
  }
};

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
  },
});

export default AppNavigator; 