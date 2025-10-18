import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface ContentDonationIndicatorProps {
  donationCount: number;
  totalDonated: number;
  currency: string;
  onPress?: () => void;
  size?: 'small' | 'medium' | 'large';
}

const ContentDonationIndicator: React.FC<ContentDonationIndicatorProps> = ({
  donationCount,
  totalDonated,
  currency,
  onPress,
  size = 'medium'
}) => {
  const { theme } = useTheme();

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: styles.smallContainer,
          icon: 16,
          text: styles.smallText,
          amount: styles.smallAmount
        };
      case 'large':
        return {
          container: styles.largeContainer,
          icon: 24,
          text: styles.largeText,
          amount: styles.largeAmount
        };
      default:
        return {
          container: styles.mediumContainer,
          icon: 20,
          text: styles.mediumText,
          amount: styles.mediumAmount
        };
    }
  };

  const sizeStyles = getSizeStyles();

  const formatAmount = (amount: number) => {
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M`;
    } else if (amount >= 1000) {
      return `${(amount / 1000).toFixed(1)}K`;
    } else {
      return amount.toFixed(2);
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        sizeStyles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border
        }
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.iconContainer}>
        <Ionicons
          name="dollar"
          size={sizeStyles.icon}
          color="#FFD700"
        />
      </View>
      
      <View style={styles.textContainer}>
        <Text style={[styles.donationCount, sizeStyles.text, { color: theme.colors.text }]}>
          {donationCount} donation{donationCount !== 1 ? 's' : ''}
        </Text>
        <Text style={[styles.totalAmount, sizeStyles.amount, { color: theme.colors.primary }]}>
          {formatAmount(totalDonated)} {currency}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  smallContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  mediumContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  largeContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconContainer: {
    marginRight: 8,
  },
  textContainer: {
    flex: 1,
  },
  donationCount: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  smallText: {
    fontSize: 10,
  },
  mediumText: {
    fontSize: 12,
  },
  largeText: {
    fontSize: 14,
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  smallAmount: {
    fontSize: 12,
  },
  mediumAmount: {
    fontSize: 14,
  },
  largeAmount: {
    fontSize: 16,
  },
});

export default ContentDonationIndicator;
