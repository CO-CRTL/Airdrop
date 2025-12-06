/**
 * Tutorial Guide Component
 * 
 * Shows step-by-step tutorial guide with timer and exit button
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import TutorialService from '../../services/TutorialService';
import { useAuth } from '../../context/UnifiedAuthContext';
import CloudSaveService from '../../services/CloudSaveService';

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  icon: string;
  highlight?: string; // Element to highlight
}

interface TutorialGuideProps {
  visible: boolean;
  onClose: () => void;
  page: string;
  steps: TutorialStep[];
}

const TutorialGuide: React.FC<TutorialGuideProps> = ({
  visible,
  onClose,
  page,
  steps,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [remainingTime, setRemainingTime] = useState(60 * 60 * 1000); // 60 minutes in ms
  const [isExiting, setIsExiting] = useState(false);
  const [cloudSaveEnabled, setCloudSaveEnabled] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const tutorialService = TutorialService.getInstance();
  const cloudSaveService = CloudSaveService.getInstance();

  // Check cloud save status and timer effect
  useEffect(() => {
    if (!visible || !user?.userId) return;

    const checkCloudSave = async () => {
      const enabled = await cloudSaveService.isCloudSaveEnabled(user.userId);
      setCloudSaveEnabled(enabled);
    };

    checkCloudSave();
    const cloudSaveInterval = setInterval(checkCloudSave, 2000); // Check every 2 seconds

    // Only update timer if cloud save is not enabled
    const updateTimer = async () => {
      const enabled = await cloudSaveService.isCloudSaveEnabled(user.userId);
      if (!enabled) {
        const remaining = await tutorialService.getRemainingTutorialTime(user.userId);
        setRemainingTime(remaining);
      }
    };

    updateTimer();
    const timerInterval = setInterval(updateTimer, 1000);

    return () => {
      clearInterval(cloudSaveInterval);
      clearInterval(timerInterval);
    };
  }, [visible, user?.userId]);

  // Pulse animation for exit button
  useEffect(() => {
    if (!visible) return;

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );

    pulseAnimation.start();

    return () => pulseAnimation.stop();
  }, [visible]);

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = async () => {
    if (user?.userId) {
      await tutorialService.completeTutorial(user.userId);
    }
    onClose();
  };

  const handleExit = async () => {
    setIsExiting(true);
    if (user?.userId) {
      await tutorialService.completeTutorial(user.userId);
    }
    onClose();
  };

  if (!visible || steps.length === 0) return null;

  const currentStepData = steps[currentStep];
  const circleColor = theme.colors.primary;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleExit}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={handleSkip}
      >
        {/* Exit button with flashing circle - positioned 60px from header */}
        <View style={styles.exitButtonContainer}>
          <Animated.View
            style={[
              styles.pulseCircle,
              {
                backgroundColor: circleColor + '40',
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <TouchableOpacity
            onPress={handleExit}
            style={[styles.exitButton, { backgroundColor: theme.colors.surface }]}
          >
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Tutorial Content */}
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
          {/* Cloud Save Status Display */}
          <View style={styles.timerContainer}>
            <Ionicons 
              name={cloudSaveEnabled ? "cloud-done" : "cloud-outline"} 
              size={16} 
              color={cloudSaveEnabled ? theme.colors.primary : theme.colors.textSecondary} 
            />
            <Text style={[
              styles.timerText, 
              { 
                color: cloudSaveEnabled ? theme.colors.primary : theme.colors.textSecondary 
              }
            ]}>
              Cloud save {cloudSaveEnabled ? 'enabled' : 'disabled'}
            </Text>
          </View>

          {/* Step Indicator */}
          <View style={styles.stepIndicator}>
            <Text style={[styles.stepText, { color: theme.colors.textSecondary }]}>
              Step {currentStep + 1} of {steps.length}
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${((currentStep + 1) / steps.length) * 100}%`,
                    backgroundColor: theme.colors.primary,
                  },
                ]}
              />
            </View>
          </View>

          {/* Step Content */}
          <View style={styles.stepContent}>
            <View style={styles.iconContainer}>
              <Ionicons
                name={currentStepData.icon as any}
                size={48}
                color={theme.colors.primary}
              />
            </View>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              {currentStepData.title}
            </Text>
            <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
              {currentStepData.description}
            </Text>
          </View>

          {/* Navigation Buttons */}
          <View style={styles.navigationContainer}>
            <TouchableOpacity
              onPress={handlePrevious}
              style={[
                styles.navButton,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                },
                currentStep === 0 && styles.navButtonDisabled,
              ]}
              disabled={currentStep === 0}
            >
              <Ionicons
                name="chevron-back"
                size={20}
                color={currentStep === 0 ? theme.colors.textSecondary : theme.colors.text}
              />
              <Text
                style={[
                  styles.navButtonText,
                  {
                    color: currentStep === 0 ? theme.colors.textSecondary : theme.colors.text,
                  },
                ]}
              >
                Previous
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSkip}
              style={[styles.skipButton, { borderColor: theme.colors.border }]}
              activeOpacity={0.7}
            >
              <Text style={[styles.skipButtonText, { color: theme.colors.primary }]}>
                {'>'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleNext}
              style={[styles.navButton, { backgroundColor: theme.colors.primary }]}
            >
              <Text style={[styles.navButtonText, { color: '#FFFFFF' }]}>
                {currentStep === steps.length - 1 ? 'Complete' : 'Next'}
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Skip Page Button */}
          <TouchableOpacity
            onPress={handleSkip}
            style={[styles.skipPageButton, { borderColor: theme.colors.border }]}
          >
            <Text style={[styles.skipPageText, { color: theme.colors.primary }]}>
              {'>>'} Skip Page
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  exitButtonContainer: {
    position: 'absolute',
    top: 60, // 60px from header
    right: 20,
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 60,
  },
  pulseCircle: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  exitButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '70%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  timerText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  stepIndicator: {
    marginBottom: 24,
  },
  stepText: {
    fontSize: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  stepContent: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    marginBottom: 16,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 8,
  },
  skipButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  skipPageButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  skipPageText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TutorialGuide;

