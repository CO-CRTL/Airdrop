/**
 * Confetti Animation Component
 * Displays confetti animation when triggered
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

interface ConfettiAnimationProps {
  visible: boolean;
  duration?: number;
  onComplete?: () => void;
}

interface ConfettiPiece {
  id: string;
  x: Animated.Value;
  y: Animated.Value;
  rotation: Animated.Value;
  opacity: Animated.Value;
  color: string;
  size: number;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CONFETTI_COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'];

const ConfettiAnimation: React.FC<ConfettiAnimationProps> = ({
  visible,
  duration = 3000,
  onComplete,
}) => {
  const { theme } = useTheme();
  const [confettiPieces, setConfettiPieces] = React.useState<ConfettiPiece[]>([]);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (visible) {
      // Create confetti pieces
      const pieces: ConfettiPiece[] = [];
      for (let i = 0; i < 50; i++) {
        pieces.push({
          id: `confetti_${i}_${Date.now()}`,
          x: new Animated.Value(SCREEN_WIDTH / 2),
          y: new Animated.Value(SCREEN_HEIGHT / 2),
          rotation: new Animated.Value(0),
          opacity: new Animated.Value(1),
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          size: Math.random() * 10 + 8,
        });
      }
      setConfettiPieces(pieces);

      // Animate confetti
      const animations = pieces.map(piece => {
        const randomX = (Math.random() - 0.5) * SCREEN_WIDTH * 1.5;
        const randomY = (Math.random() - 0.5) * SCREEN_HEIGHT * 1.5;
        const randomRotation = Math.random() * 720;

        return Animated.parallel([
          Animated.timing(piece.x, {
            toValue: SCREEN_WIDTH / 2 + randomX,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(piece.y, {
            toValue: SCREEN_HEIGHT / 2 + randomY,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(piece.rotation, {
            toValue: randomRotation,
            duration,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.delay(duration * 0.7),
            Animated.timing(piece.opacity, {
              toValue: 0,
              duration: duration * 0.3,
              useNativeDriver: true,
            }),
          ]),
        ]);
      });

      animationRef.current = Animated.parallel(animations);
      animationRef.current.start(() => {
        setConfettiPieces([]);
        onComplete?.();
      });
    } else {
      setConfettiPieces([]);
      if (animationRef.current) {
        animationRef.current.stop();
      }
    }

    return () => {
      if (animationRef.current) {
        animationRef.current.stop();
      }
    };
  }, [visible, duration, onComplete]);

  if (!visible || confettiPieces.length === 0) {
    return null;
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {confettiPieces.map(piece => {
        const rotationInterpolate = piece.rotation.interpolate({
          inputRange: [0, 360],
          outputRange: ['0deg', '360deg'],
        });

        return (
          <Animated.View
            key={piece.id}
            style={[
              styles.confettiPiece,
              {
                width: piece.size,
                height: piece.size,
                backgroundColor: piece.color,
                left: piece.x,
                top: piece.y,
                opacity: piece.opacity,
                transform: [{ rotate: rotationInterpolate }],
              },
            ]}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  confettiPiece: {
    position: 'absolute',
    borderRadius: 2,
  },
});

export default ConfettiAnimation;

