/// <reference types="react" />
/// <reference types="react-native" />

declare module 'react' {
  export = React;
  export as namespace React;
  
  // Add React Hooks
  export function useState<T>(initialState: T | (() => T)): [T, (newState: T | ((prevState: T) => T)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: ReadonlyArray<any>): void;
  export function useContext<T>(context: React.Context<T>): T;
  export function useReducer<R extends React.Reducer<any, any>>(
    reducer: R,
    initialState: React.ReducerState<R>,
    initializer?: (arg: React.ReducerState<R>) => React.ReducerState<R>
  ): [React.ReducerState<R>, React.Dispatch<React.ReducerAction<R>>];
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: ReadonlyArray<any>): T;
  export function useMemo<T>(factory: () => T, deps: ReadonlyArray<any> | undefined): T;
  export function useRef<T>(initialValue: T): { current: T };
  export function useLayoutEffect(effect: React.EffectCallback, deps?: React.DependencyList): void;
}

declare module '@react-navigation/native' {
  export * from '@react-navigation/native/lib/typescript';
  export const NavigationContainer: React.ComponentType<any>;
  export type RouteProp<T extends object, K extends keyof T> = any;
}

declare module '@react-navigation/stack' {
  export * from '@react-navigation/stack/lib/typescript';
  export function createStackNavigator<T extends object>(): {
    Navigator: React.ComponentType<any>;
    Screen: React.ComponentType<any>;
  };
  export type StackScreenProps<T extends object, K extends keyof T> = any;
}

declare module '@react-navigation/bottom-tabs' {
  export * from '@react-navigation/bottom-tabs/lib/typescript';
  export function createBottomTabNavigator<T extends object>(): {
    Navigator: React.ComponentType<any>;
    Screen: React.ComponentType<any>;
  };
  export type BottomTabScreenProps<T extends object, K extends keyof T> = any;
}

declare module '@expo/vector-icons' {
  interface IconProps {
    name: string;
    size?: number;
    color?: string;
  }

  // Define the component type properly for JSX usage
  type IconType = React.ComponentType<IconProps> & {
    glyphMap: { [key: string]: string };
  };

  export const Ionicons: IconType;
}

declare module 'expo-status-bar' {
  export type StatusBarStyle = 'auto' | 'inverted' | 'light' | 'dark';
  export const StatusBar: React.ComponentType<{
    style?: StatusBarStyle;
    hidden?: boolean;
    backgroundColor?: string;
    translucent?: boolean;
  }>;
}

declare module 'react-native-gesture-handler' {
  import { ViewProps } from 'react-native';
  export const GestureHandlerRootView: React.ComponentType<ViewProps>;
}

declare module 'react-native' {
  export interface ViewStyle {
    [key: string]: any;
  }
  export interface TextStyle {
    [key: string]: any;
  }
  export interface ImageStyle {
    [key: string]: any;
  }
  export type StyleProp<T> = T | T[];
  export const StyleSheet: {
    create: <T extends { [key: string]: ViewStyle | TextStyle | ImageStyle }>(styles: T) => T;
  };
  export const View: React.ComponentType<any>;
  export const Text: React.ComponentType<any>;
  export const Image: React.ComponentType<any>;
  export const TouchableOpacity: React.ComponentType<any>;
  export const ActivityIndicator: React.ComponentType<any>;
  export const AppRegistry: {
    registerComponent: (appKey: string, getComponentFunc: () => React.ComponentType<any>) => void;
    runApplication: (appKey: string, initialProps: { rootTag: Element | null, [key: string]: any }) => void;
  };
}

declare module 'react-native-safe-area-context';
declare module '@aws-amplify/ui-react-native';
declare module 'aws-amplify';
declare module 'expo-notifications';
declare module 'expo-device';

// Image module declarations for web compatibility
declare module '*.png' {
  const value: any;
  export default value;
}

declare module '*.jpg' {
  const value: any;
  export default value;
}

declare module '*.jpeg' {
  const value: any;
  export default value;
}

declare module '*.gif' {
  const value: any;
  export default value;
}

declare module '*.svg' {
  const value: any;
  export default value;
}

// Extend the ProcessEnv interface
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test';
      AWS_REGION: string;
      USER_POOL_ID: string;
      USER_POOL_CLIENT_ID: string;
      GRAPHQL_ENDPOINT: string;
      S3_BUCKET: string;
    }
  }
}

declare global {
  interface Window {
    __DEV__?: boolean;
  }
} 