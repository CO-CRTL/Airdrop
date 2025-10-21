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
import FeedScreen from '../screens/FeedScreen';
import ExtensionScreen from '../screens/ExtensionScreen';
import OCommerceScreen from '../screens/OCommerceScreen';
import SettingsScreen from '../screens/SettingsScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import DiscordGamingScreen from '../screens/DiscordGamingScreen';
import TwitchGamingScreen from '../screens/TwitchGamingScreen';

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
          } else if (route.name === 'Feed') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'Playrate') {
            iconName = focused ? 'flash' : 'flash-outline';
          } else if (route.name === 'Dispenser') {
            iconName = focused ? 'gift' : 'gift-outline';
          } else if (route.name === 'Wallet') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Developer') {
            iconName = focused ? 'code-slash' : 'code-slash-outline';
          } else if (route.name === 'OCommerce') {
            iconName = focused ? 'storefront' : 'storefront-outline';
          } else if (route.name === 'Leaderboard') {
            iconName = focused ? 'trophy' : 'trophy-outline';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline';
          } else if (route.name === 'DiscordGaming') {
            iconName = focused ? 'game-controller' : 'game-controller-outline';
          } else if (route.name === 'TwitchGaming') {
            iconName = focused ? 'logo-twitch' : 'logo-twitch';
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
      <Tab.Screen name="DiscordGaming" component={DiscordGamingScreen} options={{ title: 'Discord' }} />
      <Tab.Screen name="TwitchGaming" component={TwitchGamingScreen} options={{ title: 'Twitch' }} />
      <Tab.Screen name="Feed" component={FeedScreen} />
      <Tab.Screen name="Playrate" component={PlayRateScreen} />
      <Tab.Screen name="Dispenser" component={DispenserScreen} />
      <Tab.Screen name="Wallet" component={ProfileScreen} />
      <Tab.Screen name="OCommerce" component={OCommerceScreen} />
      <Tab.Screen name="Leaderboard" component={LeaderboardScreen} />
      <Tab.Screen name="Developer" component={DeveloperScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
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
            <Stack.Screen name="Extension" component={ExtensionScreen} />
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