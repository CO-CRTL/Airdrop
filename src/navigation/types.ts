import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StackScreenProps } from '@react-navigation/stack';

export type RootStackParamList = {
  Main: {
    screen?: keyof MainTabParamList;
    params?: any;
  } | undefined;
  Wallet: {
    userId?: string;
  } | undefined;
  AccountDeletion: undefined;
  CoinDetail: {
    coinId: string;
    coinData?: any;
  };
  Swap: undefined;
  Stocks: undefined;
  StockDetail: {
    symbol: string;
    stockData?: any;
  };
  Developer: undefined;
  Extension: undefined;
  Camera: undefined;
  CustomPageBuilder: { pageId?: string } | undefined;
  Apps: { initialCategory?: string; initialOAuthProviderId?: string } | undefined;
  CloudCompute: undefined;
};

// Legacy auth stack removed in favor of header popup

// Navigation page layout:
// "Landing", "Message", "Stack", "Dispenser", "Wallet", "Watch", "Custom", "Ideas", 
// "Drive", "On Air", "Listen", "Learn", "Web", "Dev", "Calendar", "Memes", "Camera", 
// "Discovery", "Weather", "Health", "Travel", "Match", "Read", "News", "Shop", 
// "Voting", "Property", "Work", "Analytics", "Predictions", "Creative", "Refresh", "Settings", "+"
// Note: "Refresh" is the loading symbol for incoming coins, "+" is for adding new pages

export type MainTabParamList = {
  // Core Navigation
  Landing: undefined;
  Message: undefined;
  Stack: undefined; // Renamed from Feed - shows incoming coins with refresh loading
  Dispenser: undefined; // Airdrop/Queue management
  Wallet: undefined;
  Watch: undefined; // Video content
  Custom: undefined;
  Ideas: undefined; // Replaces Apps - Collab, Realms, Prompts, Creative, etc.
  
  // Storage & Media
  Drive: undefined; // Cloud storage with 7+ node replication
  OnAir: undefined; // Broadcasting/Streaming
  Listen: undefined; // Music/Audio/Podcasts
  Learn: undefined; // Educational content
  Web: undefined;
  
  // Tools
  Developer: undefined;
  Calendar: undefined;
  Memes: undefined;
  Camera: undefined;
  Discovery: undefined; // Explore realms, content, people
  
  // Lifestyle
  Weather: undefined;
  Health: undefined;
  Travel: undefined;
  Match: undefined; // Friends/Dating
  Read: undefined; // Books/Articles
  News: undefined;
  
  // Commerce & Finance
  Shop: undefined; // OCommerce renamed
  Voting: undefined;
  Property: undefined;
  Work: undefined;
  Analytics: undefined;
  Predictions: undefined; // Renamed from Prediction
  Creative: undefined;
  
  // System
  Settings: undefined;
  
  // Legacy/Gaming (kept for compatibility)
  Time: undefined;
  Maps: undefined;
  Funding: undefined;
  GamingTab: undefined;
  GamingOAuth: undefined;
  TwitchGaming: undefined;
  Swap: undefined;
  Catalyst: undefined;
  Marketing: undefined;
  CustomPageBuilder: { pageId?: string } | undefined;
  CloudCompute: undefined;
  OperatorBlocks: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = 
  StackScreenProps<RootStackParamList, T>;

// Legacy type removed

export type MainTabScreenProps<T extends keyof MainTabParamList> = 
  BottomTabScreenProps<MainTabParamList, T>;
