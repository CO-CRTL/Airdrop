import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/UnifiedAuthContext';
import AutoSignOutService from '../services/AutoSignOutService';
import TimeoutOverlay from './TimeoutOverlay';

export default function TimeoutOverlayWrapper() {
  const [showWarning, setShowWarning] = useState(false);
  const { user, signOut } = useAuth();

  useEffect(() => {
    if (!user) {
      setShowWarning(false);
      return;
    }

    // Set user ID for content playing checks
    AutoSignOutService.setCurrentUserId(user.userId);

    // Set warning callback
    AutoSignOutService.setWarningCallback(() => {
      setShowWarning(true);
    });

    // Set sign-out callback
    AutoSignOutService.setSignOutCallback(async () => {
      setShowWarning(false);
      await signOut();
    });

    return () => {
      // Cleanup
      AutoSignOutService.setCurrentUserId(null);
      AutoSignOutService.setWarningCallback(() => {});
    };
  }, [user, signOut]);

  const handleStayLoggedIn = () => {
    setShowWarning(false);
    AutoSignOutService.handleStayLoggedIn();
  };

  const handleSignOut = async () => {
    setShowWarning(false);
    await signOut();
  };

  return (
    <TimeoutOverlay
      visible={showWarning}
      onStayLoggedIn={handleStayLoggedIn}
      onSignOut={handleSignOut}
    />
  );
}

