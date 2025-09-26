import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { openURL } from 'expo-linking';

interface NftIndicatorProps {
  nftData?: any;
  walletAddress?: string;
  size?: 'small' | 'medium' | 'large';
  onPress?: () => void;
}

const NftIndicator: React.FC<NftIndicatorProps> = (props) => {
  const {
    nftData = null,
    walletAddress = '',
    size = 'small',
    onPress,
  } = props;
  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }

    if (nftData?.unit && walletAddress) {
      // Open the specific NFT on pool.pm
      const poolPmUrl = `https://pool.pm/${walletAddress}/${nftData.unit}`;
      openURL(poolPmUrl).catch((err) => {
        console.error('Failed to open pool.pm:', err);
        Alert.alert('Error', 'Failed to open pool.pm. Please check your internet connection.');
      });
    } else if (walletAddress) {
      // Open the wallet on pool.pm
      const poolPmUrl = `https://pool.pm/${walletAddress}`;
      openURL(poolPmUrl).catch((err) => {
        console.error('Failed to open pool.pm:', err);
        Alert.alert('Error', 'Failed to open pool.pm. Please check your internet connection.');
      });
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: styles.smallContainer,
          text: styles.smallText,
          icon: 12,
        };
      case 'medium':
        return {
          container: styles.mediumContainer,
          text: styles.mediumText,
          icon: 14,
        };
      case 'large':
        return {
          container: styles.largeContainer,
          text: styles.largeText,
          icon: 16,
        };
      default:
        return {
          container: styles.smallContainer,
          text: styles.smallText,
          icon: 12,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  return (
    <TouchableOpacity
      style={[styles.container, sizeStyles.container]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Ionicons name="diamond" size={sizeStyles.icon} color="#8B5CF6" />
      <Text style={[styles.text, sizeStyles.text]}>NFT</Text>
      <Ionicons name="open-outline" size={sizeStyles.icon - 2} color="#8B5CF6" />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  text: {
    color: '#8B5CF6',
    fontWeight: '600',
    marginLeft: 2,
    marginRight: 2,
  },
  // Small size
  smallContainer: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 6,
  },
  smallText: {
    fontSize: 8,
  },
  // Medium size
  mediumContainer: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  mediumText: {
    fontSize: 10,
  },
  // Large size
  largeContainer: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  largeText: {
    fontSize: 12,
  },
});

export default NftIndicator;
