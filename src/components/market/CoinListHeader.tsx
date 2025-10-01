import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const CoinListHeader: React.FC = () => {
  return (
    <View style={styles.container}>
      <View style={styles.leftSection}>
        <Text style={styles.headerText}># Coin</Text>
      </View>
      <View style={styles.priceSection}>
        <Text style={styles.headerText}>Price</Text>
      </View>
      <View style={styles.changeSection}>
        <Text style={styles.headerText}>1h</Text>
      </View>
      <View style={styles.changeSection}>
        <Text style={styles.headerText}>1W</Text>
      </View>
      <View style={styles.changeSection}>
        <Text style={styles.headerText}>7d</Text>
      </View>
      <View style={styles.volumeSection}>
        <Text style={styles.headerText}>24h Volume</Text>
      </View>
      <View style={styles.marketCapSection}>
        <Text style={styles.headerText}>Market Cap</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  leftSection: {
    flex: 2,
    minWidth: 180,
  },
  priceSection: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 90,
  },
  changeSection: {
    flex: 0.8,
    alignItems: 'flex-end',
    minWidth: 70,
  },
  volumeSection: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 100,
  },
  marketCapSection: {
    flex: 1,
    alignItems: 'flex-end',
    minWidth: 120,
  },
  headerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
  },
});

export default CoinListHeader;

