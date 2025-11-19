/**
 * Queue Special Day Icon
 * 
 * Displays icon for global/region days on main queue
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import CustomQueueService from '../../services/CustomQueueService';
import { QueueSpecialDay } from '../../services/CustomQueueService';

interface QueueSpecialDayIconProps {
  queueId: string;
  regionCode?: string;
  onPress?: () => void;
}

const QueueSpecialDayIcon: React.FC<QueueSpecialDayIconProps> = ({
  queueId,
  regionCode,
  onPress,
}) => {
  const { theme } = useTheme();
  const customQueueService = CustomQueueService.getInstance();
  
  const activeSpecialDay = customQueueService.getActiveSpecialDay(queueId, regionCode);

  if (!activeSpecialDay) {
    return null;
  }

  const styles = createStyles(theme);

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { backgroundColor: activeSpecialDay.color || theme.colors.primary },
      ]}
      onPress={onPress}
    >
      {activeSpecialDay.icon && (
        <Ionicons
          name={activeSpecialDay.icon as any}
          size={16}
          color="#FFFFFF"
        />
      )}
      {activeSpecialDay.isGlobal && (
        <View style={styles.globalBadge}>
          <Ionicons name="globe" size={10} color="#FFFFFF" />
        </View>
      )}
    </TouchableOpacity>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
      marginLeft: 8,
    },
    globalBadge: {
      position: 'absolute',
      top: -2,
      right: -2,
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor: '#10B981',
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: theme.colors.background,
    },
  });

export default QueueSpecialDayIcon;

