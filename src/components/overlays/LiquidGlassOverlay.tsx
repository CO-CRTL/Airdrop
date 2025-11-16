import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Platform, Animated, Easing } from 'react-native';
import { useTheme, OverlayColorPalette } from '../../context/ThemeContext';

interface LiquidGlassOverlayProps {
  colorPalette: OverlayColorPalette;
  customColors?: string[];
}

const LiquidGlassOverlay: React.FC<LiquidGlassOverlayProps> = ({ 
  colorPalette, 
  customColors 
}) => {
  const { theme, themeMode } = useTheme();
  const animatedValue = useRef(new Animated.Value(0)).current;

  // Get colors based on palette
  const getColors = (): string[] => {
    if (colorPalette === 'custom' && customColors && customColors.length > 0) {
      return customColors;
    }

    switch (colorPalette) {
      case 'blue':
        return ['rgba(59, 130, 246, 0.15)', 'rgba(96, 165, 250, 0.1)', 'rgba(147, 197, 253, 0.08)'];
      case 'purple':
        return ['rgba(139, 92, 246, 0.15)', 'rgba(167, 139, 250, 0.1)', 'rgba(196, 181, 253, 0.08)'];
      case 'green':
        return ['rgba(16, 185, 129, 0.15)', 'rgba(52, 211, 153, 0.1)', 'rgba(110, 231, 183, 0.08)'];
      default:
        return ['rgba(59, 130, 246, 0.15)', 'rgba(96, 165, 250, 0.1)', 'rgba(147, 197, 253, 0.08)'];
    }
  };

  const colors = getColors();

  useEffect(() => {
    // Create smooth liquid animation
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();

    return () => animation.stop();
  }, [animatedValue]);

  // Only render on iOS
  if (Platform.OS !== 'ios') {
    return null;
  }

  const translateY = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 20],
  });

  const opacity = animatedValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.3, 0.5, 0.3],
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        {/* Gradient effect using multiple layers */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[0] }]} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[1], opacity: 0.7 }]} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[2], opacity: 0.5 }]} />
      </Animated.View>
      
      {/* Additional glass effect layers */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: animatedValue.interpolate({
              inputRange: [0, 1],
              outputRange: [0.2, 0.4],
            }),
          },
        ]}
      >
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[1] }]} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[0], opacity: 0.6 }]} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[2], opacity: 0.4 }]} />
      </Animated.View>

      {/* Glass reflection effect */}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            opacity: 0.3,
          },
        ]}
      />
    </View>
  );
};

export default LiquidGlassOverlay;

