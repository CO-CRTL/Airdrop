import 'react-native';
import '@react-navigation/native';
import '@react-navigation/stack';

// Declare modules for React Navigation
declare module '@react-navigation/native' {
  export function useNavigation<T = any>(): T;
  export const CommonActions: any;
}

declare module '@react-navigation/stack' {
  export type StackNavigationProp<
    ParamList extends Record<string, object | undefined>,
    RouteName extends keyof ParamList = string
  > = any;
  
  export function createStackNavigator<T = any>(): any;
}

// Extend React Native types
declare module 'react-native' {
  export interface TextStyle {
    fontFamily?: string;
  }
} 