import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AutoSignOutService from '../services/AutoSignOutService';

interface TimeoutOverlayProps {
  visible: boolean;
  onStayLoggedIn: () => void;
  onSignOut: () => void;
}

const WARNING_DURATION = 20; // 20 seconds

export default function TimeoutOverlay({ visible, onStayLoggedIn, onSignOut }: TimeoutOverlayProps) {
  const [timeRemaining, setTimeRemaining] = useState(WARNING_DURATION);
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    if (!visible) {
      setTimeRemaining(WARNING_DURATION);
      return;
    }

    // Pulse animation
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    // Countdown timer
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          pulse.stop();
          onSignOut();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      pulse.stop();
    };
  }, [visible, onSignOut]);

  const handleStayLoggedIn = () => {
    onStayLoggedIn();
  };

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <Animated.View style={[styles.container, { transform: [{ scale: pulseAnim }] }]}>
        <View style={styles.iconContainer}>
          <Ionicons name="time-outline" size={64} color="#FF6B6B" />
        </View>
        
        <Text style={styles.title}>Time Out</Text>
        
        <View style={styles.timerContainer}>
          <Text style={styles.timerText}>{timeRemaining}</Text>
          <Text style={styles.timerLabel}>seconds</Text>
        </View>
        
        <Text style={styles.message}>
          Your session will expire due to inactivity.
        </Text>
        <Text style={styles.hintMessage}>
          You can increase the logout timer in Settings to stay logged in longer.
        </Text>
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.stayButton]}
            onPress={handleStayLoggedIn}
          >
            <Ionicons name="refresh" size={20} color="#FFF" />
            <Text style={styles.stayButtonText}>Stay Logged In</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.button, styles.signOutButton]}
            onPress={onSignOut}
          >
            <Ionicons name="log-out" size={20} color="#FFF" />
            <Text style={styles.signOutButtonText}>Sign Out Now</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  container: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 32,
    width: width * 0.85,
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  iconContainer: {
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 24,
    textAlign: 'center',
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  timerText: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#FF6B6B',
    lineHeight: 84,
  },
  timerLabel: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  stayButton: {
    backgroundColor: '#4ECDC4',
  },
  signOutButton: {
    backgroundColor: '#FF6B6B',
  },
  stayButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  signOutButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  hintMessage: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
});

