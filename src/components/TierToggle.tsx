import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { EducationTier } from '../types/educationSystem';

interface TierToggleProps {
  tiers: EducationTier[];
  selectedTiers: string[];
  onTierToggle: (tierId: string) => void;
  onAllToggle: () => void;
}

const TierToggle: React.FC<TierToggleProps> = ({
  tiers,
  selectedTiers,
  onTierToggle,
  onAllToggle,
}) => {
  const { theme } = useTheme();
  const isAllSelected = selectedTiers.length === tiers.length;

  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    title: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    allToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: isAllSelected ? theme.colors.primary : theme.colors.border,
    },
    allToggleText: {
      fontSize: 14,
      fontWeight: '500',
      color: isAllSelected ? theme.colors.primary : theme.colors.text,
    },
    allToggleIcon: {
      fontSize: 16,
      color: isAllSelected ? theme.colors.primary : theme.colors.textSecondary,
    },
    tierContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    tierButton: {
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    tierButtonSelected: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    tierButtonText: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.text,
    },
    tierButtonTextSelected: {
      color: '#FFFFFF',
    },
    tierInfo: {
      fontSize: 10,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Education Tiers</Text>
      
      <TouchableOpacity style={styles.allToggle} onPress={onAllToggle}>
        <Text style={styles.allToggleText}>All Tiers</Text>
        <Text style={styles.allToggleIcon}>
          {isAllSelected ? '✓' : '○'}
        </Text>
      </TouchableOpacity>

      <View style={styles.tierContainer}>
        {tiers.map((tier) => {
          const isSelected = selectedTiers.includes(tier.id);
          return (
            <TouchableOpacity
              key={tier.id}
              style={[
                styles.tierButton,
                isSelected && styles.tierButtonSelected,
              ]}
              onPress={() => onTierToggle(tier.id)}
            >
              <Text
                style={[
                  styles.tierButtonText,
                  isSelected && styles.tierButtonTextSelected,
                ]}
              >
                {tier.name}
              </Text>
              <Text
                style={[
                  styles.tierInfo,
                  isSelected && { color: '#FFFFFF' },
                ]}
              >
                {tier.edPoints} ED
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default TierToggle;

