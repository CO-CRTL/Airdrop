/**
 * Queue Visualization with Magic Wand Sparkle Effect
 * Visualizes the queue like a magic wand sparkle effect
 * Cursors stay for 1 second
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface QueueSparkleVisualizationProps {
  queuePosition?: number;
  totalInQueue?: number;
  isActive?: boolean;
}

interface Sparkle {
  id: string;
  x: number;
  y: number;
  opacity: Animated.Value;
  scale: Animated.Value;
  rotation: Animated.Value;
  delay: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const QueueSparkleVisualization: React.FC<QueueSparkleVisualizationProps> = ({
  queuePosition,
  totalInQueue = 0,
  isActive = false,
}) => {
  const { theme } = useTheme();
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);
  const sparkleIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive && totalInQueue > 0) {
      // Create sparkles continuously
      const createSparkle = () => {
        const sparkleId = `sparkle_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const opacity = new Animated.Value(0);
        const scale = new Animated.Value(0);
        const rotation = new Animated.Value(0);

        // Random position in queue visualization area
        const x = Math.random() * (SCREEN_WIDTH - 100) + 50;
        const y = Math.random() * 200 + 100;
        const delay = Math.random() * 200;

        const newSparkle: Sparkle = {
          id: sparkleId,
          x,
          y,
          opacity,
          scale,
          rotation,
          delay,
        };

        setSparkles(prev => [...prev, newSparkle]);

        // Animate sparkle appearance (magic wand effect)
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(opacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.spring(scale, {
              toValue: 1,
              tension: 50,
              friction: 7,
              useNativeDriver: true,
            }),
            Animated.timing(rotation, {
              toValue: 1,
              duration: 500,
              useNativeDriver: true,
            }),
          ]),
        ]).start();

        // Remove sparkle after 1 second
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(opacity, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(scale, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]).start(() => {
            setSparkles(prev => prev.filter(s => s.id !== sparkleId));
          });
        }, 1000);
      };

      // Create sparkles every 150ms
      sparkleIntervalRef.current = setInterval(() => {
        createSparkle();
      }, 150);
    } else {
      // Clear sparkles when inactive
      if (sparkleIntervalRef.current) {
        clearInterval(sparkleIntervalRef.current);
        sparkleIntervalRef.current = null;
      }
      setSparkles([]);
    }

    return () => {
      if (sparkleIntervalRef.current) {
        clearInterval(sparkleIntervalRef.current);
      }
    };
  }, [isActive, totalInQueue]);

  const rotationInterpolate = (rotation: Animated.Value) => {
    return rotation.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });
  };

  return (
    <View style={styles.container}>
      {/* Queue Info */}
      <View style={[styles.queueInfo, { backgroundColor: theme.colors.card }]}>
        <Ionicons name="sparkles" size={24} color={theme.colors.primary} />
        <View style={styles.queueTextContainer}>
          <Text style={[styles.queueLabel, { color: theme.colors.textSecondary }]}>
            Queue Position
          </Text>
          <Text style={[styles.queueValue, { color: theme.colors.primary }]}>
            {queuePosition !== undefined ? `#${queuePosition}` : 'N/A'}
          </Text>
          {totalInQueue > 0 && (
            <Text style={[styles.queueTotal, { color: theme.colors.textSecondary }]}>
              of {totalInQueue} total
            </Text>
          )}
        </View>
      </View>

      {/* Sparkle Effects Overlay */}
      <View style={styles.sparkleContainer} pointerEvents="none">
        {sparkles.map(sparkle => (
          <Animated.View
            key={sparkle.id}
            style={[
              styles.sparkle,
              {
                left: sparkle.x,
                top: sparkle.y,
                opacity: sparkle.opacity,
                transform: [
                  { scale: sparkle.scale },
                  { rotate: rotationInterpolate(sparkle.rotation) },
                ],
              },
            ]}
          >
            <Ionicons name="sparkles" size={16} color="#FFD700" />
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    minHeight: 200,
  },
  queueInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 16,
  },
  queueTextContainer: {
    flex: 1,
  },
  queueLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  queueValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  queueTotal: {
    fontSize: 12,
    marginTop: 2,
  },
  sparkleContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  sparkle: {
    position: 'absolute',
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default QueueSparkleVisualization;

