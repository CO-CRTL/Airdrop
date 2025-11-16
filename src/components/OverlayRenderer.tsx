import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import LiquidGlassOverlay from './overlays/LiquidGlassOverlay';
import RainbowOverlay from './overlays/RainbowOverlay';

/**
 * OverlayRenderer - Renders overlay effects on top of the app
 * Only renders on iOS devices as per requirements
 */
const OverlayRenderer: React.FC = () => {
  const { overlaySettings } = useTheme();

  // Only render on iOS
  if (Platform.OS !== 'ios') {
    return null;
  }

  // Don't render if overlay is disabled or set to none
  if (!overlaySettings.enabled || overlaySettings.type === 'none') {
    return null;
  }

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          zIndex: 1000 + overlaySettings.stackPosition, // Higher z-index based on stack position
          pointerEvents: 'none', // Allow touches to pass through
        },
      ]}
    >
      {overlaySettings.type === 'liquid' && (
        <LiquidGlassOverlay
          colorPalette={overlaySettings.colorPalette}
          customColors={overlaySettings.customColors}
        />
      )}
      {overlaySettings.type === 'rainbow' && (
        <RainbowOverlay speed={1} />
      )}
    </View>
  );
};

export default OverlayRenderer;

