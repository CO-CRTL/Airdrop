/**
 * Sign Button with Cursor Trail Effect
 * Reusable Sign button component with cursor trail effect across the platform
 * Cursor trail appears when button is pressed
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import ConfettiAnimation from './ConfettiAnimation';

interface SignButtonWithCursorTrailProps {
  onPress: () => Promise<boolean> | boolean | void;
  disabled?: boolean;
  loading?: boolean;
  text?: string;
  showConfetti?: boolean;
  onSignSuccess?: () => void;
}

interface CursorTrail {
  id: string;
  x: number;
  y: number;
  opacity: Animated.Value;
  scale: Animated.Value;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const SignButtonWithCursorTrail: React.FC<SignButtonWithCursorTrailProps> = ({
  onPress,
  disabled = false,
  loading = false,
  text = 'Sign Active',
  showConfetti = true,
  onSignSuccess,
}) => {
  const { theme } = useTheme();
  const [cursorTrails, setCursorTrails] = useState<CursorTrail[]>([]);
  const [showConfettiAnimation, setShowConfettiAnimation] = useState(false);
  const buttonRef = useRef<View>(null);
  const [buttonPosition, setButtonPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const trailIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Measure button position
    if (buttonRef.current) {
      buttonRef.current.measure((x, y, width, height, pageX, pageY) => {
        setButtonPosition({
          x: pageX + width / 2,
          y: pageY + height / 2,
          width,
          height,
        });
      });
    }
  }, []);

  const createCursorTrail = () => {
    const cursorId = `cursor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const opacity = new Animated.Value(1);
    const scale = new Animated.Value(0.5);

    // Random offset around button center (lagging effect)
    const offsetX = (Math.random() - 0.5) * 40;
    const offsetY = (Math.random() - 0.5) * 40;

    const newCursor: CursorTrail = {
      id: cursorId,
      x: buttonPosition.x + offsetX,
      y: buttonPosition.y + offsetY,
      opacity,
      scale,
    };

    setCursorTrails(prev => [...prev, newCursor]);

    // Animate cursor appearance
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    // Remove cursor after 1 second
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 0.3,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setCursorTrails(prev => prev.filter(c => c.id !== cursorId));
      });
    }, 1000);
  };

  const handlePressIn = () => {
    // Start spamming cursors when button is pressed
    if (trailIntervalRef.current) {
      clearInterval(trailIntervalRef.current);
    }

    // Create initial cursor
    createCursorTrail();

    // Spam cursors every 100ms (lagging fashion)
    trailIntervalRef.current = setInterval(() => {
      createCursorTrail();
    }, 100);
  };

  const handlePressOut = () => {
    // Stop spamming cursors
    if (trailIntervalRef.current) {
      clearInterval(trailIntervalRef.current);
      trailIntervalRef.current = null;
    }
  };

  const handlePress = async () => {
    // Stop cursor trail
    if (trailIntervalRef.current) {
      clearInterval(trailIntervalRef.current);
      trailIntervalRef.current = null;
    }

    // Call the onPress handler and check if it was successful
    const result = await onPress();
    const success = result === true || result === undefined; // undefined means no explicit return (assume success)

    // Show confetti if sign was successful
    if (showConfetti && success) {
      setShowConfettiAnimation(true);
      setTimeout(() => {
        setShowConfettiAnimation(false);
        onSignSuccess?.();
      }, 3000);
    }
  };

  useEffect(() => {
    return () => {
      if (trailIntervalRef.current) {
        clearInterval(trailIntervalRef.current);
      }
    };
  }, []);

  return (
    <>
      {/* Confetti Animation - Full Screen Overlay */}
      {showConfetti && (
        <ConfettiAnimation
          visible={showConfettiAnimation}
          duration={3000}
          onComplete={() => setShowConfettiAnimation(false)}
        />
      )}

      <View style={styles.container}>
        {/* Cursor Trails Overlay */}
        {cursorTrails.map(cursor => (
          <Animated.View
            key={cursor.id}
            style={[
              styles.cursorTrail,
              {
                left: cursor.x - 10,
                top: cursor.y - 10,
                opacity: cursor.opacity,
                transform: [{ scale: cursor.scale }],
              },
            ]}
            pointerEvents="none"
          >
            <Ionicons name="hand-left" size={20} color={theme.colors.primary} />
          </Animated.View>
        ))}

        {/* Sign Button */}
        <TouchableOpacity
        ref={buttonRef}
        style={[
          styles.signButton,
          {
            backgroundColor: disabled || loading ? theme.colors.card : theme.colors.primary,
            opacity: disabled || loading ? 0.6 : 1,
          },
        ]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Animated.View
              style={[
                styles.loadingSpinner,
                {
                  borderColor: theme.colors.primary,
                  borderTopColor: 'transparent',
                },
              ]}
            />
            <Text style={[styles.buttonText, { color: theme.colors.text }]}>
              Signing...
            </Text>
          </View>
        ) : (
          <>
            <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
            <Text style={styles.buttonText}>{text}</Text>
          </>
        )}
      </TouchableOpacity>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  cursorTrail: {
    position: 'absolute',
    width: 20,
    height: 20,
    zIndex: 9999,
    pointerEvents: 'none',
  },
  signButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
    minWidth: 200,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  loadingSpinner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
  },
});

export default SignButtonWithCursorTrail;

