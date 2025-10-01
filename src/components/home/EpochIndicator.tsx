import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useEpoch } from '../../context/EpochContext';

interface EpochIndicatorProps {
  isAuthenticated: boolean;
  onPress: () => void;
}

const EpochIndicator: React.FC<EpochIndicatorProps> = ({ isAuthenticated, onPress }) => {
  const { epochData, progress } = useEpoch();

  return (
    <TouchableOpacity onPress={onPress} style={styles.button}>
      <Text style={styles.buttonText}>
        {isAuthenticated ? `Epoch ${epochData?.epoch ?? '-'}` : 'Login'}
      </Text>
      {isAuthenticated && (
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#3154A5',
    borderRadius: 6,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  progressBar: {
    marginTop: 4,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
  },
  progressFill: {
    height: 3,
    backgroundColor: '#fff',
  },
});

export default EpochIndicator;
