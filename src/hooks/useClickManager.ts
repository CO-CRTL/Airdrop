import { useState, useCallback, useRef, useEffect } from 'react';

interface ClickManager {
  canClick: boolean;
  clickCount: number;
  handleClick: () => boolean;
  timeUntilNextClick: number;
  isRateLimited: boolean;
  progressToNextReward: number; // 0-100%
  clicksToNextReward: number;
  currentReward: number;
}

export const useClickManager = (maxClicksPerSecond: number = 1): ClickManager => {
  const [clickCount, setClickCount] = useState(0);
  const [canClick, setCanClick] = useState(true);
  const [timeUntilNextClick, setTimeUntilNextClick] = useState(0);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const lastClickTime = useRef<number>(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate progress to next 0.1 CO reward (1000 clicks)
  const clicksToNextReward = 1000 - (clickCount % 1000);
  const progressToNextReward = ((clickCount % 1000) / 1000) * 100;
  const currentReward = Math.floor(clickCount / 1000) * 0.1;

  const handleClick = useCallback((): boolean => {
    const now = Date.now();
    const timeSinceLastClick = now - lastClickTime.current;
    const minInterval = 1000 / maxClicksPerSecond;

    if (timeSinceLastClick >= minInterval) {
      // Allow click - process it
      lastClickTime.current = now;
      setClickCount(prev => prev + 1);
      setCanClick(false);
      setIsRateLimited(false);
      
      // Set cooldown
      const cooldownTime = minInterval - timeSinceLastClick;
      if (cooldownTime > 0) {
        setTimeUntilNextClick(Math.ceil(cooldownTime / 1000));
        
        intervalRef.current = setInterval(() => {
          setTimeUntilNextClick(prev => {
            if (prev <= 1) {
              setCanClick(true);
              if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
              }
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } else {
        setCanClick(true);
      }
      
      return true; // Click was processed
    } else {
      // Rate limited - silently ignore
      setIsRateLimited(true);
      setTimeout(() => setIsRateLimited(false), 200);
      return false; // Click was ignored
    }
  }, [maxClicksPerSecond]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    canClick,
    clickCount,
    handleClick,
    timeUntilNextClick,
    isRateLimited,
    progressToNextReward,
    clicksToNextReward,
    currentReward
  };
};
