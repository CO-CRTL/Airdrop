import React, { useEffect, useState } from 'react';
import { Button } from '@aws-amplify/ui-react';
import { useClickManager } from '../hooks/useClickManager';
import { Platform } from 'react-native';

interface MiningButtonProps {
  onMiningClick: (clickCount: number) => void;
  isVerified: boolean;
  maxClicksPerSecond?: number;
  isMining?: boolean;
  onStartMining?: () => void;
  onStopMining?: () => void;
}

export const MiningButton: React.FC<MiningButtonProps> = ({
  onMiningClick,
  isVerified,
  maxClicksPerSecond = 1,
  isMining = false,
  onStartMining,
  onStopMining
}) => {
  const { 
    canClick, 
    clickCount, 
    handleClick, 
    timeUntilNextClick, 
    isRateLimited,
    progressToNextReward,
    clicksToNextReward,
    currentReward
  } = useClickManager(maxClicksPerSecond);

  const [periodicAdAvailable, setPeriodicAdAvailable] = useState(false);
  const [timeUntilNextAd, setTimeUntilNextAd] = useState(0);

  // Initialize periodic ad system for web
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const initializePeriodicAds = async () => {
      try {
        const PeriodicAdService = (await import('../services/PeriodicAdService')).default;
        const periodicAdService = PeriodicAdService.getInstance();
        
        // Check initial ad availability
        setPeriodicAdAvailable(periodicAdService.isAdAvailable());
        
        // Update time until next ad
        const updateTimeUntilNextAd = () => {
          const timeLeft = periodicAdService.getTimeUntilNextAd();
          setTimeUntilNextAd(timeLeft);
        };
        
        updateTimeUntilNextAd();
        const interval = setInterval(updateTimeUntilNextAd, 1000);
        
        // Listen for periodic ad availability
        const handleAdAvailable = () => {
          setPeriodicAdAvailable(true);
        };
        
        window.addEventListener('periodicAdAvailable', handleAdAvailable);
        
        return () => {
          clearInterval(interval);
          window.removeEventListener('periodicAdAvailable', handleAdAvailable);
        };
      } catch (error) {
        console.error('Error initializing periodic ads:', error);
      }
    };

    initializePeriodicAds();
  }, []);

  const handleMiningClick = () => {
    if (!isVerified) {
      // Only show this warning once
      if (!localStorage.getItem('verification-warning-shown')) {
        alert('Please verify with ad first!');
        localStorage.setItem('verification-warning-shown', 'true');
      }
      return;
    }

    // Try to process click
    const wasProcessed = handleClick();
    
    if (wasProcessed) {
      onMiningClick(clickCount);
    }
    // If not processed, silently ignore (no warning)
  };

  const handleStartMining = () => {
    if (onStartMining) {
      onStartMining();
    }
  };

  const handleStopMining = () => {
    if (onStopMining) {
      onStopMining();
    }
  };

  const getButtonText = () => {
    if (!isVerified) return 'Verify First';
    if (!isMining) return 'Start Mining';
    if (canClick) return 'Click to Mine';
    return `Wait ${timeUntilNextClick}s`;
  };

  const formatTimeUntilNextAd = (milliseconds: number) => {
    const minutes = Math.floor(milliseconds / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getButtonStyle = () => {
    if (!isVerified) return { opacity: 0.6 };
    if (isRateLimited) return { 
      transform: 'scale(0.95)', 
      transition: 'transform 0.1s ease',
      backgroundColor: '#ff6b6b' 
    };
    if (!canClick) return { opacity: 0.8 };
    return {};
  };

  if (!isMining) {
  return (
      <div className="mining-button-container">
        <Button
          onClick={handleStartMining}
          disabled={!isVerified}
          className="mining-button start-button"
        >
          {getButtonText()}
        </Button>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
    alignItems: 'center',
      gap: '1rem',
      padding: '1rem',
      backgroundColor: '#f8f9fa',
      borderRadius: '12px',
      border: '1px solid #e9ecef'
    }}>
      {/* Progress Bar */}
      <div style={{
        width: '100%',
        maxWidth: '300px'
      }}>
        <div style={{
          width: '100%',
          height: '20px',
          backgroundColor: '#e9ecef',
          borderRadius: '10px',
          overflow: 'hidden',
          marginBottom: '8px'
        }}>
          <div 
            style={{ 
              width: `${progressToNextReward}%`,
              height: '100%',
              backgroundColor: '#28a745',
              transition: 'width 0.3s ease',
              borderRadius: '10px'
            }}
          />
        </div>
        <div style={{
          textAlign: 'center',
          fontSize: '0.9rem',
          color: '#6c757d',
          fontWeight: '500'
        }}>
          {clicksToNextReward} clicks to next 0.1 CO
        </div>
      </div>

      {/* Mining Area */}
      <div 
        style={{
          width: '200px',
          height: '200px',
          backgroundColor: isRateLimited ? '#ff6b6b' : '#007bff',
          borderRadius: '50%',
          display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
          cursor: canClick ? 'pointer' : 'not-allowed',
          transition: 'all 0.2s ease',
          transform: isRateLimited ? 'scale(0.95)' : 'scale(1)',
          opacity: canClick ? 1 : 0.8,
          boxShadow: '0 4px 15px rgba(0, 123, 255, 0.3)'
        }}
        onClick={handleMiningClick}
      >
        <div style={{
          textAlign: 'center',
          color: 'white'
        }}>
          <div style={{
            fontSize: '3rem',
            marginBottom: '0.5rem'
          }}>⛏️</div>
          <div style={{
            fontSize: '1.1rem',
            fontWeight: 'bold',
            marginBottom: '0.25rem'
          }}>{getButtonText()}</div>
          {isRateLimited && (
            <div style={{
              fontSize: '0.8rem',
              opacity: 0.8,
              animation: 'pulse 0.5s ease-in-out'
            }}>⏱️ Too fast!</div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '1rem',
        width: '100%',
        maxWidth: '300px'
      }}>
        <div style={{
          textAlign: 'center',
          padding: '0.5rem',
          backgroundColor: 'white',
          borderRadius: '8px',
          border: '1px solid #e9ecef'
        }}>
          <div style={{
            fontSize: '0.8rem',
            color: '#6c757d',
            marginBottom: '0.25rem'
          }}>Clicks</div>
          <div style={{
            fontSize: '1.2rem',
            fontWeight: 'bold',
            color: '#007bff'
          }}>{clickCount}</div>
        </div>
        <div style={{
          textAlign: 'center',
          padding: '0.5rem',
          backgroundColor: 'white',
          borderRadius: '8px',
          border: '1px solid #e9ecef'
        }}>
          <div style={{
            fontSize: '0.8rem',
            color: '#6c757d',
            marginBottom: '0.25rem'
          }}>Rewards</div>
          <div style={{
            fontSize: '1.2rem',
    fontWeight: 'bold',
            color: '#28a745'
          }}>{currentReward.toFixed(1)} CO</div>
        </div>
        <div style={{
    textAlign: 'center',
          padding: '0.5rem',
          backgroundColor: 'white',
          borderRadius: '8px',
          border: '1px solid #e9ecef'
        }}>
          <div style={{
            fontSize: '0.8rem',
            color: '#6c757d',
            marginBottom: '0.25rem'
          }}>Progress</div>
          <div style={{
            fontSize: '1.2rem',
            fontWeight: 'bold',
            color: '#ffc107'
          }}>{progressToNextReward.toFixed(1)}%</div>
        </div>
      </div>

      {/* Periodic Ad Container (Web only) */}
      {Platform.OS === 'web' && (
        <div style={{
          width: '100%',
          maxWidth: '400px',
          marginTop: '1rem',
          padding: '1rem',
          backgroundColor: 'white',
          borderRadius: '8px',
          border: '1px solid #e9ecef'
        }}>
          <div style={{
            fontSize: '0.9rem',
            fontWeight: 'bold',
            color: '#495057',
            marginBottom: '0.5rem',
            textAlign: 'center'
          }}>
            Periodic Ad (Every 10-30 mins)
          </div>
          
          {periodicAdAvailable ? (
            <div style={{
              textAlign: 'center',
              padding: '0.5rem',
              backgroundColor: '#d4edda',
              color: '#155724',
              borderRadius: '4px',
              marginBottom: '0.5rem'
            }}>
              ✅ Ad Available! Click to earn extra rewards
            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '0.5rem',
              backgroundColor: '#f8d7da',
              color: '#721c24',
              borderRadius: '4px',
              marginBottom: '0.5rem'
            }}>
              ⏰ Next ad in: {formatTimeUntilNextAd(timeUntilNextAd)}
            </div>
          )}
          
          <div id="periodic-ad-container" style={{
            width: '100%',
            minHeight: '250px',
            backgroundColor: '#f8f9fa',
            borderRadius: '4px',
            border: '2px dashed #dee2e6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#6c757d',
            fontSize: '0.9rem'
          }}>
            {periodicAdAvailable ? 'Ad will appear here when clicked' : 'Ad not available yet'}
          </div>
        </div>
      )}

      {/* Stop Button */}
      <Button
        onClick={handleStopMining}
        size="small"
        style={{
          backgroundColor: '#dc3545',
          borderColor: '#dc3545',
          color: 'white',
          padding: '0.5rem 1rem',
          borderRadius: '6px',
          border: 'none',
          cursor: 'pointer',
          fontSize: '0.9rem'
        }}
      >
        Stop Mining
      </Button>
    </div>
  );
};