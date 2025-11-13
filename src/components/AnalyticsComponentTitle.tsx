/**
 * Analytics Component Title
 * - Shows component title with Universal Component Header
 * - Includes all universal action buttons
 * - Can be disabled in settings
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import UniversalComponentHeader from './common/UniversalComponentHeader';

interface AnalyticsComponentTitleProps {
  title: string;
  componentId: string;
  dataSource: string;
  showPredictionIcon?: boolean; // Can be disabled in settings
  metadata?: {
    [key: string]: any;
  };
}

const AnalyticsComponentTitle: React.FC<AnalyticsComponentTitleProps> = ({
  title,
  componentId,
  dataSource,
  showPredictionIcon = true,
  metadata = {},
}) => {
  const { theme } = useTheme();

  return (
    <UniversalComponentHeader
      title={title}
      itemId={componentId}
      itemType="analytics"
      metadata={{
        dataSource,
        ...metadata,
      }}
      showActions={[
        true, // AI Reference
        true, // Copy
        true, // Mint
        showPredictionIcon, // Prediction Market (can be disabled)
        true, // Info
        true, // Donate
        true, // Send Message
        true, // Share
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
});

export default AnalyticsComponentTitle;

