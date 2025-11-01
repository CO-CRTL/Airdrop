/**
 * Review Prompt Wrapper
 * Manages review prompt display based on app opens and user signup
 * Privacy-first: Uses AsyncStorage only, no cookies
 */

import React, { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { useAuth } from '../context/UnifiedAuthContext';
import AppOpenTrackingService from '../services/AppOpenTrackingService';
import ReviewPromptService from '../services/ReviewPromptService';
import ReviewPromptModal from './ReviewPromptModal';

const ReviewPromptWrapper: React.FC = () => {
  const { user } = useAuth();
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);
  const trackingService = AppOpenTrackingService.getInstance();
  const reviewService = ReviewPromptService.getInstance();

  useEffect(() => {
    // Configure review service with app IDs
    // Privacy-first: These are only used to open store links, no tracking
    reviewService.configure({
      googlePlayAppId: 'co.mining.app', // Android package name from app.config.js
      appleAppId: undefined, // TODO: Replace with actual Apple App Store ID when available
      unityStoreUrl: undefined, // TODO: Replace with actual Unity store URL if needed
    });
  }, []);

  // Handle notification responses (when user taps notification)
  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();

  useEffect(() => {
    // Listen for notifications received while app is foregrounded
    notificationListener.current = Notifications.addNotificationReceivedListener(async (notification) => {
      if (notification.request.content.data?.type === 'review_reminder') {
        const userId = notification.request.content.data.userId;
        if (userId === user?.userId) {
          // Show review prompt when notification is received
          setShowReviewPrompt(true);
          await trackingService.markPromptShown(userId);
        }
      }
    });

    // Listen for notification taps (when user taps notification)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const data = response.notification.request.content.data;
      if (data?.type === 'review_reminder') {
        const userId = data.userId;
        if (userId === user?.userId) {
          // Show review prompt when notification is tapped
          setShowReviewPrompt(true);
          await trackingService.markPromptShown(userId);
        }
      }
    });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [user?.userId]);

  useEffect(() => {
    const checkReviewPrompt = async () => {
      if (!user?.userId) return;

      // Wait a bit after app loads to not interrupt initial experience
      const timeoutId = setTimeout(async () => {
        try {
          // Track app open
          await trackingService.trackAppOpen(user.userId);
          
          // Check if should show review prompt
          const shouldShow = await trackingService.shouldShowReviewPrompt(user.userId);
          if (shouldShow) {
            setShowReviewPrompt(true);
            await trackingService.markPromptShown(user.userId);
          }
        } catch (error) {
          console.error('Error checking review prompt:', error);
        }
      }, 3000); // Wait 3 seconds after app loads

      return () => clearTimeout(timeoutId);
    };

    checkReviewPrompt();
  }, [user?.userId]);

  const handleReview = async () => {
    if (user?.userId) {
      // Setup routine reminders for future
      await reviewService.setupRoutineReminders(user.userId);
    }
  };

  const handleDismiss = async (permanently: boolean) => {
    if (user?.userId && !permanently) {
      // Schedule reminder in 3 days if user said "Maybe Later"
      await reviewService.scheduleReviewReminder(user.userId, 3);
    }
  };

  if (!user?.userId) return null;

  return (
    <ReviewPromptModal
      visible={showReviewPrompt}
      userId={user.userId}
      onClose={() => setShowReviewPrompt(false)}
      onReview={handleReview}
      onDismiss={handleDismiss}
    />
  );
};

export default ReviewPromptWrapper;

