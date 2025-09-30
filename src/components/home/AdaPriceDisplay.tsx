import React from 'react';
import { Text, StyleSheet } from 'react-native';

interface AdaPriceDisplayProps {
  price: number;
}

const AdaPriceDisplay: React.FC<AdaPriceDisplayProps> = ({ price }) => {
  return <Text style={styles.adaPrice}>₳${price.toFixed(2)}</Text>;
};

const styles = StyleSheet.create({
  adaPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});

export default AdaPriceDisplay;
