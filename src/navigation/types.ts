import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StackScreenProps } from '@react-navigation/stack';

export type RootStackParamList = {
  AuthStack: undefined;
  Main: {
    screen?: keyof MainTabParamList;
    params?: any;
  } | undefined;
  Mining: undefined;
  Wallet: undefined;
  AccountDeletion: undefined;
};

export type AuthStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  ConfirmForgotPassword: {
    email: string;
  };
};

export type MainTabParamList = {
  Home: undefined;
  Chat: undefined;
  'Mining Rate': undefined;
  Dispenser: {
    activeTab?: 'wallet' | 'airdrop' | 'windows';
    selectedToken?: string;
    timeRange?: string;
  } | undefined;
  Profile: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> = 
  StackScreenProps<RootStackParamList, T>;

export type AuthStackScreenProps<T extends keyof AuthStackParamList> = 
  StackScreenProps<AuthStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> = 
  BottomTabScreenProps<MainTabParamList, T>; 