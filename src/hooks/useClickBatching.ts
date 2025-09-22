import { useState, useEffect, useCallback } from 'react';
import ClickService from '../services/ClickService';

interface UseClickBatchingReturn {
  clickCount: number;
  batchProgress: number;
  addClick: (type?: 'mining' | 'ad' | 'claim', metadata?: Record<string, any>) => Promise<void>;
  forceSubmit: () => Promise<void>;
}

export const useClickBatching = (userId: string): UseClickBatchingReturn => {
  const [clickCount, setClickCount] = useState(0);
  const [batchProgress, setBatchProgress] = useState(0);

  // Update state when click count changes
  useEffect(() => {
    const updateCount = () => {
      const progress = ClickService.getBatchingProgress();
      setClickCount(progress.clickCount);
      setBatchProgress(progress.progress);
    };

    // Initial load
    updateCount();

    // Update every second to show progress
    const interval = setInterval(updateCount, 1000);

    return () => clearInterval(interval);
  }, []);

  const addClick = useCallback(async (type: 'mining' | 'ad' | 'claim' = 'mining', metadata?: Record<string, any>) => {
    await ClickService.recordClick(type, metadata);
    const progress = ClickService.getBatchingProgress();
    setClickCount(progress.clickCount);
    setBatchProgress(progress.progress);
  }, []);

  const forceSubmit = useCallback(async () => {
    await ClickService.forceSubmitBatches();
    const progress = ClickService.getBatchingProgress();
    setClickCount(progress.clickCount);
    setBatchProgress(progress.progress);
  }, []);

  // Force submit on app close
  useEffect(() => {
    const handleBeforeUnload = () => {
      ClickService.forceSubmitBatches();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  return {
    clickCount,
    batchProgress,
    addClick,
    forceSubmit,
  };
};
