import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import Animated from 'react-native-reanimated';

interface OnlineIndicatorProps {
  showBonds: boolean;
  onlineBondsCount: number;
  totalBondsCount: number;
  onlineCount: number;
  pulseAnimation: Animated.Value;
}

const OnlineIndicator: React.FC<OnlineIndicatorProps> = ({
  showBonds,
  onlineBondsCount,
  totalBondsCount,
  onlineCount,
  pulseAnimation,
}) => {
  const getDisplayText = () => {
    if (showBonds) {
      return totalBondsCount > 0 
        ? `${onlineBondsCount}/${totalBondsCount} Bonds` 
        : 'No Bonds Yet';
    }
    return onlineCount > 0 ? `${onlineCount} Online` : 'Welcome to CO Chat';
  };

  return (
    <View style={styles.container}>
      <Animated.View 
        style={[
          styles.onlineDot,
          {
            transform: [{ scale: pulseAnimation }]
          }
        ]} 
      />
      <Text style={styles.onlineText}>
        {getDisplayText()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  onlineText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
});

export default OnlineIndicator;
