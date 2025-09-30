import React from 'react';
import { Text, StyleSheet } from 'react-native';

interface COBalanceDisplayProps {
  balance: number;
}

const COBalanceDisplay: React.FC<COBalanceDisplayProps> = ({ balance }) => {
  return <Text style={styles.coBalance}>{balance.toFixed(2)} CO</Text>;
};

const styles = StyleSheet.create({
  coBalance: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default COBalanceDisplay;
