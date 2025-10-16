import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface EducationalLabelProps {
  compact?: boolean;
  showIcon?: boolean;
}

const EducationalLabel: React.FC<EducationalLabelProps> = ({ 
  compact = false, 
  showIcon = true 
}) => {
  return (
    <View style={[styles.container, compact && styles.compact]}>
      {showIcon && (
        <Ionicons name="school" size={16} color="#059669" />
      )}
      <Text style={styles.text}>
        Educational & Informational Only
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginVertical: 4,
  },
  compact: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
    marginLeft: 4,
  },
});

export default EducationalLabel;
