import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import TutorialSystemService, { TutorialStep, TutorialSession } from '../../services/TutorialSystemService';
import ClaudePlusService from '../../services/ClaudePlusService';

interface TutorialModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
}

const { width, height } = Dimensions.get('window');

const TutorialModal: React.FC<TutorialModalProps> = ({
  visible,
  onClose,
  userId
}) => {
  const { theme } = useTheme();
  const [session, setSession] = useState<TutorialSession | null>(null);
  const [currentStep, setCurrentStep] = useState<TutorialStep | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [aiGuidance, setAiGuidance] = useState<string>('');
  const [showAIGuidance, setShowAIGuidance] = useState(false);
  
  const tutorialService = TutorialSystemService.getInstance();
  const claudePlusService = ClaudePlusService.getInstance();

  useEffect(() => {
    if (visible && userId) {
      initializeTutorial();
    }
  }, [visible, userId]);

  const initializeTutorial = async () => {
    try {
      setIsLoading(true);
      
      // Check if user should see tutorial
      const shouldShow = await tutorialService.shouldShowTutorial(userId);
      if (!shouldShow) {
        onClose();
        return;
      }

      // Get or start tutorial session
      let currentSession = await tutorialService.getCurrentSession(userId);
      if (!currentSession) {
        const result = await tutorialService.startTutorial(userId);
        if (result.success && result.sessionId) {
          currentSession = await tutorialService.getCurrentSession(userId);
        }
      }

      if (currentSession) {
        setSession(currentSession);
        await loadCurrentStep(currentSession.currentStepId);
      }
    } catch (error) {
      console.error('Error initializing tutorial:', error);
      Alert.alert('Error', 'Failed to initialize tutorial');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCurrentStep = async (stepId: string) => {
    try {
      const progress = await tutorialService.getTutorialProgress(userId);
      setCurrentStep(progress.currentStep);
    } catch (error) {
      console.error('Error loading current step:', error);
    }
  };

  const handleCompleteStep = async () => {
    if (!currentStep) return;

    try {
      setIsLoading(true);
      const result = await tutorialService.completeStep(userId, currentStep.id);
      
      if (result.success) {
        if (result.isCompleted) {
          // Tutorial completed
          Alert.alert(
            'Tutorial Complete!',
            'You\'re all set to start using the platform. Welcome aboard!',
            [{ text: 'Get Started', onPress: onClose }]
          );
        } else if (result.nextStep) {
          setCurrentStep(result.nextStep);
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to complete step');
      }
    } catch (error) {
      console.error('Error completing step:', error);
      Alert.alert('Error', 'Failed to complete step');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkipStep = async () => {
    if (!currentStep) return;

    try {
      setIsLoading(true);
      const result = await tutorialService.skipStep(userId, currentStep.id);
      
      if (result.success) {
        if (result.nextStep) {
          setCurrentStep(result.nextStep);
        }
      } else {
        Alert.alert('Cannot Skip', result.error || 'This step cannot be skipped');
      }
    } catch (error) {
      console.error('Error skipping step:', error);
      Alert.alert('Error', 'Failed to skip step');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkipTutorial = () => {
    Alert.alert(
      'Skip Tutorial',
      'Are you sure you want to skip the tutorial? You can always access it later from the settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Skip Tutorial', 
          style: 'destructive',
          onPress: () => {
            // Mark tutorial as completed and close
            onClose();
          }
        }
      ]
    );
  };

  const handleGetAIGuidance = async () => {
    if (!currentStep) return;

    try {
      setIsLoading(true);
      const result = await tutorialService.getAIGuidance(userId, currentStep.id);
      
      if (result.success && result.guidance) {
        setAiGuidance(result.guidance);
        setShowAIGuidance(true);
      }
    } catch (error) {
      console.error('Error getting AI guidance:', error);
      Alert.alert('Error', 'Failed to get AI guidance');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepContent = () => {
    if (!currentStep) return null;

    switch (currentStep.component) {
      case 'WelcomeStep':
        return (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              {currentStep.title}
            </Text>
            <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
              {currentStep.description}
            </Text>
            <View style={styles.welcomeIcon}>
              <Text style={styles.welcomeEmoji}>🎉</Text>
            </View>
          </View>
        );

      case 'AIIntroductionStep':
        return (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              {currentStep.title}
            </Text>
            <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
              {currentStep.description}
            </Text>
            <View style={styles.aiDemo}>
              <View style={[styles.questionMark, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.questionMarkText}>?</Text>
              </View>
              <View style={[styles.fullCircle, { borderColor: theme.colors.primary }]}>
                <Text style={[styles.circleText, { color: theme.colors.primary }]}>
                  AI
                </Text>
              </View>
            </View>
            <Text style={[styles.aiMessage, { color: theme.colors.text }]}>
              {currentStep.data?.message}
            </Text>
          </View>
        );

      case 'PlayProcessStep':
        return (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              {currentStep.title}
            </Text>
            <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
              {currentStep.description}
            </Text>
            <View style={styles.miningFlow}>
              <View style={[styles.flowStep, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.flowStepText}>1. Connect</Text>
              </View>
              <View style={[styles.flowArrow, { borderColor: theme.colors.primary }]} />
              <View style={[styles.flowStep, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.flowStepText}>2. Mine</Text>
              </View>
              <View style={[styles.flowArrow, { borderColor: theme.colors.primary }]} />
              <View style={[styles.flowStep, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.flowStepText}>3. Earn</Text>
              </View>
            </View>
          </View>
        );

      case 'ClaudePlusIntroStep':
        return (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              {currentStep.title}
            </Text>
            <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
              {currentStep.description}
            </Text>
            <View style={styles.creditPackages}>
              <Text style={[styles.creditTitle, { color: theme.colors.text }]}>
                Daily Free Credits:
              </Text>
              <View style={styles.freeCredits}>
                <Text style={[styles.creditItem, { color: theme.colors.text }]}>
                  • 1 search from Active status
                </Text>
                <Text style={[styles.creditItem, { color: theme.colors.text }]}>
                  • 1 search from Connect verification
                </Text>
              </View>
            </View>
          </View>
        );

      default:
        return (
          <View style={styles.stepContent}>
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              {currentStep.title}
            </Text>
            <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
              {currentStep.description}
            </Text>
          </View>
        );
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>✕</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Tutorial
          </Text>
          <TouchableOpacity onPress={handleSkipTutorial} style={styles.skipButton}>
            <Text style={[styles.skipButtonText, { color: theme.colors.textSecondary }]}>Skip</Text>
          </TouchableOpacity>
        </View>

        {/* Progress Bar */}
        {session && (
          <View style={[styles.progressContainer, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.progressBar, { backgroundColor: theme.colors.border }]}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    backgroundColor: theme.colors.primary,
                    width: `${session.progress}%`
                  }
                ]} 
              />
            </View>
            <Text style={[styles.progressText, { color: theme.colors.textSecondary }]}>
              {Math.round(session.progress)}% Complete
            </Text>
          </View>
        )}

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={[styles.loadingText, { color: theme.colors.text }]}>
                Loading...
              </Text>
            </View>
          ) : (
            renderStepContent()
          )}
        </ScrollView>

        {/* AI Guidance Modal */}
        {showAIGuidance && (
          <Modal
            visible={showAIGuidance}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={() => setShowAIGuidance(false)}
          >
            <View style={[styles.aiGuidanceContainer, { backgroundColor: theme.colors.background }]}>
              <View style={[styles.aiHeader, { borderBottomColor: theme.colors.border }]}>
                <TouchableOpacity 
                  onPress={() => setShowAIGuidance(false)}
                  style={styles.closeButton}
                >
                  <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>✕</Text>
                </TouchableOpacity>
                <Text style={[styles.aiHeaderTitle, { color: theme.colors.text }]}>
                  Claude's Guidance
                </Text>
                <View style={styles.placeholder} />
              </View>
              <ScrollView style={styles.aiContent}>
                <Text style={[styles.aiGuidanceText, { color: theme.colors.text }]}>
                  {aiGuidance}
                </Text>
              </ScrollView>
            </View>
          </Modal>
        )}

        {/* Footer */}
        <View style={[styles.footer, { borderTopColor: theme.colors.border }]}>
          <TouchableOpacity
            onPress={handleGetAIGuidance}
            style={[styles.aiButton, { backgroundColor: theme.colors.surface }]}
            disabled={isLoading}
          >
            <Text style={[styles.aiButtonText, { color: theme.colors.primary }]}>
              Ask Claude
            </Text>
          </TouchableOpacity>
          
          <View style={styles.actionButtons}>
            {currentStep?.isOptional && (
              <TouchableOpacity
                onPress={handleSkipStep}
                style={[styles.skipButton, { backgroundColor: theme.colors.surface }]}
                disabled={isLoading}
              >
                <Text style={[styles.skipButtonText, { color: theme.colors.textSecondary }]}>
                  Skip
                </Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              onPress={handleCompleteStep}
              style={[styles.completeButton, { backgroundColor: theme.colors.primary }]}
              disabled={isLoading}
            >
              <Text style={[styles.completeButtonText, { color: theme.colors.background }]}>
                {isLoading ? '...' : 'Next'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 30,
  },
  skipButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  skipButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
  },
  stepContent: {
    paddingVertical: 30,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 30,
    textAlign: 'center',
  },
  welcomeIcon: {
    alignItems: 'center',
    marginVertical: 30,
  },
  welcomeEmoji: {
    fontSize: 60,
  },
  aiDemo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 30,
  },
  questionMark: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  questionMarkText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  fullCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  aiMessage: {
    fontSize: 16,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  miningFlow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 30,
  },
  flowStep: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  flowStepText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  flowArrow: {
    width: 20,
    height: 2,
    marginHorizontal: 10,
    borderTopWidth: 2,
  },
  creditPackages: {
    marginVertical: 20,
  },
  creditTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  freeCredits: {
    alignItems: 'center',
  },
  creditItem: {
    fontSize: 16,
    marginBottom: 8,
  },
  aiGuidanceContainer: {
    flex: 1,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  aiHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  aiContent: {
    flex: 1,
    padding: 20,
  },
  aiGuidanceText: {
    fontSize: 16,
    lineHeight: 24,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
  },
  aiButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  aiButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 0.3,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  completeButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 0.6,
    alignItems: 'center',
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TutorialModal;
