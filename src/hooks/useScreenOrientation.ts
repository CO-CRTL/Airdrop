import { useEffect, useState } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';

export type Orientation = 'portrait' | 'landscape' | 'all';

export const useScreenOrientation = () => {
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    // Get current orientation
    const getCurrentOrientation = async () => {
      try {
        const orientationInfo = await ScreenOrientation.getOrientationAsync();
        const isLandscape = orientationInfo === ScreenOrientation.Orientation.LANDSCAPE_LEFT || 
                           orientationInfo === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;
        setOrientation(isLandscape ? 'landscape' : 'portrait');
      } catch (error) {
        console.error('Error getting orientation:', error);
      }
    };

    getCurrentOrientation();

    // Listen for orientation changes
    const subscription = ScreenOrientation.addOrientationChangeListener((event) => {
      const isLandscape = event.orientationInfo.orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT || 
                         event.orientationInfo.orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;
      setOrientation(isLandscape ? 'landscape' : 'portrait');
    });

    return () => {
      ScreenOrientation.removeOrientationChangeListener(subscription);
    };
  }, []);

  const lockToPortrait = async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT);
      setOrientation('portrait');
      setIsLocked(true);
    } catch (error) {
      console.error('Error locking to portrait:', error);
    }
  };

  const lockToLandscape = async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
      setOrientation('landscape');
      setIsLocked(true);
    } catch (error) {
      console.error('Error locking to landscape:', error);
    }
  };

  const unlock = async () => {
    try {
      await ScreenOrientation.unlockAsync();
      setIsLocked(false);
    } catch (error) {
      console.error('Error unlocking orientation:', error);
    }
  };

  const allowAll = async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL);
      setIsLocked(false);
    } catch (error) {
      console.error('Error allowing all orientations:', error);
    }
  };

  return {
    orientation,
    isLocked,
    lockToPortrait,
    lockToLandscape,
    unlock,
    allowAll,
  };
};
