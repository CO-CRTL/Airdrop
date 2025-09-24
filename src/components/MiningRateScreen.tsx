import React, { useState, useEffect } from 'react';
import { generateClient } from 'aws-amplify/data';
import { useClickManager } from '../hooks/useClickManager';
import { MiningButton } from './MiningButton';

interface MiningStats {
  steps: number;
  clicks: number;
  base: {
    online: number;
    walking: number;
    clicking: number;
    total: number;
  };
  boosters: {
    circleOfTrust: number;
    connect: number;
    total: number;
  };
  bonuses: {
    bonds: number;
    streak: number;
    total: number;
  };
  finalRate: number;
}

export const MiningRateScreen: React.FC = () => {
  const [isMining, setIsMining] = useState(false);
  const [miningStats, setMiningStats] = useState<MiningStats | null>(null);
  const [steps, setSteps] = useState(0);
  const [isVerified, setIsVerified] = useState(false);
  
  const { 
    clickCount, 
    progressToNextReward, 
    clicksToNextReward,
    currentReward 
  } = useClickManager(1);

  // Simulate step counting (in real app, this would come from device sensors)
  useEffect(() => {
    if (isMining) {
      const interval = setInterval(() => {
        setSteps(prev => prev + Math.floor(Math.random() * 3)); // Random step increment
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isMining]);

  // Calculate mining stats
  useEffect(() => {
    if (isMining) {
      const stats = calculateMiningStats(steps, clickCount, isVerified);
      setMiningStats(stats);
    }
  }, [steps, clickCount, isVerified, isMining]);

  const calculateMiningStats = (steps: number, clicks: number, verified: boolean): MiningStats => {
    // Base calculations
    const onlineReward = verified ? 10 : 0;
    const walkingReward = Math.min(Math.floor(steps / 1000) * 0.1, 10);
    const clickingReward = Math.min(Math.floor(clicks / 1000) * 0.1, 10);
    const baseTotal = onlineReward + walkingReward + clickingReward;

    // Booster calculations (simplified for demo)
    const circleOfTrustBooster = 1.0; // Assume 7 members
    const connectBooster = 1.0; // Assume wallet connected
    const boosterTotal = 1.0 + circleOfTrustBooster + connectBooster;

    // Bonus calculations (simplified for demo)
    const bondsBonus = 0.5; // 50% from bonds
    const streakBonus = 0.3; // 30% from streak
    const bonusTotal = 1.0 + bondsBonus + streakBonus;

    const finalRate = baseTotal * boosterTotal * bonusTotal;

    return {
      steps,
      clicks,
      base: {
        online: onlineReward,
        walking: walkingReward,
        clicking: clickingReward,
        total: baseTotal
      },
      boosters: {
        circleOfTrust: circleOfTrustBooster,
        connect: connectBooster,
        total: boosterTotal
      },
      bonuses: {
        bonds: bondsBonus,
        streak: streakBonus,
        total: bonusTotal
      },
      finalRate
    };
  };

  const handleStartMining = () => {
    setIsMining(true);
    setSteps(0);
  };

  const handleStopMining = () => {
    setIsMining(false);
  };

  const handleMiningClick = (clickCount: number) => {
    // Handle click - already processed by useClickManager
  };

  const stepsProgress = (steps % 1000) / 10; // Progress to next 0.1 CO from steps
  const clicksProgress = (clickCount % 1000) / 10; // Progress to next 0.1 CO from clicks

  return (
    <div style={{
      padding: '1rem',
      maxWidth: '600px',
      margin: '0 auto',
      backgroundColor: '#f8f9fa',
      borderRadius: '12px'
    }}>
      <h2 style={{
        textAlign: 'center',
        marginBottom: '2rem',
        color: '#333'
      }}>Mining Rate Dashboard</h2>

      {/* Mining Button */}
      <MiningButton
        onMiningClick={handleMiningClick}
        isVerified={isVerified}
        isMining={isMining}
        onStartMining={handleStartMining}
        onStopMining={handleStopMining}
      />

      {/* Stats Grid */}
      {miningStats && (
        <div style={{
          marginTop: '2rem',
          display: 'grid',
          gap: '1rem'
        }}>
          {/* Base Stats */}
          <div style={{
            backgroundColor: 'white',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #e9ecef'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#007bff' }}>Base Rewards</h3>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Online (Verified):</span>
                <span style={{ fontWeight: 'bold' }}>{miningStats.base.online} CO</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Walking:</span>
                <span style={{ fontWeight: 'bold' }}>{miningStats.base.walking.toFixed(1)} CO</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Clicking:</span>
                <span style={{ fontWeight: 'bold' }}>{miningStats.base.clicking.toFixed(1)} CO</span>
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                paddingTop: '0.5rem',
                borderTop: '1px solid #e9ecef',
                fontWeight: 'bold',
                fontSize: '1.1rem'
              }}>
                <span>Base Total:</span>
                <span>{miningStats.base.total.toFixed(1)} CO</span>
              </div>
            </div>
          </div>

          {/* Boosters */}
          <div style={{
            backgroundColor: 'white',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #e9ecef'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#28a745' }}>Boosters</h3>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Circle of Trust (7 members):</span>
                <span style={{ fontWeight: 'bold' }}>+{miningStats.boosters.circleOfTrust}x</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Wallet Connected:</span>
                <span style={{ fontWeight: 'bold' }}>+{miningStats.boosters.connect}x</span>
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                paddingTop: '0.5rem',
                borderTop: '1px solid #e9ecef',
                fontWeight: 'bold'
              }}>
                <span>Total Multiplier:</span>
                <span>{miningStats.boosters.total}x</span>
              </div>
            </div>
          </div>

          {/* Bonuses */}
          <div style={{
            backgroundColor: 'white',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #e9ecef'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#ffc107' }}>Bonuses</h3>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Bonds (50 online):</span>
                <span style={{ fontWeight: 'bold' }}>+{(miningStats.bonuses.bonds * 100).toFixed(0)}%</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Streak (30 days):</span>
                <span style={{ fontWeight: 'bold' }}>+{(miningStats.bonuses.streak * 100).toFixed(0)}%</span>
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                paddingTop: '0.5rem',
                borderTop: '1px solid #e9ecef',
                fontWeight: 'bold'
              }}>
                <span>Total Bonus:</span>
                <span>+{((miningStats.bonuses.total - 1) * 100).toFixed(0)}%</span>
              </div>
            </div>
          </div>

          {/* Progress Bars */}
          <div style={{
            backgroundColor: 'white',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #e9ecef'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#6c757d' }}>Progress to Next Rewards</h3>
            
            {/* Steps Progress */}
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Steps Progress</span>
                <span>{stepsProgress.toFixed(1)}%</span>
              </div>
              <div style={{
                width: '100%',
                height: '12px',
                backgroundColor: '#e9ecef',
                borderRadius: '6px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${stepsProgress}%`,
                  height: '100%',
                  backgroundColor: '#28a745',
                  transition: 'width 0.3s ease'
                }} />
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6c757d', marginTop: '0.25rem' }}>
                {1000 - (steps % 1000)} steps to next 0.1 CO
              </div>
            </div>

            {/* Clicks Progress */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>Clicks Progress</span>
                <span>{clicksProgress.toFixed(1)}%</span>
              </div>
              <div style={{
                width: '100%',
                height: '12px',
                backgroundColor: '#e9ecef',
                borderRadius: '6px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${clicksProgress}%`,
                  height: '100%',
                  backgroundColor: '#007bff',
                  transition: 'width 0.3s ease'
                }} />
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6c757d', marginTop: '0.25rem' }}>
                {clicksToNextReward} clicks to next 0.1 CO
              </div>
            </div>
          </div>

          {/* Final Rate */}
          <div style={{
            backgroundColor: '#007bff',
            color: 'white',
            padding: '1rem',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Current Mining Rate</h3>
            <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
              {miningStats.finalRate.toFixed(2)} CO/hour
            </div>
            <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>
              Base: {miningStats.base.total.toFixed(1)} × Boosters: {miningStats.boosters.total}x × Bonuses: {miningStats.bonuses.total.toFixed(1)}x
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
