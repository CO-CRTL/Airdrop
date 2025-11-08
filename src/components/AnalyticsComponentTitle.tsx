/**
 * Analytics Component Title
 * - Shows component title with information icon (ⓘ)
 * - Clicking icon shows related predictions
 * - Can be disabled in settings
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import PredictionIconButton from './PredictionIconButton';

interface AnalyticsComponentTitleProps {
  title: string;
  componentId: string;
  dataSource: string;
  showPredictionIcon?: boolean; // Can be disabled in settings
}

const AnalyticsComponentTitle: React.FC<AnalyticsComponentTitleProps> = ({
  title,
  componentId,
  dataSource,
  showPredictionIcon = true,
}) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
      {showPredictionIcon && (
        <PredictionIconButton componentId={componentId} dataSource={dataSource} />
      )}
    </View>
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

