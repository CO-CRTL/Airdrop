import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '../context/UnifiedAuthContext';
import PhishingProtectionIntegrationService from '../services/PhishingProtectionIntegrationService';
import { useExternalLinkValidation } from '../hooks/useExternalLinkValidation';

interface PhishingProtectionContextType {
  isInitialized: boolean;
  currentPhishingCode: string | null;
  canRefreshCode: boolean;
  refreshPhishingCode: () => Promise<void>;
  validateEmailPhishingCode: (code: string) => Promise<boolean>;
  isEmailFromTrustedSource: (emailContent: string) => Promise<boolean>;
  ExternalLinkModal: React.ComponentType;
}

const PhishingProtectionContext = createContext<PhishingProtectionContextType | null>(null);

export const usePhishingProtection = () => {
  const context = useContext(PhishingProtectionContext);
  if (!context) {
    throw new Error('usePhishingProtection must be used within a PhishingProtectionProvider');
  }
  return context;
};

interface PhishingProtectionProviderProps {
  children: React.ReactNode;
}

export const PhishingProtectionProvider: React.FC<PhishingProtectionProviderProps> = ({
  children,
}) => {
  const { user } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentPhishingCode, setCurrentPhishingCode] = useState<string | null>(null);
  const [canRefreshCode, setCanRefreshCode] = useState(false);
  
  const { showValidationModal, ExternalLinkModal } = useExternalLinkValidation();
  const phishingService = PhishingProtectionIntegrationService.getInstance();

  // Initialize phishing protection when user changes
  useEffect(() => {
    if (user?.userId) {
      initializePhishingProtection();
      } else {
        setIsInitialized(false);
        setCurrentPhishingCode(null);
        setCanRefreshCode(false);
      }
  }, [user?.userId]);

  // Set up external link validation
  useEffect(() => {
    phishingService.setupExternalLinkValidation(showValidationModal);
  }, [showValidationModal]);

  const initializePhishingProtection = async () => {
    if (!user?.userId) return;

    try {
      const result = await phishingService.initializePhishingProtection(user.userId);
      
      if (result.success) {
        setCurrentPhishingCode(result.phishingCode || null);
        setIsInitialized(true);
        
        // Check refresh status (always true now)
        const refreshStatus = await phishingService.canUserRefreshCode(user.userId);
        setCanRefreshCode(refreshStatus.canRefresh);
      } else {
        console.error('Failed to initialize phishing protection:', result.error);
        setIsInitialized(false);
      }
    } catch (error) {
      console.error('Error initializing phishing protection:', error);
      setIsInitialized(false);
    }
  };

  const refreshPhishingCode = async () => {
    if (!user?.userId) return;

    try {
      const result = await phishingService.refreshUserPhishingCode(user.userId);
      
      if (result.success && result.code) {
        setCurrentPhishingCode(result.code);
        // No cooldown - can always refresh
        setCanRefreshCode(true);
      } else {
        console.error('Failed to refresh phishing code:', result.error);
      }
    } catch (error) {
      console.error('Error refreshing phishing code:', error);
    }
  };

  const validateEmailPhishingCode = async (code: string): Promise<boolean> => {
    if (!user?.userId) return false;

    try {
      const result = await phishingService.validateEmailPhishingCode(user.userId, code);
      return result.isValid;
    } catch (error) {
      console.error('Error validating email phishing code:', error);
      return false;
    }
  };

  const isEmailFromTrustedSource = async (emailContent: string): Promise<boolean> => {
    if (!user?.userId) return false;

    try {
      const result = await phishingService.isEmailFromTrustedSource(user.userId, emailContent);
      return result.isTrusted;
    } catch (error) {
      console.error('Error checking email trust status:', error);
      return false;
    }
  };

  const contextValue: PhishingProtectionContextType = {
    isInitialized,
    currentPhishingCode,
    canRefreshCode,
    refreshPhishingCode,
    validateEmailPhishingCode,
    isEmailFromTrustedSource,
    ExternalLinkModal,
  };

  return (
    <PhishingProtectionContext.Provider value={contextValue}>
      {children}
      <ExternalLinkModal />
    </PhishingProtectionContext.Provider>
  );
};
