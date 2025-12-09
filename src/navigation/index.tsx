import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useConnectStatus } from '../hooks/useConnectStatus';
import type { RootStackParamList, MainTabParamList } from './types';

// Import screens directly
import HomeScreen from '../screens/HomeScreen';
import WalletScreen from '../screens/WalletScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CoinDetailScreen from '../screens/CoinDetailScreen';
import ServersScreen from '../screens/ServersScreen';
// import DeveloperScreen from '../screens/DeveloperScreen';
import FeedScreen from '../screens/FeedScreen';
import ExtensionScreen from '../screens/ExtensionScreen';
import OCommerceScreen from '../screens/OCommerceScreen';
import SettingsScreen from '../screens/SettingsScreen';
import DeveloperScreen from '../screens/DeveloperScreen';
// import DiscordGamingScreen from '../screens/DiscordGamingScreen';
import TwitchGamingScreen from '../screens/TwitchGamingScreen';
import GamingTabScreen from '../screens/GamingTabScreen';
import SwapScreen from '../screens/SwapScreen';
import StocksScreen from '../screens/StocksScreen';
import StockDetailScreen from '../screens/StockDetailScreen';
import EnhancedMessageScreen from '../screens/EnhancedMessageScreen';
import CalendarScreen from '../screens/CalendarScreen';
import TimeScreen from '../screens/TimeScreen';
import GamingOAuthScreen from '../screens/GamingOAuthScreen';
import CatalystScreen from '../screens/CatalystScreen';
import EnhancedWebScreen from '../screens/EnhancedWebScreen';
import WebOnlySwapScreen from '../screens/WebOnlySwapScreen';
import WebOnlyWebScreen from '../screens/WebOnlyWebScreen';
import EnhancedMapsScreen from '../screens/EnhancedMapsScreen';
import GlobalClaudeSearchBar from '../components/GlobalClaudeSearchBar';
import WeatherScreen from '../screens/WeatherScreen';
import WorkScreen from '../screens/WorkScreen';
import FundingScreen from '../screens/FundingScreen';
import NewsScreen from '../screens/NewsScreen';
import CameraScreen from '../screens/CameraScreen';
import MarketingScreen from '../screens/MarketingScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import PropertyScreen from '../screens/PropertyScreen';
import HealthScreen from '../screens/HealthScreen';
import TravelScreen from '../screens/TravelScreen';
import CustomScreen from '../screens/CustomScreen';
import CustomPageBuilderScreen from '../screens/CustomPageBuilderScreen';
import PredictionScreen from '../screens/PredictionScreen';
import VotingScreen from '../screens/VotingScreen';
import CloudComputeScreen from '../screens/CloudComputeScreen';
import CreativeScreen from '../screens/CreativeScreen';
import MemesScreen from '../screens/MemesScreen';
import OperatorBlocksScreen from '../screens/OperatorBlocksScreen';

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

  // Show navigation for all users - fully interactive even without login
  // Navigation state resets when app closes without login
  const getAvailableScreensForAll = () => {
    return [
      { name: 'Landing', component: HomeScreen },
      { name: 'Work', component: WorkScreen, options: { title: 'Work' } },
      { name: 'Funding', component: FundingScreen, options: { title: 'Funding' } },
      { name: 'Message', component: EnhancedMessageScreen, options: { title: 'Messages' } },
      { name: 'Time', component: TimeScreen, options: { title: 'Time' } },
      { name: 'Maps', component: EnhancedMapsScreen, options: { title: 'Maps' } },
      { name: 'Weather', component: WeatherScreen, options: { title: 'Weather' } },
      { name: 'News', component: NewsScreen, options: { title: 'News' } },
      { name: 'Health', component: HealthScreen, options: { title: 'Health' } },
      { name: 'Travel', component: TravelScreen, options: { title: 'Travel' } },
      { name: 'Custom', component: CustomScreen, options: { title: 'Custom' } },
      { name: 'CustomPageBuilder', component: CustomPageBuilderScreen, options: { title: 'Custom Page Builder' } },
      { name: 'Feed', component: FeedScreen },
      { name: 'Settings', component: SettingsScreen },
      { name: 'Calendar', component: CalendarScreen },
      { name: 'Voting', component: VotingScreen, options: { title: 'Voting' } },
      { name: 'Prediction', component: PredictionScreen, options: { title: 'Predictions' } },
      { name: 'Memes', component: MemesScreen, options: { title: 'Memes' } },
    ];
  };

  // If not connected, show navigation with all screens (state resets on app close)
  if (!isConnected) {
    const availableScreens = getAvailableScreensForAll();
    
    return (
      <Tab.Navigator
        screenOptions={({ route }: { route: { name: keyof MainTabParamList } }) => ({
          headerShown: false,
          tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home';

            if (route.name === 'Landing') {
              iconName = focused ? 'rocket' : 'rocket-outline';
            } else if (route.name === 'Work') {
              iconName = focused ? 'briefcase' : 'briefcase-outline';
            } else if (route.name === 'Funding') {
              iconName = focused ? 'wallet' : 'wallet-outline';
            } else if (route.name === 'Message') {
              iconName = focused ? 'server' : 'server-outline';
            } else if (route.name === 'Feed') {
              iconName = focused ? 'grid' : 'grid-outline';
            } else if (route.name === 'Settings') {
              iconName = focused ? 'settings' : 'settings-outline';
            } else if (route.name === 'Time') {
              iconName = focused ? 'calendar' : 'calendar-outline';
            } else if (route.name === 'Maps') {
              iconName = focused ? 'map' : 'map-outline';
            } else if (route.name === 'Weather') {
              iconName = focused ? 'partly-sunny' : 'partly-sunny-outline';
            } else if (route.name === 'News') {
              iconName = focused ? 'newspaper' : 'newspaper-outline';
            } else if (route.name === 'Health') {
              iconName = focused ? 'heart' : 'heart-outline';
            } else if (route.name === 'Travel') {
              iconName = focused ? 'airplane' : 'airplane-outline';
            } else if (route.name === 'Custom') {
              iconName = focused ? 'grid' : 'grid-outline';
            } else if (route.name === 'Calendar') {
              iconName = focused ? 'calendar' : 'calendar-outline';
            } else if (route.name === 'Voting') {
              iconName = focused ? 'checkmark-circle' : 'checkmark-circle-outline';
            } else if (route.name === 'Prediction') {
              iconName = focused ? 'trending-up' : 'trending-up-outline';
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
        {availableScreens.map((screen) => (
          <Tab.Screen 
            key={screen.name}
            name={screen.name as keyof MainTabParamList} 
            component={screen.component} 
            options={screen.options}
          />
        ))}
      </Tab.Navigator>
    );
  }

  // If connected, show expanded navigation with wallet-dependent features
  const getAvailableScreens = () => {
    const baseScreens = [
      { name: 'Landing', component: HomeScreen },
      { name: 'Work', component: WorkScreen, options: { title: 'Work' } },
      { name: 'Funding', component: FundingScreen, options: { title: 'Funding' } },
      { name: 'Message', component: EnhancedMessageScreen, options: { title: 'Messages' } },
      { name: 'Time', component: TimeScreen, options: { title: 'Time' } },
      { name: 'Maps', component: EnhancedMapsScreen, options: { title: 'Maps' } },
      { name: 'Weather', component: WeatherScreen, options: { title: 'Weather' } },
      { name: 'News', component: NewsScreen, options: { title: 'News' } },
      { name: 'Health', component: HealthScreen, options: { title: 'Health' } },
      { name: 'Travel', component: TravelScreen, options: { title: 'Travel' } },
      { name: 'Custom', component: CustomScreen, options: { title: 'Custom' } },
      { name: 'CustomPageBuilder', component: CustomPageBuilderScreen, options: { title: 'Custom Page Builder' } },
      { name: 'Feed', component: FeedScreen },
      { name: 'Wallet', component: ProfileScreen },
      { name: 'Settings', component: SettingsScreen },
      { name: 'Developer', component: DeveloperScreen, options: { title: 'Developer' } },
      { name: 'Camera', component: CameraScreen, options: { title: 'Camera' } },
      { name: 'Marketing', component: MarketingScreen, options: { title: 'Marketing' } },
      { name: 'Analytics', component: AnalyticsScreen, options: { title: 'Analytics' } },
      { name: 'Prediction', component: PredictionScreen, options: { title: 'Predictions' } },
      { name: 'Voting', component: VotingScreen, options: { title: 'Voting' } },
      { name: 'Property', component: PropertyScreen, options: { title: 'Property' } },
      { name: 'Creative', component: CreativeScreen, options: { title: 'Creative' } },
      { name: 'CloudCompute', component: CloudComputeScreen, options: { title: 'Cloud Compute' } },
      { name: 'Memes', component: MemesScreen, options: { title: 'Memes' } },
      { name: 'OperatorBlocks', component: OperatorBlocksScreen, options: { title: 'Operator Blocks' } },
    ];

    // Add web-only screens for connected users
    if (Platform.OS === 'web') {
      baseScreens.push(
        { name: 'Swap', component: SwapScreen },
        { name: 'Web', component: EnhancedWebScreen }
      );
    } else {
      // Mobile: Show web-only screens with redirect functionality
      baseScreens.push(
        { name: 'Swap', component: WebOnlySwapScreen },
        { name: 'Web', component: WebOnlyWebScreen }
      );
    }

    // Add gaming screens
    baseScreens.push(
      { name: 'GamingTab', component: GamingTabScreen, options: { title: 'Gaming' } },
      { name: 'GamingOAuth', component: GamingOAuthScreen, options: { title: 'Gaming OAuth' } },
      // { name: 'DiscordGaming', component: DiscordGamingScreen, options: { title: 'Discord' } },
      { name: 'TwitchGaming', component: TwitchGamingScreen, options: { title: 'Twitch' } },
      { name: 'OCommerce', component: OCommerceScreen },
      { name: 'Catalyst', component: CatalystScreen }
    );

    return baseScreens;
  };

  // If connected, show expanded navigation with wallet-dependent features
  const availableScreens = getAvailableScreens();

  return (
    <View style={{ flex: 1 }}>
      <GlobalClaudeSearchBar 
        screenName="Main"
        tabName="Navigation"
        placeholder="Ask Claude to research anything..."
      />
      <Tab.Navigator
        screenOptions={({ route }: { route: { name: keyof MainTabParamList } }) => ({
          headerShown: false,
          tabBarIcon: ({ focused, color, size }: { focused: boolean; color: string; size: number }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'home';

            if (route.name === 'Landing') {
              iconName = focused ? 'rocket' : 'rocket-outline';
            } else             if (route.name === 'Work') {
              iconName = focused ? 'briefcase' : 'briefcase-outline';
            } else if (route.name === 'Funding') {
              iconName = focused ? 'wallet' : 'wallet-outline';
            } else if (route.name === 'Message') {
              iconName = focused ? 'server' : 'server-outline';
            } else if (route.name === 'Feed') {
              iconName = focused ? 'grid' : 'grid-outline';
            } else if (route.name === 'Wallet') {
              iconName = focused ? 'wallet' : 'wallet-outline';
            } else if (route.name === 'Swap') {
              iconName = focused ? 'swap-horizontal' : 'swap-horizontal-outline';
            } else if (route.name === 'Developer') {
              iconName = focused ? 'code-slash' : 'code-slash-outline';
            } else if (route.name === 'OCommerce') {
              iconName = focused ? 'storefront' : 'storefront-outline';
            } else if (route.name === 'Settings') {
              iconName = focused ? 'settings' : 'settings-outline';
            // } else if (route.name === 'DiscordGaming') {
            //   iconName = focused ? 'game-controller' : 'game-controller-outline';
            } else if (route.name === 'TwitchGaming') {
              iconName = focused ? 'logo-twitch' : 'logo-twitch';
            } else if (route.name === 'GamingTab') {
              iconName = focused ? 'game-controller' : 'game-controller-outline';
            } else if (route.name === 'Time') {
              iconName = focused ? 'calendar' : 'calendar-outline';
            } else if (route.name === 'Maps') {
              iconName = focused ? 'map' : 'map-outline';
            } else if (route.name === 'Weather') {
              iconName = focused ? 'partly-sunny' : 'partly-sunny-outline';
            } else if (route.name === 'News') {
              iconName = focused ? 'newspaper' : 'newspaper-outline';
            } else if (route.name === 'GamingOAuth') {
              iconName = focused ? 'logo-game-controller' : 'logo-game-controller-outline';
            } else if (route.name === 'Catalyst') {
              iconName = focused ? 'flame' : 'flame-outline';
            } else if (route.name === 'Web') {
              iconName = focused ? 'globe' : 'globe-outline';
            } else if (route.name === 'Camera') {
              iconName = focused ? 'camera' : 'camera-outline';
            } else if (route.name === 'Marketing') {
              iconName = focused ? 'megaphone' : 'megaphone-outline';
            } else if (route.name === 'Analytics') {
              iconName = focused ? 'analytics' : 'analytics-outline';
            } else if (route.name === 'Health') {
              iconName = focused ? 'heart' : 'heart-outline';
            } else if (route.name === 'Travel') {
              iconName = focused ? 'airplane' : 'airplane-outline';
            } else if (route.name === 'Custom') {
              iconName = focused ? 'grid' : 'grid-outline';
            } else if (route.name === 'CustomPageBuilder') {
              iconName = focused ? 'create' : 'create-outline';
            } else if (route.name === 'Creative') {
              iconName = focused ? 'sparkles' : 'sparkles-outline';
            } else if (route.name === 'CloudCompute') {
              iconName = focused ? 'cloud' : 'cloud-outline';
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
        {availableScreens.map((screen) => (
          <Tab.Screen 
            key={screen.name}
            name={screen.name as keyof MainTabParamList} 
            component={screen.component} 
            options={screen.options}
          />
        ))}
      </Tab.Navigator>
    </View>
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
        
        <Stack.Screen
          name="Swap"
          component={SwapScreen}
          options={{
            presentation: 'card',
          }}
        />
        
        <Stack.Screen
          name="Stocks"
          component={StocksScreen}
          options={{
            presentation: 'card',
          }}
        />
        
        <Stack.Screen
          name="StockDetail"
          component={StockDetailScreen}
          options={{
            presentation: 'card',
          }}
        />
        
        <Stack.Screen
          name="CustomPageBuilder"
          component={CustomPageBuilderScreen}
          options={{
            presentation: 'card',
          }}
        />
        
        <Stack.Screen
          name="CloudCompute"
          component={CloudComputeScreen}
          options={{
            presentation: 'card',
          }}
        />
        
        {/* Additional screens for authenticated users */}
        {isAuthenticated && (
          <>
            <Stack.Screen name="Wallet" component={WalletScreen} />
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