import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MiningVerificationToggleProps {
  verificationMethod: 'online' | 'onchain';
  onToggle: (method: 'online' | 'onchain') => void;
  size?: 'small' | 'medium' | 'large';
}

const MiningVerificationToggle: React.FC<MiningVerificationToggleProps> = ({
  verificationMethod,
  onToggle,
  size = 'medium',
}) => {
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: styles.smallContainer,
          option: styles.smallOption,
          text: styles.smallText,
          icon: 12,
        };
      case 'medium':
        return {
          container: styles.mediumContainer,
          option: styles.mediumOption,
          text: styles.mediumText,
          icon: 14,
        };
      case 'large':
        return {
          container: styles.largeContainer,
          option: styles.largeOption,
          text: styles.largeText,
          icon: 16,
        };
      default:
        return {
          container: styles.mediumContainer,
          option: styles.mediumOption,
          text: styles.mediumText,
          icon: 14,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  return (
    <View style={[styles.container, sizeStyles.container]}>
      <TouchableOpacity
        style={[
          styles.option,
          sizeStyles.option,
          verificationMethod === 'online' && styles.optionActive
        ]}
        onPress={() => onToggle('online')}
      >
        <Ionicons 
          name="wifi-outline" 
          size={sizeStyles.icon} 
          color={verificationMethod === 'online' ? '#FFFFFF' : '#6B7280'} 
        />
        <Text style={[
          styles.text,
          sizeStyles.text,
          verificationMethod === 'online' && styles.textActive
        ]}>
          Online
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[
          styles.option,
          sizeStyles.option,
          verificationMethod === 'onchain' && styles.optionActive
        ]}
        onPress={() => onToggle('onchain')}
      >
        <Ionicons 
          name="diamond-outline" 
          size={sizeStyles.icon} 
          color={verificationMethod === 'onchain' ? '#FFFFFF' : '#6B7280'} 
        />
        <Text style={[
          styles.text,
          sizeStyles.text,
          verificationMethod === 'onchain' && styles.textActive
        ]}>
          On-Chain
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 2,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flex: 1,
    justifyContent: 'center',
  },
  optionActive: {
    backgroundColor: '#8B5CF6',
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 4,
  },
  textActive: {
    color: '#FFFFFF',
  },
  // Small size
  smallContainer: {
    padding: 1,
  },
  smallOption: {
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  smallText: {
    fontSize: 10,
  },
  // Medium size
  mediumContainer: {
    padding: 2,
  },
  mediumOption: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  mediumText: {
    fontSize: 12,
  },
  // Large size
  largeContainer: {
    padding: 3,
  },
  largeOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  largeText: {
    fontSize: 14,
  },
});

export default MiningVerificationToggle;
