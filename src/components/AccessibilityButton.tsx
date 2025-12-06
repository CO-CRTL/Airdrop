import React, { useState, useEffect } from 'react';
import { TouchableOpacity, StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/UnifiedAuthContext';

interface AccessibilityButtonProps {
  onPress: () => void;
  showNotification?: boolean;
}

const AccessibilityButton: React.FC<AccessibilityButtonProps> = ({ 
  onPress, 
  showNotification = false 
}) => {
  const { theme } = useTheme();
  const { checkForDeviceSetup } = useAccessibility();
  const { user } = useAuth();
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    const checkSetup = async () => {
      if (user?.userId) {
        const needs = await checkForDeviceSetup();
        setNeedsSetup(needs);
      }
    };
    checkSetup();
  }, [user?.userId, checkForDeviceSetup]);

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={[styles.button, { backgroundColor: theme.colors.surface }]} 
        onPress={onPress}
        accessibilityLabel="Accessibility Settings"
        accessibilityRole="button"
      >
        <Ionicons name="person" size={24} color={theme.colors.text} />
      </TouchableOpacity>
      {(showNotification || needsSetup) && (
        <View style={[styles.notificationBadge, { backgroundColor: theme.colors.error }]}>
          <Text style={styles.notificationText}>!</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  notificationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default AccessibilityButton;

