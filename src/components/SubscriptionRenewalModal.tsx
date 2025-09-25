import React, { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import SubscriptionService from '../services/SubscriptionService';

interface SubscriptionRenewalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRenew: () => void;
  userId: string;
}

export const SubscriptionRenewalModal: React.FC<SubscriptionRenewalModalProps> = ({
  isOpen,
  onClose,
  onRenew,
  userId
}) => {
  const [expiryInfo, setExpiryInfo] = useState<{
    isExpired: boolean;
    isCrypto: boolean;
    daysUntilExpiry: number;
    expiryDate: string | null;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && userId) {
      loadExpiryInfo();
    }
  }, [isOpen, userId]);

  const loadExpiryInfo = async () => {
    setIsLoading(true);
    try {
      const subscriptionService = SubscriptionService.getInstance();
      const info = await subscriptionService.getSubscriptionExpiryInfo(userId);
      setExpiryInfo(info);
    } catch (error) {
      console.error('Error loading subscription expiry info:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRenew = () => {
    onRenew();
    onClose();
  };

  if (!isOpen || !expiryInfo) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '400px',
        width: '90%',
        maxHeight: '80vh',
        overflow: 'auto'
      }}>
        <h2 style={{
          margin: '0 0 16px 0',
          fontSize: '20px',
          fontWeight: 'bold',
          color: '#333',
          textAlign: 'center'
        }}>
          {expiryInfo.isExpired ? 'Subscription Expired' : 'Subscription Expiring Soon'}
        </h2>

        {isLoading ? (
          <div style={{
            textAlign: 'center',
            padding: '20px',
            color: '#6c757d'
          }}>
            Loading subscription info...
          </div>
        ) : (
          <>
            <div style={{
              marginBottom: '20px',
              padding: '16px',
              backgroundColor: expiryInfo.isExpired ? '#f8d7da' : '#fff3cd',
              borderRadius: '8px',
              border: `1px solid ${expiryInfo.isExpired ? '#f5c6cb' : '#ffeaa7'}`
            }}>
              <div style={{
                fontSize: '16px',
                fontWeight: '600',
                color: expiryInfo.isExpired ? '#721c24' : '#856404',
                marginBottom: '8px'
              }}>
                {expiryInfo.isExpired ? '⚠️ Subscription Expired' : '⏰ Subscription Expiring Soon'}
              </div>
              
              <div style={{
                fontSize: '14px',
                color: expiryInfo.isExpired ? '#721c24' : '#856404',
                marginBottom: '8px'
              }}>
                {expiryInfo.isExpired ? 
                  'Your subscription has expired and you need to renew to continue mining without ads.' :
                  `Your subscription expires in ${expiryInfo.daysUntilExpiry} day${expiryInfo.daysUntilExpiry !== 1 ? 's' : ''}.`
                }
              </div>

              {expiryInfo.expiryDate && (
                <div style={{
                  fontSize: '12px',
                  color: expiryInfo.isExpired ? '#721c24' : '#856404'
                }}>
                  Expiry Date: {new Date(expiryInfo.expiryDate).toLocaleDateString()}
                </div>
              )}

              {expiryInfo.isCrypto && (
                <div style={{
                  fontSize: '12px',
                  color: '#dc3545',
                  marginTop: '8px',
                  fontWeight: '600'
                }}>
                  🔗 Crypto subscriptions don't auto-renew - manual renewal required
                </div>
              )}
            </div>

            <div style={{
              marginBottom: '20px',
              padding: '16px',
              backgroundColor: '#f8f9fa',
              borderRadius: '8px',
              border: '1px solid #e9ecef'
            }}>
              <h3 style={{
                margin: '0 0 8px 0',
                fontSize: '16px',
                fontWeight: '600',
                color: '#495057'
              }}>
                Renewal Benefits
              </h3>
              
              <ul style={{
                margin: '0',
                paddingLeft: '20px',
                fontSize: '14px',
                color: '#6c757d',
                lineHeight: '1.5'
              }}>
                <li>Skip ad verification on mobile</li>
                <li>Skip ad verification on web</li>
                <li>Instant mining access</li>
                <li>On-chain booster rewards for crypto payments</li>
                <li>30-day subscription</li>
              </ul>
            </div>

            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'flex-end'
            }}>
              <button
                onClick={onClose}
                style={{
                  backgroundColor: '#6c757d',
                  borderColor: '#6c757d',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                {expiryInfo.isExpired ? 'Mine with Ads' : 'Remind Later'}
              </button>
              
              <button
                onClick={handleRenew}
                style={{
                  backgroundColor: '#007bff',
                  borderColor: '#007bff',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Renew Subscription
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SubscriptionRenewalModal;
