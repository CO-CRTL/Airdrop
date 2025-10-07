import { useState, useEffect } from 'react';
import { useAuth } from '../context/UnifiedAuthContext';
import MiningSystemService from '../services/MiningSystemService';

export interface ConnectStatus {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
}

export const useConnectStatus = (): ConnectStatus => {
  const { isAuthenticated, user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkConnectStatus();
  }, [isAuthenticated, user?.userId]);

  const checkConnectStatus = async () => {
    if (!isAuthenticated || !user?.userId) {
      setIsConnected(false);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const miningRates = MiningSystemService.getMiningRates();
      const connected = miningRates.baseRates.connect > 0;
      
      setIsConnected(connected);
    } catch (err) {
      console.error('Error checking connect status:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isConnected,
    isLoading,
    error
  };
};
import { useAuth } from '../context/UnifiedAuthContext';
import MiningSystemService from '../services/MiningSystemService';

export interface ConnectStatus {
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
}

export const useConnectStatus = (): ConnectStatus => {
  const { isAuthenticated, user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkConnectStatus();
  }, [isAuthenticated, user?.userId]);

  const checkConnectStatus = async () => {
    if (!isAuthenticated || !user?.userId) {
      setIsConnected(false);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const miningRates = MiningSystemService.getMiningRates();
      const connected = miningRates.baseRates.connect > 0;
      
      setIsConnected(connected);
    } catch (err) {
      console.error('Error checking connect status:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isConnected,
    isLoading,
    error
  };
};
