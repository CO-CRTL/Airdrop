import React, { useState } from 'react';
import { MiningButton } from '../components/MiningButton';

export const HomeScreen: React.FC = () => {
  const [isMining, setIsMining] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [totalClicks, setTotalClicks] = useState(0);

  const handleMiningClick = (clickCount: number) => {
    setTotalClicks(clickCount);
    
    // Send to server every 1000 clicks
    if (clickCount % 1000 === 0) {
      console.log(`Sending ${clickCount} clicks to server for reward processing`);
      // TODO: Call your Lambda function here
    }
  };

  const handleStartMining = () => {
    setIsMining(true);
  };

  const handleStopMining = () => {
    setIsMining(false);
  };

  const handleVerification = () => {
    // Simulate ad verification
    setIsVerified(true);
    console.log('User verified with ad');
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#f8f9fa',
      padding: '1rem'
    }}>
      <div style={{
        maxWidth: '800px',
        margin: '0 auto'
      }}>
        <h1 style={{
          textAlign: 'center',
          marginBottom: '2rem',
          color: '#333'
        }}>CO Mining Dashboard</h1>

        {/* Verification Section */}
        {!isVerified && (
          <div style={{
            backgroundColor: '#fff3cd',
            border: '1px solid #ffeaa7',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '2rem',
            textAlign: 'center'
          }}>
            <h3 style={{ color: '#856404', marginBottom: '1rem' }}>Verification Required</h3>
            <p style={{ color: '#856404', marginBottom: '1rem' }}>
              Please watch an ad to verify your account and start mining CO
            </p>
            <button
              onClick={handleVerification}
              style={{
                backgroundColor: '#ffc107',
                color: '#212529',
                border: 'none',
                padding: '0.75rem 1.5rem',
                borderRadius: '6px',
                fontSize: '1rem',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              Watch Ad & Verify
            </button>
          </div>
        )}

        {/* Mining Section */}
        {isVerified && (
          <div>
            <MiningButton
              onMiningClick={handleMiningClick}
              isVerified={isVerified}
              isMining={isMining}
              onStartMining={handleStartMining}
              onStopMining={handleStopMining}
            />

            {/* Quick Stats */}
            <div style={{
              marginTop: '2rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem'
            }}>
              <div style={{
                backgroundColor: 'white',
                padding: '1rem',
                borderRadius: '8px',
                border: '1px solid #e9ecef',
                textAlign: 'center'
              }}>
                <h4 style={{ color: '#007bff', marginBottom: '0.5rem' }}>Total Clicks</h4>
                <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalClicks}</div>
              </div>
              
              <div style={{
                backgroundColor: 'white',
                padding: '1rem',
                borderRadius: '8px',
                border: '1px solid #e9ecef',
                textAlign: 'center'
              }}>
                <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>Total Rewards</h4>
                <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                  {(totalClicks / 1000 * 0.1).toFixed(1)} CO
                </div>
              </div>
              
              <div style={{
                backgroundColor: 'white',
                padding: '1rem',
                borderRadius: '8px',
                border: '1px solid #e9ecef',
                textAlign: 'center'
              }}>
                <h4 style={{ color: '#ffc107', marginBottom: '0.5rem' }}>Status</h4>
                <div style={{ 
                  fontSize: '1.2rem', 
                  fontWeight: 'bold',
                  color: isMining ? '#28a745' : '#6c757d'
                }}>
                  {isMining ? 'Mining Active' : 'Mining Inactive'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div style={{
          marginTop: '2rem',
          backgroundColor: 'white',
          padding: '1.5rem',
          borderRadius: '8px',
          border: '1px solid #e9ecef'
        }}>
          <h3 style={{ marginBottom: '1rem', color: '#333' }}>How to Mine CO</h3>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ 
                backgroundColor: '#007bff', 
                color: 'white', 
                borderRadius: '50%', 
                width: '24px', 
                height: '24px', 
                display: 'flex', 
    alignItems: 'center', 
                justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 'bold'
              }}>1</span>
              <span>Watch an ad to verify your account</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ 
                backgroundColor: '#007bff', 
                color: 'white', 
                borderRadius: '50%', 
                width: '24px', 
                height: '24px', 
                display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 'bold'
              }}>2</span>
              <span>Click "Start Mining" to begin</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ 
                backgroundColor: '#007bff', 
                color: 'white', 
                borderRadius: '50%', 
                width: '24px', 
                height: '24px', 
                display: 'flex', 
    alignItems: 'center',
    justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 'bold'
              }}>3</span>
              <span>Click the mining area to earn CO (1 click per second max)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ 
                backgroundColor: '#007bff', 
                color: 'white', 
                borderRadius: '50%', 
                width: '24px', 
                height: '24px', 
                display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 'bold'
              }}>4</span>
              <span>Earn 0.1 CO for every 1000 clicks</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};