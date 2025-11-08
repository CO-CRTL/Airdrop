/**
 * Content Toggle Selector
 * - Male/Female/Both settings for content
 * - Sports (news), clothes
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import ContentToggleService, { ContentToggle } from '../services/ContentToggleService';

interface ContentToggleSelectorProps {
  category: 'sports' | 'clothes' | 'news' | 'shopping';
  onToggleChange?: (setting: 'male' | 'female' | 'both') => void;
}

const ContentToggleSelector: React.FC<ContentToggleSelectorProps> = ({
  category,
  onToggleChange,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [currentSetting, setCurrentSetting] = useState<'male' | 'female' | 'both'>('both');
  const contentToggleService = ContentToggleService;

  useEffect(() => {
    loadCurrentSetting();
  }, [category, user]);

  const loadCurrentSetting = async () => {
    if (!user) return;
    const toggle = await contentToggleService.getContentToggle(user.userId, category);
    if (toggle) {
      setCurrentSetting(toggle.setting);
    }
  };

  const handleToggle = async (setting: 'male' | 'female' | 'both') => {
    if (!user) return;

    await contentToggleService.setContentToggle(user.userId, {
      category,
      setting,
      enabled: true,
    });

    setCurrentSetting(setting);
    onToggleChange?.(setting);
  };

  const options: Array<{ value: 'male' | 'female' | 'both'; label: string; icon: string }> = [
    { value: 'male', label: 'Male', icon: 'male' },
    { value: 'female', label: 'Female', icon: 'female' },
    { value: 'both', label: 'Both', icon: 'people' },
  ];

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
        {category.charAt(0).toUpperCase() + category.slice(1)} Content:
      </Text>
      <View style={styles.optionsContainer}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            onPress={() => handleToggle(option.value)}
            style={[
              styles.option,
              {
                backgroundColor:
                  currentSetting === option.value
                    ? theme.colors.primary + '20'
                    : theme.colors.surface,
                borderColor:
                  currentSetting === option.value ? theme.colors.primary : theme.colors.border,
              },
            ]}
          >
            <Ionicons
              name={option.icon as any}
              size={20}
              color={currentSetting === option.value ? theme.colors.primary : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.optionText,
                {
                  color:
                    currentSetting === option.value ? theme.colors.primary : theme.colors.textSecondary,
                },
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  optionsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ContentToggleSelector;

