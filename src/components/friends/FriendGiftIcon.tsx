/**
 * Friend Gift Icon Component
 * Dynamic gift icon with color from palette
 */

import React, { useState, useEffect } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ColorPaletteService from '../../services/ColorPaletteService';
import { useInteractiveColors } from '../../hooks/useInteractiveColors';

interface FriendGiftIconProps {
  friendId: string;
}

const FriendGiftIcon: React.FC<FriendGiftIconProps> = ({ friendId }) => {
  const navigation = useNavigation();
  const { currentColor } = useInteractiveColors({
    colorProperty: 'gift',
    autoCycle: true,
    cycleSpeed: 3000,
  });

  const handlePress = () => {
    navigation.navigate('Wallet' as never, { 
      tab: 'display',
      recipientWallet: friendId
    } as never);
  };

  return (
    <TouchableOpacity
      style={styles.giftIcon}
      onPress={handlePress}
    >
      <Ionicons name="gift" size={20} color={currentColor} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  giftIcon: {
    padding: 4,
  },
});

export default FriendGiftIcon;

