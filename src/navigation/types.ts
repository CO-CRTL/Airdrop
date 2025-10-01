import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StackScreenProps } from '@react-navigation/stack';

export type RootStackParamList = {
  Main: {
    screen?: keyof MainTabParamList;
    params?: any;
  } | undefined;
  Mining: undefined;
  Wallet: undefined;
  AccountDeletion: undefined;
  CoinDetail: {
    coinId: string;
    coinData?: any;
  };
};

// Legacy auth stack removed in favor of header popup

export type MainTabParamList = {
  Home: undefined;
  Chat: undefined;
  'Mining Rate': undefined;
  Dispenser: {
    activeTab?: 'wallet' | 'airdrop' | 'claim';
    selectedToken?: string;
    timeRange?: string;
  } | undefined;
  Wallet: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = 
  StackScreenProps<RootStackParamList, T>;

// Legacy type removed

export type MainTabScreenProps<T extends keyof MainTabParamList> = 
  BottomTabScreenProps<MainTabParamList, T>; 