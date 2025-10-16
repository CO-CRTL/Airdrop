import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface InvestmentDisclaimerProps {
  compact?: boolean;
}

const InvestmentDisclaimer: React.FC<InvestmentDisclaimerProps> = ({ compact = false }) => {
  return (
    <View style={[styles.container, compact && styles.compact]}> 
      <View style={styles.header}>
        <Ionicons name="warning" size={20} color="#DC2626" />
        <Text style={styles.title}>Important Legal Notice</Text>
      </View>
      <Text style={styles.text}>
        <Text style={styles.bold}>NOT INVESTMENT ADVICE:</Text> This application does not provide investment, financial, or trading advice. All content is for educational and informational purposes only.
      </Text>
      <Text style={styles.text}>
        <Text style={styles.bold}>NO TRADING FACILITATION:</Text> We do not facilitate, execute, or recommend any trading activities. Any trading features are for simulation purposes only.
      </Text>
      <Text style={styles.text}>
        <Text style={styles.bold}>CONSULT PROFESSIONALS:</Text> Always consult qualified financial, legal, and tax professionals before making any investment decisions.
      </Text>
      <Text style={styles.text}>
        <Text style={styles.bold}>RISK WARNING:</Text> Cryptocurrency investments carry significant risk. Past performance does not guarantee future results. You may lose all invested capital.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
    borderRadius: 8,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 12,
  },
  compact: {
    marginHorizontal: 0,
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
    marginLeft: 8,
  },
  text: {
    fontSize: 12,
    color: '#7F1D1D',
    lineHeight: 18,
    marginBottom: 8,
  },
  bold: {
    fontWeight: '700',
  },
});

export default InvestmentDisclaimer;
