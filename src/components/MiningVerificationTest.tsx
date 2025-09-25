import React, { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import { Button } from '@aws-amplify/ui-react';
import MiningVerificationService from '../services/MiningVerificationService';
import AdService from '../services/AdService';

interface VerificationTestProps {
  onVerificationComplete?: (success: boolean) => void;
}

export const MiningVerificationTest: React.FC<VerificationTestProps> = ({
  onVerificationComplete
}) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<string>('');
  const [adStatus, setAdStatus] = useState<string>('');

  const handleMiningVerification = async () => {
    setIsVerifying(true);
    setVerificationResult('');
    setAdStatus('');

    try {
      const verificationService = MiningVerificationService.getInstance();
      
      if (Platform.OS === 'web') {
        setAdStatus('Verifying with on-chain transaction...');
        const result = await verificationService.verifyMining();
        
        if (result.success) {
          setVerificationResult(`✅ Web verification successful! Transaction: ${result.transactionHash}`);
          setAdStatus('Transaction completed successfully');
        } else {
          setVerificationResult(`❌ Web verification failed: ${result.error}`);
          setAdStatus('Transaction failed');
        }
      } else {
        setAdStatus('Loading AdMob ad...');
        const adService = AdService.getInstance();
        const adCompleted = await adService.showRewardedAd();
        
        if (adCompleted) {
          setAdStatus('Ad completed successfully!');
          const result = await verificationService.verifyMining();
          
          if (result.success) {
            setVerificationResult(`✅ Mobile verification successful! Ad watched and verified.`);
          } else {
            setVerificationResult(`❌ Mobile verification failed: ${result.error}`);
          }
        } else {
          setVerificationResult(`❌ Ad not completed - verification failed`);
          setAdStatus('Ad verification failed');
        }
      }
      
      onVerificationComplete?.(verificationResult.includes('✅'));
    } catch (error) {
      console.error('Verification error:', error);
      setVerificationResult(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setAdStatus('Error occurred');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleClickingScoreAd = async () => {
    setIsVerifying(true);
    setVerificationResult('');
    setAdStatus('');

    try {
      const verificationService = MiningVerificationService.getInstance();
      const result = await verificationService.showClickingScoreAd();
      
      if (result.success) {
        setVerificationResult(`✅ Clicking score ad displayed successfully!`);
        setAdStatus('Periodic ad shown');
      } else {
        setVerificationResult(`❌ Clicking score ad failed: ${result.error}`);
        setAdStatus('Ad not available');
      }
    } catch (error) {
      console.error('Clicking score ad error:', error);
      setVerificationResult(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setAdStatus('Error occurred');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div style={{
      padding: '20px',
      backgroundColor: '#f8f9fa',
      borderRadius: '12px',
      border: '1px solid #dee2e6',
      maxWidth: '600px',
      margin: '20px auto'
    }}>
      <h3 style={{ textAlign: 'center', marginBottom: '20px', color: '#495057' }}>
        Mining Verification Test
      </h3>
      
      <div style={{ marginBottom: '20px' }}>
        <p style={{ fontSize: '14px', color: '#6c757d', marginBottom: '10px' }}>
          <strong>Platform:</strong> {Platform.OS}
        </p>
        <p style={{ fontSize: '14px', color: '#6c757d', marginBottom: '20px' }}>
          {Platform.OS === 'web' 
            ? 'Web: Requires on-chain transaction fee for mining verification'
            : 'Mobile: Requires AdMob rewarded ad for mining verification'
          }
        </p>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <Button
          onClick={handleMiningVerification}
          disabled={isVerifying}
          style={{
            backgroundColor: '#007bff',
            borderColor: '#007bff',
            color: 'white',
            padding: '10px 20px',
            borderRadius: '6px',
            border: 'none',
            cursor: isVerifying ? 'not-allowed' : 'pointer',
            opacity: isVerifying ? 0.6 : 1
          }}
        >
          {isVerifying ? 'Verifying...' : 'Test Mining Verification'}
        </Button>

        <Button
          onClick={handleClickingScoreAd}
          disabled={isVerifying}
          style={{
            backgroundColor: '#28a745',
            borderColor: '#28a745',
            color: 'white',
            padding: '10px 20px',
            borderRadius: '6px',
            border: 'none',
            cursor: isVerifying ? 'not-allowed' : 'pointer',
            opacity: isVerifying ? 0.6 : 1
          }}
        >
          {isVerifying ? 'Loading...' : 'Test Periodic Ad'}
        </Button>
      </div>

      {adStatus && (
        <div style={{
          padding: '10px',
          backgroundColor: '#e7f3ff',
          border: '1px solid #b3d9ff',
          borderRadius: '6px',
          marginBottom: '10px',
          fontSize: '14px',
          color: '#004085'
        }}>
          <strong>Status:</strong> {adStatus}
        </div>
      )}

      {verificationResult && (
        <div style={{
          padding: '10px',
          backgroundColor: verificationResult.includes('✅') ? '#d4edda' : '#f8d7da',
          border: `1px solid ${verificationResult.includes('✅') ? '#c3e6cb' : '#f5c6cb'}`,
          borderRadius: '6px',
          fontSize: '14px',
          color: verificationResult.includes('✅') ? '#155724' : '#721c24'
        }}>
          <strong>Result:</strong> {verificationResult}
        </div>
      )}

      <div style={{ marginTop: '20px', fontSize: '12px', color: '#6c757d' }}>
        <p><strong>Test Ad IDs:</strong></p>
        <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
          <li>iOS: ca-app-pub-3940256099942544/1712485313 (Test)</li>
          <li>Android: ca-app-pub-3940256099942544/5224354917 (Test)</li>
          <li>Web: 1629515434 (Real AdSense) / ca-app-pub-3940256099942544/6300978111 (Test)</li>
        </ul>
      </div>
    </div>
  );
};

export default MiningVerificationTest;
