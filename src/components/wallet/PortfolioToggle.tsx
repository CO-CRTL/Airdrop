import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

export type PortfolioToggleType = 'ALL' | 'CO' | 'PY';

interface PortfolioToggleProps {
  activeToggle: PortfolioToggleType;
  onToggleChange: (toggle: PortfolioToggleType) => void;
}

const PortfolioToggle: React.FC<PortfolioToggleProps> = ({
  activeToggle,
  onToggleChange,
}) => {
  const { theme } = useTheme();

  const toggles = [
    {
      id: 'ALL' as PortfolioToggleType,
      label: 'ALL',
      icon: 'grid-outline',
      description: 'All Holdings',
    },
    {
      id: 'CO' as PortfolioToggleType,
      label: 'CO',
      icon: 'diamond-outline',
      description: 'CO Tokens',
    },
    {
      id: 'PY' as PortfolioToggleType,
      label: 'PY',
      icon: 'trending-up-outline',
      description: 'PY Tokens',
    },
  ];

  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 4,
      marginBottom: 16,
      flexDirection: 'row',
    },
    toggle: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
    },
    activeToggle: {
      backgroundColor: theme.colors.primary,
    },
    toggleContent: {
      alignItems: 'center',
    },
    toggleIcon: {
      marginRight: 6,
    },
    toggleLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    activeToggleLabel: {
      color: '#FFFFFF',
    },
    toggleDescription: {
      fontSize: 10,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    activeToggleDescription: {
      color: '#FFFFFF',
      opacity: 0.8,
    },
  });

  return (
    <View style={styles.container}>
      {toggles.map((toggle) => (
        <TouchableOpacity
          key={toggle.id}
          style={[
            styles.toggle,
            activeToggle === toggle.id && styles.activeToggle,
          ]}
          onPress={() => onToggleChange(toggle.id)}
        >
          <Ionicons
            name={toggle.icon as any}
            size={16}
            color={
              activeToggle === toggle.id
                ? '#FFFFFF'
                : theme.colors.textSecondary
            }
            style={styles.toggleIcon}
          />
          <View style={styles.toggleContent}>
            <Text
              style={[
                styles.toggleLabel,
                activeToggle === toggle.id && styles.activeToggleLabel,
              ]}
            >
              {toggle.label}
            </Text>
            <Text
              style={[
                styles.toggleDescription,
                activeToggle === toggle.id && styles.activeToggleDescription,
              ]}
            >
              {toggle.description}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

export default PortfolioToggle;

