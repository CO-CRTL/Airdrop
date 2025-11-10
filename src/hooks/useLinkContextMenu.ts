/**
 * useLinkContextMenu - Hook for handling link context menu
 * Provides easy access to hosting service and link opening functionality
 */

import { useCallback } from 'react';
import HostingService from '../services/HostingService';

export const useLinkContextMenu = () => {
  const hostingService = HostingService.getInstance();

  const isHostingProvider = useCallback((url: string): boolean => {
    return hostingService.isHostingProviderUrl(url);
  }, []);

  const getHostingProvider = useCallback((url: string) => {
    return hostingService.getHostingProvider(url);
  }, []);

  const openLinkWithoutVPN = useCallback(async (url: string, showConfirmation: boolean = true) => {
    return await hostingService.openLinkWithoutVPN({ url, showConfirmation });
  }, []);

  const openLinkWithVPN = useCallback(async (url: string) => {
    return await hostingService.openLinkWithVPN(url);
  }, []);

  return {
    isHostingProvider,
    getHostingProvider,
    openLinkWithoutVPN,
    openLinkWithVPN,
    hostingService,
  };
};

