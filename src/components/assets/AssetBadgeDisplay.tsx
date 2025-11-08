/**
 * Asset Badge Display
 * 
 * Shows badges for coins and NFTs
 * Badges appear above subscription badges
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AssetBadge, BadgeType } from '../../services/AssetBadgeService';

interface AssetBadgeDisplayProps {
  assetId: string;
  badges: AssetBadge['badges'];
  onBadgePress?: (badgeType: BadgeType, label: string) => void;
}

const AssetBadgeDisplay: React.FC<AssetBadgeDisplayProps> = ({
  badges,
  onBadgePress,
}) => {
  if (!badges || badges.length === 0) return null;

  const getBadgeIcon = (type: BadgeType): string => {
    switch (type) {
      case 'collection':
        return 'bookmark';
      case 'chart':
        return 'trending-up';
      case 'credential':
        return 'shield-checkmark';
      default:
        return 'star';
    }
  };

  const getBadgeColor = (type: BadgeType): string => {
    switch (type) {
      case 'collection':
        return '#F59E0B';
      case 'chart':
        return '#10B981';
      case 'credential':
        return '#3154A5';
      default:
        return '#6B7280';
    }
  };

  return (
    <View style={styles.container}>
      {badges.map((badge, index) => (
        <TouchableOpacity
          key={`${badge.type}_${badge.label}_${index}`}
          style={[
            styles.badge,
            { backgroundColor: badge.color || getBadgeColor(badge.type) + '20' },
          ]}
          onPress={() => onBadgePress?.(badge.type, badge.label)}
        >
          <Ionicons
            name={badge.icon as any || getBadgeIcon(badge.type) as any}
            size={12}
            color={badge.color || getBadgeColor(badge.type)}
          />
          <Text
            style={[
              styles.badgeText,
              { color: badge.color || getBadgeColor(badge.type) },
            ]}
            numberOfLines={1}
          >
            {badge.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

export default AssetBadgeDisplay;

