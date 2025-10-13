import { useState, useEffect } from 'react';
import AgeVerificationService, { UserRestrictions } from '../services/AgeVerificationService';

export const useAgeRestrictions = () => {
  const [restrictions, setRestrictions] = useState<UserRestrictions | null>(null);
  const [isUnder18, setIsUnder18] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ageVerificationService] = useState(() => AgeVerificationService.getInstance());

  useEffect(() => {
    loadRestrictions();
  }, []);

  const loadRestrictions = async () => {
    try {
      setLoading(true);
      const userRestrictions = await ageVerificationService.getUserRestrictions();
      const isUnder18WithRestrictions = await ageVerificationService.isUnder18WithRestrictions();
      
      setRestrictions(userRestrictions);
      setIsUnder18(isUnder18WithRestrictions);
    } catch (error) {
      console.error('Error loading age restrictions:', error);
      // Default to full access if there's an error
      setRestrictions({
        canAccessPublicChats: true,
        canAccessSwaps: true,
        canAccessTrading: true,
        canAccessAdvancedFeatures: true,
        canAccessCommunityFeatures: true,
        canAccessFeed: true,
        canAccessMessaging: true,
        canAccessMining: true,
        canAccessWallet: true,
        canAccessDispenser: true,
        canAccessPlayrate: true,
      });
      setIsUnder18(false);
    } finally {
      setLoading(false);
    }
  };

  const canAccessFeature = (feature: keyof UserRestrictions): boolean => {
    return restrictions ? restrictions[feature] : true;
  };

  const getContentFilters = async () => {
    return await ageVerificationService.getContentFilters();
  };

  const getEducationalContent = () => {
    return ageVerificationService.getEducationalContent();
  };

  const refreshRestrictions = () => {
    loadRestrictions();
  };

  return {
    restrictions,
    isUnder18,
    loading,
    canAccessFeature,
    getContentFilters,
    getEducationalContent,
    refreshRestrictions,
  };
};

export default useAgeRestrictions;
