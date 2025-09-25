import React, { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import SubscriptionService, { SubscriptionPurchase } from '../services/SubscriptionService';
import AdaPriceService from '../services/AdaPriceService';
import SnekPriceService from '../services/SnekPriceService';

interface SubscriptionPurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPurchaseComplete: (subscription: any) => void;
}

export const SubscriptionPurchaseModal: React.FC<SubscriptionPurchaseModalProps> = ({
  isOpen,
  onClose,
  onPurchaseComplete
}) => {
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [purchaseResult, setPurchaseResult] = useState<SubscriptionPurchase | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'ada' | 'snek'>('stripe');
  const [adaPrice, setAdaPrice] = useState<{ adaAmount: number; gbpPrice: number; adaPrice: number } | null>(null);
  const [snekPrice, setSnekPrice] = useState<{ snekAmount: number; gbpPrice: number; snekPrice: number } | null>(null);
  const [isLoadingPrice, setIsLoadingPrice] = useState(false);

  // Load prices when modal opens
  useEffect(() => {
    if (isOpen && Platform.OS === 'web') {
      loadPrices();
    }
  }, [isOpen]);

  const loadPrices = async () => {
    setIsLoadingPrice(true);
    try {
      const subscriptionService = SubscriptionService.getInstance();
      
      // Load both ADA and SNEK prices
      const [adaPriceInfo, snekPriceInfo] = await Promise.all([
        subscriptionService.getAdaPriceForSubscription(),
        subscriptionService.getSnekPriceForSubscription()
      ]);
      
      setAdaPrice(adaPriceInfo);
      setSnekPrice(snekPriceInfo);
    } catch (error) {
      console.error('Error loading prices:', error);
    } finally {
      setIsLoadingPrice(false);
    }
  };

  const handlePurchase = async () => {
    setIsPurchasing(true);
    setPurchaseResult(null);

    try {
      const subscriptionService = SubscriptionService.getInstance();
      let result: SubscriptionPurchase;
      
      if (paymentMethod === 'ada') {
        // For ADA payments, we need the user's wallet address
        // In production, this would be obtained from wallet connection
        const userWalletAddress = 'user-wallet-address'; // This should come from wallet connection
        result = await subscriptionService.purchaseSubscriptionWithAda('current-user-id', userWalletAddress);
      } else if (paymentMethod === 'snek') {
        // For SNEK payments (100% burnt), we need the user's wallet address
        const userWalletAddress = 'user-wallet-address'; // This should come from wallet connection
        result = await subscriptionService.purchaseSubscriptionWithSnek('current-user-id', userWalletAddress);
      } else {
        result = await subscriptionService.purchaseSubscription('current-user-id', 'stripe');
      }

      setPurchaseResult(result);

      if (result.success && result.subscription) {
        onPurchaseComplete(result.subscription);
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    } catch (error) {
      console.error('Purchase error:', error);
      setPurchaseResult({
        success: false,
        error: error instanceof Error ? error.message : 'Purchase failed'
      });
    } finally {
      setIsPurchasing(false);
    }
  };

  if (!isOpen) return null;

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
          color: '#333'
        }}>
          Subscribe to CO
        </h2>

        {/* Payment Method Selection */}
        {Platform.OS === 'web' && (
          <div style={{
            marginBottom: '20px',
            padding: '12px',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
            border: '1px solid #e9ecef'
          }}>
            <div style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#495057',
              marginBottom: '8px'
            }}>
              Payment Method
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setPaymentMethod('stripe')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `2px solid ${paymentMethod === 'stripe' ? '#007bff' : '#e9ecef'}`,
                  backgroundColor: paymentMethod === 'stripe' ? '#e7f3ff' : 'white',
                  color: paymentMethod === 'stripe' ? '#007bff' : '#6c757d',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500'
                }}
              >
                💳 Card (£1)
              </button>
              <button
                onClick={() => setPaymentMethod('ada')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `2px solid ${paymentMethod === 'ada' ? '#007bff' : '#e9ecef'}`,
                  backgroundColor: paymentMethod === 'ada' ? '#e7f3ff' : 'white',
                  color: paymentMethod === 'ada' ? '#007bff' : '#6c757d',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500'
                }}
              >
                ₳ ADA
              </button>
              <button
                onClick={() => setPaymentMethod('snek')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `2px solid ${paymentMethod === 'snek' ? '#007bff' : '#e9ecef'}`,
                  backgroundColor: paymentMethod === 'snek' ? '#e7f3ff' : 'white',
                  color: paymentMethod === 'snek' ? '#007bff' : '#6c757d',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500'
                }}
              >
                🐍 SNEK (Burn)
              </button>
            </div>
          </div>
        )}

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
            Sub - £1/month
          </h3>
          
          {/* ADA Price Display */}
          {paymentMethod === 'ada' && (
            <div style={{
              marginBottom: '12px',
              padding: '8px 12px',
              backgroundColor: '#e7f3ff',
              borderRadius: '6px',
              border: '1px solid #b3d9ff'
            }}>
              {isLoadingPrice ? (
                <div style={{ fontSize: '14px', color: '#6c757d' }}>
                  Loading ADA price...
                </div>
              ) : adaPrice ? (
                <div style={{ fontSize: '14px', color: '#004085' }}>
                  <strong>₳{adaPrice.adaAmount.toFixed(2)} ADA</strong> 
                  <span style={{ marginLeft: '8px', color: '#6c757d' }}>
                    (≈ £{adaPrice.gbpPrice.toFixed(2)})
                  </span>
                </div>
              ) : (
                <div style={{ fontSize: '14px', color: '#dc3545' }}>
                  Unable to load ADA price
                </div>
              )}
            </div>
          )}

          {/* SNEK Price Display */}
          {paymentMethod === 'snek' && (
            <div style={{
              marginBottom: '12px',
              padding: '8px 12px',
              backgroundColor: '#fff3cd',
              borderRadius: '6px',
              border: '1px solid #ffeaa7'
            }}>
              {isLoadingPrice ? (
                <div style={{ fontSize: '14px', color: '#6c757d' }}>
                  Loading SNEK price...
                </div>
              ) : snekPrice ? (
                <div style={{ fontSize: '14px', color: '#856404' }}>
                  <strong>🐍 {snekPrice.snekAmount.toLocaleString()} SNEK</strong> 
                  <span style={{ marginLeft: '8px', color: '#6c757d' }}>
                    (≈ £{snekPrice.gbpPrice.toFixed(2)})
                  </span>
                  <div style={{ fontSize: '12px', color: '#dc3545', marginTop: '4px', fontWeight: '600' }}>
                    ⚠️ 100% BURNT - Tokens will be permanently destroyed
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '14px', color: '#dc3545' }}>
                  Unable to load SNEK price
                </div>
              )}
            </div>
          )}
          
          <ul style={{
            margin: '0',
            paddingLeft: '20px',
            fontSize: '14px',
            color: '#6c757d',
            lineHeight: '1.5'
          }}>
            <li>Skip ad verification on mobile</li>
            <li>Skip ad verification on web</li>
            <li>Still need on-chain verification on web</li>
            <li>Instant mining access</li>
            <li>30-day subscription</li>
          </ul>
        </div>

        {purchaseResult && (
          <div style={{
            marginBottom: '16px',
            padding: '12px',
            borderRadius: '6px',
            backgroundColor: purchaseResult.success ? '#d4edda' : '#f8d7da',
            border: `1px solid ${purchaseResult.success ? '#c3e6cb' : '#f5c6cb'}`,
            color: purchaseResult.success ? '#155724' : '#721c24',
            fontSize: '14px'
          }}>
            {purchaseResult.success ? (
              <div>
                <strong>✅ Subscription Activated!</strong>
                <div style={{ marginTop: '4px' }}>
                  You can now mine without watching ads!
                </div>
              </div>
            ) : (
              <div>
                <strong>❌ Purchase Failed</strong>
                <div style={{ marginTop: '4px' }}>
                  {purchaseResult.error}
                </div>
              </div>
            )}
          </div>
        )}

        <div style={{
          display: 'flex',
          gap: '12px',
          justifyContent: 'flex-end',
          alignItems: 'center'
        }}>
          {(paymentMethod === 'ada' || paymentMethod === 'snek') && (
            <button
              onClick={loadPrices}
              disabled={isLoadingPrice}
              style={{
                padding: '8px 12px',
                borderRadius: '6px',
                border: '1px solid #6c757d',
                backgroundColor: 'white',
                color: '#6c757d',
                cursor: isLoadingPrice ? 'not-allowed' : 'pointer',
                opacity: isLoadingPrice ? 0.6 : 1,
                fontSize: '12px'
              }}
            >
              {isLoadingPrice ? 'Refreshing...' : '🔄 Refresh Price'}
            </button>
          )}
          
          <button
            onClick={onClose}
            disabled={isPurchasing}
            style={{
              backgroundColor: '#6c757d',
              borderColor: '#6c757d',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              cursor: isPurchasing ? 'not-allowed' : 'pointer',
              opacity: isPurchasing ? 0.6 : 1
            }}
          >
            Cancel
          </button>
          
          <button
            onClick={handlePurchase}
            disabled={isPurchasing || (paymentMethod === 'ada' && !adaPrice) || (paymentMethod === 'snek' && !snekPrice)}
            style={{
              backgroundColor: paymentMethod === 'snek' ? '#dc3545' : '#007bff',
              borderColor: paymentMethod === 'snek' ? '#dc3545' : '#007bff',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              cursor: (isPurchasing || (paymentMethod === 'ada' && !adaPrice) || (paymentMethod === 'snek' && !snekPrice)) ? 'not-allowed' : 'pointer',
              opacity: (isPurchasing || (paymentMethod === 'ada' && !adaPrice) || (paymentMethod === 'snek' && !snekPrice)) ? 0.6 : 1
            }}
          >
            {isPurchasing ? 'Processing...' : 
             paymentMethod === 'ada' ? 
               (adaPrice ? `Pay ₳${adaPrice.adaAmount.toFixed(2)} ADA` : 'Loading...') : 
             paymentMethod === 'snek' ?
               (snekPrice ? `Burn 🐍 ${snekPrice.snekAmount.toLocaleString()} SNEK` : 'Loading...') :
               'Subscribe for £1'}
          </button>
        </div>

        <div style={{
          marginTop: '16px',
          fontSize: '12px',
          color: '#6c757d',
          textAlign: 'center'
        }}>
          {paymentMethod === 'ada' ? 
            'Payment processed on Cardano blockchain' : 
          paymentMethod === 'snek' ?
            'SNEK tokens will be permanently burnt on Cardano blockchain' :
            'Payment processed securely via Stripe'
          }
        </div>
      </div>
    </div>
  );
};

export default SubscriptionPurchaseModal;
