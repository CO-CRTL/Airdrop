import React from 'react';
import { Platform } from 'react-native';

interface SubscriptionBadgeProps {
  hasSubscription: boolean;
  subscriptionType?: 'sub' | 'premium';
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
}

export const SubscriptionBadge: React.FC<SubscriptionBadgeProps> = ({
  hasSubscription,
  subscriptionType = 'sub',
  size = 'medium',
  showText = true
}) => {
  if (!hasSubscription) return null;

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          padding: '2px 6px',
          fontSize: '10px',
          borderRadius: '4px'
        };
      case 'large':
        return {
          padding: '6px 12px',
          fontSize: '14px',
          borderRadius: '8px'
        };
      default: // medium
        return {
          padding: '4px 8px',
          fontSize: '12px',
          borderRadius: '6px'
        };
    }
  };

  const getBadgeText = () => {
    switch (subscriptionType) {
      case 'premium':
        return 'Premium';
      default:
        return 'Sub';
    }
  };

  const getBadgeColor = () => {
    switch (subscriptionType) {
      case 'premium':
        return {
          backgroundColor: '#ffd700',
          color: '#b8860b',
          border: '1px solid #daa520'
        };
      default:
        return {
          backgroundColor: '#28a745',
          color: 'white',
          border: '1px solid #1e7e34'
        };
    }
  };

  const sizeStyles = getSizeStyles();
  const colorStyles = getBadgeColor();

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      ...sizeStyles,
      ...colorStyles,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.5px'
    }}>
      <span style={{ fontSize: '0.8em' }}>⭐</span>
      {showText && (
        <span>{getBadgeText()}</span>
      )}
    </div>
  );
};

export default SubscriptionBadge;
