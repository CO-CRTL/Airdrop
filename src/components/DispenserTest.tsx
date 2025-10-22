import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import FairAirdropSystemTest from './FairAirdropSystemTest';

const DispenserTest: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fair Airdrop System</Text>
      <Text style={styles.subtitle}>100% On-Chain • Fair Distribution</Text>
      <FairAirdropSystemTest />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
});

export default DispenserTest;

