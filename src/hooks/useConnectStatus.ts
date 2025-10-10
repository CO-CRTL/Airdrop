import { useState, useEffect } from 'react';
import { useAuth } from '../context/UnifiedAuthContext';

export const useConnectStatus = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    // Simulate connection check
    const checkConnection = async () => {
      setIsLoading(true);
      
      try {
        // For now, we'll consider connected if authenticated
        // This can be expanded to check actual connection status
        setIsConnected(isAuthenticated);
      } catch (error) {
        console.error('Error checking connection status:', error);
        setIsConnected(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkConnection();
  }, [isAuthenticated]);

  return {
    isConnected,
    isLoading,
  };
};
