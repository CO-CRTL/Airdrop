/**
 * Hook to sync medal badge with BadgesService
 * Call this when user profile loads or wallet address changes
 */

import { useEffect } from 'react';
import BadgesService from '../services/BadgesService';

export const useMedalSync = (userId: string | undefined) => {
  useEffect(() => {
    if (!userId) return;

    const syncMedal = async () => {
      try {
        const badgeService = BadgesService.getInstance();
        await badgeService.syncMedalBadge(userId); // All connected wallets tracked
      } catch (error) {
        console.error('Error syncing medal:', error);
      }
    };

    syncMedal();

    // Re-sync every 5 minutes
    const interval = setInterval(syncMedal, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [userId]);
};

