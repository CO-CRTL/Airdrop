/**
 * RaidButton - Universal raiding button component
 * Can be used for OAuth signups, Custom widgets, Predictions, Chains, and Minted backups
 */

import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import UniversalRaidingService, { RaidTargetType } from '../../services/UniversalRaidingService';

interface RaidButtonProps {
  targetId: string;
  targetType: RaidTargetType;
  targetTitle: string;
  onRaidSuccess?: () => void;
  metadata?: {
    side?: 'yes' | 'no';
    amount?: number;
    versionPreference?: 'newer' | 'older' | 'current';
  };
}

const RaidButton: React.FC<RaidButtonProps> = ({
  targetId,
  targetType,
  targetTitle,
  onRaidSuccess,
  metadata,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();
  const [isRaiding, setIsRaiding] = useState(false);
  const [isStarred, setIsStarred] = useState(false);

  const handleStar = async () => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to star');
      return;
    }

    try {
      const result = await UniversalRaidingService.starTarget(user.userId, targetId);
      if (result.success) {
        setIsStarred(true);
      } else {
        Alert.alert('Error', result.error || 'Failed to star');
      }
    } catch (error) {
      console.error('Error starring:', error);
      Alert.alert('Error', 'Failed to star');
    }
  };

  const handleRaid = async () => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to raid');
      return;
    }

    // Check if user can raid
    const canRaid = await UniversalRaidingService.canRaid(user.userId, targetId);
    if (!canRaid) {
      Alert.alert('Insufficient Capability', 'You need more raiding capability to raid this target');
      return;
    }

    // For component raiding, navigate to custom widget screen
    if (targetType === 'minted_backup' || targetType === 'custom_widget') {
      // Navigate to Custom screen with component information
      navigation.navigate('Custom' as never, {
        componentId: targetId,
        componentType: targetType,
        componentTitle: targetTitle,
        metadata,
        scrollToTop: true, // Start at the top for exploration
      } as never);
      return;
    }

    setIsRaiding(true);
    try {
      const result = await UniversalRaidingService.raidTarget(user.userId, targetId, metadata);
      if (result.success) {
        Alert.alert('Success', `Successfully raided ${targetTitle}!`);
        onRaidSuccess?.();
      } else {
        Alert.alert('Error', result.error || 'Failed to raid');
      }
    } catch (error) {
      console.error('Error raiding:', error);
      Alert.alert('Error', 'Failed to raid');
    } finally {
      setIsRaiding(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={handleRaid}
      disabled={isRaiding}
    >
      <Ionicons 
        name={isStarred ? "star" : "star-outline"} 
        size={16} 
        color={isStarred ? "#F59E0B" : theme.colors.textSecondary}
        onPress={handleStar}
        style={styles.starIcon}
      />
      <Ionicons name="flash" size={16} color={theme.colors.primary} />
      <Text style={[styles.raidText, { color: theme.colors.primary }]}>
        {isRaiding ? 'Raiding...' : 'Raid'}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  starIcon: {
    marginRight: 4,
  },
  raidText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default RaidButton;

