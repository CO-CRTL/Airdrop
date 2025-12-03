/**
 * Chat Sharing Utilities
 * 
 * Helper functions for sharing charts (coins, predictions, polls) to chat
 */

import { NavigationProp } from '@react-navigation/native';

export interface ChartSharePayload {
  kind: 'coin' | 'prediction' | 'poll';
  id: string;
  title: string;
  timeframe?: '24h' | '7d' | '30d' | '1M' | 'ALL';
  imageUrl?: string;
  deepLink?: string;
}

/**
 * Navigate to chat screen with a pre-filled chart share
 */
export const openChatWithChartShare = (
  navigation: NavigationProp<any>,
  payload: ChartSharePayload
) => {
  navigation.navigate('Main', {
    screen: 'Message',
    params: {
      prefillChartShare: payload,
    },
  });
};

/**
 * Generate deep link for a coin chart
 */
export const generateCoinDeepLink = (coinId: string, coinSymbol?: string): string => {
  // Use app scheme for deep linking
  return `cohw://coin/${coinId}`;
  // Alternative: web URL
  // return `https://yourapp.com/coin/${coinId}`;
};

/**
 * Generate deep link for a prediction chart
 */
export const generatePredictionDeepLink = (predictionId: string): string => {
  return `cohw://prediction/${predictionId}`;
  // Alternative: web URL
  // return `https://yourapp.com/prediction/${predictionId}`;
};

/**
 * Generate deep link for a poll chart
 */
export const generatePollDeepLink = (pollId: string): string => {
  return `cohw://poll/${pollId}`;
  // Alternative: web URL
  // return `https://yourapp.com/poll/${pollId}`;
};



