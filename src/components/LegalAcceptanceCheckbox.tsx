import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface LegalAcceptanceCheckboxProps {
  accepted: boolean;
  onToggle: (accepted: boolean) => void;
}

const LegalAcceptanceCheckbox: React.FC<LegalAcceptanceCheckboxProps> = ({
  accepted,
  onToggle
}) => {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onToggle(!accepted)}
      activeOpacity={0.7}
    >
      <View style={[styles.checkbox, accepted && styles.checkboxChecked]}>
        {accepted && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
      </View>
      <Text style={styles.label}>
        I accept the Terms of Service, Privacy Policy, and Licensing Agreement
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 4,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  label: {
    flex: 1,
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
});

export default LegalAcceptanceCheckbox;


