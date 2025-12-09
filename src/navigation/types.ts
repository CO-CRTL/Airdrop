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
};

// Legacy auth stack removed in favor of header popup

export type MainTabParamList = {
  Landing: undefined;
  Message: undefined;
  Time: undefined;
  Maps: undefined;
  Weather: undefined;
  Work: undefined;
  Funding: undefined;
  GamingTab: undefined;
  GamingOAuth: undefined;
  DiscordGaming: undefined;
  TwitchGaming: undefined;
  Feed: undefined;
  Wallet: undefined;
  Swap: undefined;
  OCommerce: undefined;
  Catalyst: undefined;
  Web: undefined;
  Developer: undefined;
  Camera: undefined;
  Marketing: undefined;
  Analytics: undefined;
  Prediction: undefined;
  Voting: undefined;
  Property: undefined;
  Settings: undefined;
  News: undefined;
  Health: undefined;
  Travel: undefined;
  Custom: undefined;
  CustomPageBuilder: { pageId?: string } | undefined;
  Creative: undefined;
  CloudCompute: undefined;
  Apps: { initialCategory?: string; initialOAuthProviderId?: string } | undefined;
  Memes: undefined;
  OperatorBlocks: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = 
  StackScreenProps<RootStackParamList, T>;

// Legacy type removed

export type MainTabScreenProps<T extends keyof MainTabParamList> = 
  BottomTabScreenProps<MainTabParamList, T>; 