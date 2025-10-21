import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StackScreenProps } from '@react-navigation/stack';

export type RootStackParamList = {
  Main: {
    screen?: keyof MainTabParamList;
    params?: any;
  } | undefined;
  Playrate: undefined;
  Wallet: {
    userId?: string;
  } | undefined;
  AccountDeletion: undefined;
  CoinDetail: {
    coinId: string;
    coinData?: any;
  };
  Developer: undefined;
  Extension: undefined;
};

// Legacy auth stack removed in favor of header popup

export type MainTabParamList = {
  Landing: undefined;
  Message: undefined;
  DiscordGaming: undefined;
  TwitchGaming: undefined;
  Feed: undefined;
  Playrate: undefined;
  Dispenser: undefined;
  Wallet: undefined;
  OCommerce: undefined;
  Developer: undefined;
  Leaderboard: undefined;
  Settings: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = 
  StackScreenProps<RootStackParamList, T>;

// Legacy type removed

export type MainTabScreenProps<T extends keyof MainTabParamList> = 
  BottomTabScreenProps<MainTabParamList, T>; 