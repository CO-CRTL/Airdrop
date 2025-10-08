import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useConnectStatus } from '../hooks/useConnectStatus';
import type { RootStackParamList, MainTabParamList } from './types';

// Import screens directly
import HomeScreen from '../screens/HomeScreen';
import WalletScreen from '../screens/WalletScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PlayRateScreen from '../screens/MiningRateScreen';
import DispenserScreen from '../screens/DispenserScreen';
import CoinDetailScreen from '../screens/CoinDetailScreen';
import ServersScreen from '../screens/ServersScreen';
import DeveloperScreen from '../screens/DeveloperScreen';

// Create navigators
const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Error component
const ErrorScreen = ({ error }: { error: string }) => (
  <View style={styles.errorContainer}>
    <Text style={styles.errorText}>{error}</Text>
  </View>
);

// Removed legacy Auth navigator

// Main tab navigator
const MainNavigator = () => {
  const { isConnected, isLoading } = useConnectStatus();

  // Show loading screen while checking connect status
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // If not connected, only show Landing screen
  if (!isConnected) {
    return (
      <Tab.Navigator
        screenOptions={({ route }: { route: { name: keyof MainTabParamList } }) => ({
          headerShown: false,
          tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home';

            if (route.name === 'Landing') {
              iconName = focused ? 'rocket' : 'rocket-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#3154A5',
          tabBarInactiveTintColor: '#6B7280',
          tabBarLabelStyle: {
            fontSize: 12,
          },
        })}
      >
        <Tab.Screen name="Landing" component={HomeScreen} />
      </Tab.Navigator>
    );
  }

  // If connected, show all tabs
  return (
    <Tab.Navigator
      screenOptions={({ route }: { route: { name: keyof MainTabParamList } }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';

          if (route.name === 'Landing') {
            iconName = focused ? 'rocket' : 'rocket-outline';
          } else if (route.name === 'Message') {
            iconName = focused ? 'server' : 'server-outline';
          } else if (route.name === 'Playrate') {
            iconName = focused ? 'flash' : 'flash-outline';
          } else if (route.name === 'Dispenser') {
            iconName = focused ? 'gift' : 'gift-outline';
          } else if (route.name === 'Wallet') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#3154A5',
        tabBarInactiveTintColor: '#6B7280',
        tabBarLabelStyle: {
          fontSize: 12,
        },
      })}
    >
      <Tab.Screen name="Landing" component={HomeScreen} />
      <Tab.Screen name="Message" component={ServersScreen} options={{ title: 'Servers' }} />
      <Tab.Screen name="Playrate" component={PlayRateScreen} />
      <Tab.Screen name="Dispenser" component={DispenserScreen} />
      <Tab.Screen name="Wallet" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

// Root navigator
const AppNavigator = () => {
  const { isAuthenticated } = useAuth();

    return (
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        {/* Always show main navigator - users can browse without authentication */}
        <Stack.Screen name="Main" component={MainNavigator} />
        
        {/* Coin Detail Screen - accessible to all */}
        <Stack.Screen 
          name="CoinDetail" 
          component={CoinDetailScreen}
          options={{
            presentation: 'card',
          }}
        />
        
        {/* Additional screens for authenticated users */}
        {isAuthenticated && (
          <>
            <Stack.Screen name="Playrate" component={PlayRateScreen} />
            <Stack.Screen name="Wallet" component={WalletScreen} />
            <Stack.Screen name="Developer" component={DeveloperScreen} />
          </>
        )}
        
        {/* Auth screens removed; login handled via popup in header */}
      </Stack.Navigator>
    );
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
});

export default AppNavigator; 
        <Stack.Screen name="Main" component={MainNavigator} />
        
        {/* Coin Detail Screen - accessible to all */}
        <Stack.Screen 
          name="CoinDetail" 
          component={CoinDetailScreen}
          options={{
            presentation: 'card',
          }}
        />
        
        {/* Additional screens for authenticated users */}
        {isAuthenticated && (
          <>
            <Stack.Screen name="Playrate" component={PlayRateScreen} />
            <Stack.Screen name="Wallet" component={WalletScreen} />
            <Stack.Screen name="Developer" component={DeveloperScreen} />
          </>
        )}
        
        {/* Auth screens removed; login handled via popup in header */}
      </Stack.Navigator>
    );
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
});

export default AppNavigator; 