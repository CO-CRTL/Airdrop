import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';

interface SavingStateIndicatorProps {
  onLogin?: () => void;
  message?: string;
  showFullBanner?: boolean;
}

/**
 * Compact indicator showing saving state for non-logged-in users
 * Can be used as a banner or inline indicator
 */
const SavingStateIndicator: React.FC<SavingStateIndicatorProps> = ({
  onLogin,
  message = 'Log in to save',
  showFullBanner = false,
}) => {
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) return null;

  if (showFullBanner) {
    return (
      <TouchableOpacity
        style={[styles.banner, { backgroundColor: theme.colors.surface, borderColor: theme.colors.primary }]}
        onPress={onLogin}
        activeOpacity={0.7}
      >
        <Ionicons name="save-outline" size={20} color={theme.colors.primary} />
        <Text style={[styles.bannerText, { color: theme.colors.text }]}>
          {message} - Changes will be saved automatically when you log in
        </Text>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.indicator, { backgroundColor: theme.colors.surface }]}
      onPress={onLogin}
      activeOpacity={0.7}
    >
      <Ionicons name="save-outline" size={16} color={theme.colors.primary} />
      <Text style={[styles.indicatorText, { color: theme.colors.textSecondary }]}>
        {message}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    marginHorizontal: 16,
    marginVertical: 8,
    gap: 8,
  },
  bannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
    alignSelf: 'flex-start',
  },
  indicatorText: {
    fontSize: 12,
    fontWeight: '500',
  },
});

export default SavingStateIndicator;

