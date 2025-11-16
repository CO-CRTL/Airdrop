import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Platform, Animated, Easing } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface RainbowOverlayProps {
  speed?: number; // Animation speed multiplier
}

const RainbowOverlay: React.FC<RainbowOverlayProps> = ({ speed = 1 }) => {
  const { theme } = useTheme();
  const animatedValue = useRef(new Animated.Value(0)).current;
  const [currentColors, setCurrentColors] = useState<string[]>([
    '#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'
  ]);

  // Rainbow color palette
  const rainbowColors = [
    ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'], // Red to Violet
    ['#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3', '#FF0000'], // Orange to Red
    ['#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3', '#FF0000', '#FF7F00'], // Yellow to Orange
    ['#00FF00', '#0000FF', '#4B0082', '#9400D3', '#FF0000', '#FF7F00', '#FFFF00'], // Green to Yellow
    ['#0000FF', '#4B0082', '#9400D3', '#FF0000', '#FF7F00', '#FFFF00', '#00FF00'], // Blue to Green
    ['#4B0082', '#9400D3', '#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF'], // Indigo to Blue
    ['#9400D3', '#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082'], // Violet to Indigo
  ];

  useEffect(() => {
    // Rotate through color palettes
    const colorInterval = setInterval(() => {
      setCurrentColors((prev) => {
        const currentIndex = rainbowColors.findIndex(
          (palette) => JSON.stringify(palette) === JSON.stringify(prev)
        );
        const nextIndex = (currentIndex + 1) % rainbowColors.length;
        return rainbowColors[nextIndex];
      });
    }, 2000 / speed); // Change colors every 2 seconds (adjusted by speed)

    return () => clearInterval(colorInterval);
  }, [speed]);

  useEffect(() => {
    // Continuous animation
    const animation = Animated.loop(
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 2000 / speed,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    animation.start();

    return () => animation.stop();
  }, [animatedValue, speed]);

  // Only render on iOS
  if (Platform.OS !== 'ios') {
    return null;
  }

  const rotate = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const translateX = animatedValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 50, 0],
  });

  // Convert hex colors to rgba with opacity
  const colorsWithOpacity = currentColors.map((color, index) => {
    // Extract RGB from hex
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    // Varying opacity for depth
    const opacity = 0.1 + (index % 3) * 0.05;
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              { rotate },
              { translateX },
            ],
          },
        ]}
      >
        {/* Rainbow gradient effect using multiple colored layers */}
        {colorsWithOpacity.map((color, index) => (
          <View
            key={index}
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: color,
                opacity: (index + 1) / colorsWithOpacity.length * 0.3,
              },
            ]}
          />
        ))}
      </Animated.View>

      {/* Additional rotating layer for depth */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              { rotate: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: ['360deg', '0deg'],
              })},
            ],
          },
        ]}
      >
        {[...colorsWithOpacity].reverse().map((color, index) => (
          <View
            key={`reverse-${index}`}
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: color,
                opacity: (index + 1) / colorsWithOpacity.length * 0.2,
              },
            ]}
          />
        ))}
      </Animated.View>

      {/* Pulsing effect */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: animatedValue.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0.2, 0.4, 0.2],
            }),
          },
        ]}
      >
        {currentColors.map((color, index) => {
          const r = parseInt(color.slice(1, 3), 16);
          const g = parseInt(color.slice(3, 5), 16);
          const b = parseInt(color.slice(5, 7), 16);
          return (
            <View
              key={`pulse-${index}`}
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: `rgba(${r}, ${g}, ${b}, 0.15)`,
                  opacity: (index % 3) * 0.1 + 0.1,
                },
              ]}
            />
          );
        })}
      </Animated.View>
    </View>
  );
};

export default RainbowOverlay;

