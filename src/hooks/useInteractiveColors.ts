/**
 * Interactive Colors Hook
 * Provides dynamic color system for components
 * Changes button colors on the go based on selected palette
 */

import { useState, useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import ColorPaletteService from '../services/ColorPaletteService';

interface UseInteractiveColorsOptions {
  pageId?: string;
  componentId?: string;
  colorProperty?: 'primary' | 'secondary' | 'accent' | 'button' | 'gift';
  autoCycle?: boolean;
  cycleSpeed?: number;
}

export const useInteractiveColors = (options: UseInteractiveColorsOptions = {}) => {
  const {
    pageId,
    componentId,
    colorProperty = 'button',
    autoCycle = false,
    cycleSpeed = 2000,
  } = options;

  const [currentColor, setCurrentColor] = useState<string>('#3154A5');
  const [palette, setPalette] = useState<any>(null);
  const colorIndex = useRef(0);
  const cycleInterval = useRef<NodeJS.Timeout | null>(null);
  const animatedValue = useRef(new Animated.Value(0)).current;

  const colorPaletteService = ColorPaletteService.getInstance();

  useEffect(() => {
    loadColor();
    
    if (autoCycle && (palette?.mode === 'rainbow' || palette?.mode === 'interactive')) {
      startColorCycle();
    }

    return () => {
      if (cycleInterval.current) {
        clearInterval(cycleInterval.current);
      }
    };
  }, [pageId, componentId, colorProperty, autoCycle, palette?.mode]);

  const loadColor = async () => {
    try {
      const activePalette = await colorPaletteService.getActivePalette(pageId);
      setPalette(activePalette);

      if (activePalette.mode === 'rainbow' || activePalette.mode === 'interactive') {
        const colors = activePalette.buttonColors.length > 0 
          ? activePalette.buttonColors 
          : colorPaletteService.getRainbowColors();
        
        if (colors.length > 0) {
          setCurrentColor(colors[0]);
        }
      } else {
        const color = await colorPaletteService.getComponentColor(
          componentId || 'default',
          colorProperty,
          pageId
        );
        setCurrentColor(color);
      }
    } catch (error) {
      console.error('Error loading color:', error);
    }
  };

  const startColorCycle = () => {
    if (!palette) return;

    const colors = palette.buttonColors.length > 0 
      ? palette.buttonColors 
      : colorPaletteService.getRainbowColors();

    if (colors.length <= 1) return;

    cycleInterval.current = setInterval(() => {
      colorIndex.current = (colorIndex.current + 1) % colors.length;
      
      Animated.timing(animatedValue, {
        toValue: colorIndex.current,
        duration: cycleSpeed,
        useNativeDriver: false,
      }).start();

      setCurrentColor(colors[colorIndex.current]);
    }, cycleSpeed);
  };

  const getNextColor = (): string => {
    if (!palette) return currentColor;

    const colors = palette.buttonColors.length > 0 
      ? palette.buttonColors 
      : colorPaletteService.getRainbowColors();

    if (colors.length <= 1) return currentColor;

    colorIndex.current = (colorIndex.current + 1) % colors.length;
    const nextColor = colors[colorIndex.current];
    setCurrentColor(nextColor);
    return nextColor;
  };

  const getColorForIndex = (index: number): string => {
    if (!palette) return currentColor;

    const colors = palette.buttonColors.length > 0 
      ? palette.buttonColors 
      : colorPaletteService.getRainbowColors();

    return colors[index % colors.length];
  };

  return {
    currentColor,
    palette,
    getNextColor,
    getColorForIndex,
    animatedValue,
  };
};

