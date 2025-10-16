import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface TaxDisclaimerProps {
  compact?: boolean;
}

const TaxDisclaimer: React.FC<TaxDisclaimerProps> = ({ compact = false }) => {
  return (
    <View style={[styles.container, compact && styles.compact]}> 
      <Text style={styles.title}>Disclaimer</Text>
      <Text style={styles.text}>
        This app and its documentation do not provide legal, tax, accounting, or investment advice. Taxes vary by country and local jurisdiction. Always consult a qualified professional in your area. Donations, grants, dispenses, and crypto transactions may have reporting or tax implications for senders and recipients. PY refers to off-chain points; on-chain coins reside on Cardano.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F0FDF4',
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 12,
  },
  compact: {
    marginHorizontal: 0,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
    marginBottom: 4,
  },
  text: {
    fontSize: 12,
    color: '#065F46',
    lineHeight: 16,
  },
});

export default TaxDisclaimer;


