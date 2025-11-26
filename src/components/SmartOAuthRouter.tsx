import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import SmartOAuthRoutingService, { OAuthProvider, OAuthSetupStep } from '../services/SmartOAuthRoutingService';
import OAuthLoginPrompt from './OAuthLoginPrompt';
import * as Linking from 'expo-linking';

interface SmartOAuthRouterProps {
  targetFeature: string;
  onComplete?: () => void;
  onCancel?: () => void;
}

const SmartOAuthRouter: React.FC<SmartOAuthRouterProps> = ({
  targetFeature,
  onComplete,
  onCancel,
}) => {
  const { theme } = useTheme();
  const { isAuthenticated, user } = useAuth();
  const [route, setRoute] = useState<OAuthProvider[]>([]);
  const [currentProviderIndex, setCurrentProviderIndex] = useState(0);
  const [currentStep, setCurrentStep] = useState<OAuthSetupStep | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [showOAuthPrompt, setShowOAuthPrompt] = useState(false);
  const [connectedProviders, setConnectedProviders] = useState<string[]>([]);

  const routingService = SmartOAuthRoutingService.getInstance();

  useEffect(() => {
    if (!isAuthenticated) {
      setShowOAuthPrompt(true);
      return;
    }

    loadRoute();
    loadConnectedProviders();
  }, [targetFeature, isAuthenticated, user?.userId]);

  const loadRoute = () => {
    const optimalRoute = routingService.getOptimalRoute(targetFeature, connectedProviders);
    setRoute(optimalRoute);
    
    if (optimalRoute.length > 0) {
      const nextStep = routingService.getNextStep(optimalRoute[0].id, completedSteps);
      setCurrentStep(nextStep);
    }
  };

  const loadConnectedProviders = async () => {
    if (!user?.userId) return;
    // Load connected providers from OAuth service
    // This would be implemented based on your OAuth service
    setConnectedProviders([]);
  };

  const handleStepComplete = (stepId: string) => {
    setCompletedSteps([...completedSteps, stepId]);
    const provider = route[currentProviderIndex];
    const nextStep = routingService.getNextStep(provider.id, [...completedSteps, stepId]);
    
    if (nextStep) {
      setCurrentStep(nextStep);
    } else {
      // Provider setup complete, move to next
      if (currentProviderIndex < route.length - 1) {
        setCurrentProviderIndex(currentProviderIndex + 1);
        const nextProvider = route[currentProviderIndex + 1];
        const firstStep = routingService.getNextStep(nextProvider.id, []);
        setCurrentStep(firstStep);
        setCompletedSteps([]);
      } else {
        // All providers set up
        onComplete?.();
      }
    }
  };

  const handleOAuthConnect = async () => {
    if (!currentStep?.url) return;
    
    try {
      await Linking.openURL(currentStep.url);
      // After OAuth callback, mark step as complete
      handleStepComplete(currentStep.id);
    } catch (error) {
      console.error('Error opening OAuth URL:', error);
    }
  };

  if (!isAuthenticated) {
    return (
      <OAuthLoginPrompt
        visible={showOAuthPrompt}
        onClose={() => {
          setShowOAuthPrompt(false);
          onCancel?.();
        }}
        serviceName={targetFeature}
        message="Log in to set up OAuth providers"
      />
    );
  }

  if (route.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="checkmark-circle" size={48} color="#10B981" />
        <Text style={[styles.title, { color: theme.colors.text }]}>
          All Set!
        </Text>
        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
          You have all required providers connected for {targetFeature}
        </Text>
      </View>
    );
  }

  const currentProvider = route[currentProviderIndex];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Setup {currentProvider.name}
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Step {currentProviderIndex + 1} of {route.length}
        </Text>
      </View>

      {currentStep && (
        <View style={styles.stepContainer}>
          <View style={styles.stepHeader}>
            <Ionicons 
              name={
                currentStep.action === 'connect' ? 'link' :
                currentStep.action === 'configure' ? 'settings' :
                currentStep.action === 'verify' ? 'checkmark-circle' :
                'checkmark-done'
              } 
              size={24} 
              color={theme.colors.primary} 
            />
            <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
              {currentStep.title}
            </Text>
          </View>
          
          <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
            {currentStep.description}
          </Text>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleOAuthConnect}
          >
            <Text style={styles.actionButtonText}>
              {currentStep.action === 'connect' ? 'Connect' :
               currentStep.action === 'configure' ? 'Configure' :
               currentStep.action === 'verify' ? 'Verify' :
               'Complete'}
            </Text>
            <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.progressContainer}>
        {route.map((provider, index) => (
          <View
            key={provider.id}
            style={[
              styles.progressDot,
              index <= currentProviderIndex && { backgroundColor: theme.colors.primary },
            ]}
          />
        ))}
      </View>

      {onCancel && (
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onCancel}
        >
          <Text style={[styles.cancelButtonText, { color: theme.colors.textSecondary }]}>
            Cancel Setup
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    borderRadius: 12,
    margin: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  description: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  stepContainer: {
    marginBottom: 24,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  stepDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default SmartOAuthRouter;




