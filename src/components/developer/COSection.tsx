/**
 * CO Section Component
 * Displays CO (Coin) information under Iagon section
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';

interface COSectionProps {
  onPress?: () => void;
}

const COSection: React.FC<COSectionProps> = ({ onPress }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [coBalance, setCoBalance] = useState<number>(0);

  useEffect(() => {
    // Load CO balance
    // This would typically come from a service
    loadCOBalance();
  }, [user?.userId]);

  const loadCOBalance = async () => {
    // Placeholder - would load actual CO balance
    setCoBalance(0);
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: '#F59E0B' + '20' }]}>
          <Ionicons name="logo-bitcoin" size={20} color="#F59E0B" />
        </View>
        <View style={styles.textContainer}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>CO</Text>
          <Text style={[styles.balance, { color: theme.colors.text }]}>
            {coBalance.toFixed(2)} CO
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={theme.colors.textSecondary}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    marginBottom: 2,
  },
  balance: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default COSection;


