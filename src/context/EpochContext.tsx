import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import EpochCacheService, { EpochData } from '../services/EpochCacheService';

interface EpochContextType {
  epochData: EpochData | null;
  loading: boolean;
  timeRemaining: {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    totalMs: number;
  } | null;
  progress: number;
  refresh: () => Promise<void>;
}

const EpochContext = createContext<EpochContextType | undefined>(undefined);

export function EpochProvider({ children }: { children: ReactNode }) {
  const [epochData, setEpochData] = useState<EpochData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState<EpochContextType['timeRemaining']>(null);
  const [progress, setProgress] = useState(0);

  const epochService = EpochCacheService.getInstance();

  // Initialize and subscribe to epoch changes
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let countdownInterval: NodeJS.Timeout | null = null;

    const initialize = async () => {
      // Load initial epoch data
      const data = await epochService.getEpochData();
      setEpochData(data);
      setLoading(false);

      // Subscribe to epoch changes
      unsubscribe = epochService.subscribe((newEpochData) => {
        setEpochData(newEpochData);
      });

      // Start countdown timer (updates every second)
      countdownInterval = setInterval(() => {
        const remaining = epochService.getTimeRemaining();
        const prog = epochService.getProgress();
        
        setTimeRemaining(remaining);
        setProgress(prog);
      }, 1000);
    };

    initialize();

    return () => {
      if (unsubscribe) unsubscribe();
      if (countdownInterval) clearInterval(countdownInterval);
    };
  }, []);

  const refresh = async () => {
    setLoading(true);
    const data = await epochService.refresh();
    setEpochData(data);
    setLoading(false);
  };

  return (
    <EpochContext.Provider
      value={{
        epochData,
        loading,
        timeRemaining,
        progress,
        refresh,
      }}
    >
      {children}
    </EpochContext.Provider>
  );
}

export function useEpoch() {
  const context = useContext(EpochContext);
  if (context === undefined) {
    throw new Error('useEpoch must be used within an EpochProvider');
  }
  return context;
}

