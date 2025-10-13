import React, { memo, useMemo, useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PerformanceOptimizationService from '../services/PerformanceOptimizationService';

interface OptimizedComponentProps {
  title: string;
  onPress?: () => void;
  children?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'small' | 'medium' | 'large';
  icon?: keyof typeof Ionicons.glyphMap;
  testID?: string;
}

const OptimizedComponent: React.FC<OptimizedComponentProps> = memo(({
  title,
  onPress,
  children,
  loading = false,
  disabled = false,
  variant = 'primary',
  size = 'medium',
  icon,
  testID
}) => {
  const [performanceMetrics, setPerformanceMetrics] = useState<any>(null);
  const [optimizationTips, setOptimizationTips] = useState<any[]>([]);

  // Memoize styles to prevent unnecessary re-renders
  const styles = useMemo(() => {
    const baseStyles = StyleSheet.create({
      container: {
        borderRadius: 8,
        paddingVertical: size === 'small' ? 8 : size === 'large' ? 16 : 12,
        paddingHorizontal: size === 'small' ? 12 : size === 'large' ? 20 : 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.6 : 1,
      },
      text: {
        fontSize: size === 'small' ? 14 : size === 'large' ? 18 : 16,
        fontWeight: '600',
        textAlign: 'center',
      },
      icon: {
        marginRight: 8,
      },
      loading: {
        marginRight: 8,
      }
    });

    // Variant-specific styles
    const variantStyles = {
      primary: {
        backgroundColor: '#3154A5',
        borderWidth: 0,
      },
      secondary: {
        backgroundColor: '#6B7280',
        borderWidth: 0,
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: '#3154A5',
      }
    };

    const textColors = {
      primary: '#FFFFFF',
      secondary: '#FFFFFF',
      outline: '#3154A5',
    };

    return {
      ...baseStyles,
      container: {
        ...baseStyles.container,
        ...variantStyles[variant],
      },
      text: {
        ...baseStyles.text,
        color: textColors[variant],
      }
    };
  }, [variant, size, disabled]);

  // Memoize the press handler
  const handlePress = useCallback(() => {
    if (!disabled && !loading && onPress) {
      onPress();
    }
  }, [disabled, loading, onPress]);

  // Load performance metrics and tips
  useEffect(() => {
    const loadPerformanceData = async () => {
      try {
        const performanceService = PerformanceOptimizationService.getInstance();
        const metrics = await performanceService.getMetrics();
        const tips = performanceService.getOptimizationTips();
        
        setPerformanceMetrics(metrics);
        setOptimizationTips(tips);
      } catch (error) {
        console.error('Error loading performance data:', error);
      }
    };

    loadPerformanceData();
  }, []);

  // Memoize the content to prevent unnecessary re-renders
  const content = useMemo(() => {
    if (loading) {
      return (
        <>
          <ActivityIndicator 
            size="small" 
            color={variant === 'outline' ? '#3154A5' : '#FFFFFF'} 
            style={styles.loading}
          />
          <Text style={styles.text}>Loading...</Text>
        </>
      );
    }

    return (
      <>
        {icon && (
          <Ionicons 
            name={icon} 
            size={size === 'small' ? 16 : size === 'large' ? 24 : 20} 
            color={variant === 'outline' ? '#3154A5' : '#FFFFFF'} 
            style={styles.icon}
          />
        )}
        <Text style={styles.text}>{title}</Text>
      </>
    );
  }, [loading, icon, title, variant, size, styles]);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handlePress}
      disabled={disabled || loading}
      testID={testID}
      activeOpacity={0.7}
    >
      {content}
      {children}
    </TouchableOpacity>
  );
});

OptimizedComponent.displayName = 'OptimizedComponent';

export default OptimizedComponent;