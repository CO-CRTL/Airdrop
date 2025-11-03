import { useEffect } from 'react';
import * as ScreenCapture from 'expo-screen-capture';

/**
 * Hook to prevent screen capture/recording on sensitive pages
 * Use this on: seed phrase, PIN entry, password fields, payment screens, etc.
 */
export const useScreenCaptureProtection = (protect: boolean = true) => {
  useEffect(() => {
    if (protect) {
      // Prevent screen capture/recording on Android and iOS
      ScreenCapture.preventScreenCaptureAsync().catch((error) => {
        console.warn('Failed to enable screen capture protection:', error);
      });
    } else {
      // Allow screen capture/recording
      ScreenCapture.allowScreenCaptureAsync().catch((error) => {
        console.warn('Failed to disable screen capture protection:', error);
      });
    }

    // Cleanup on unmount - always re-enable screen capture when component unmounts
    return () => {
      ScreenCapture.allowScreenCaptureAsync().catch(() => {
        // Ignore errors on cleanup
      });
    };
  }, [protect]);
};

export default useScreenCaptureProtection;

