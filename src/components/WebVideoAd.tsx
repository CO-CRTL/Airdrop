import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

interface WebVideoAdProps {
  adUnitId: string;
  onAdComplete?: (success: boolean) => void;
  onAdError?: (error: string) => void;
}

const WebVideoAd: React.FC<WebVideoAdProps> = ({ 
  adUnitId, 
  onAdComplete, 
  onAdError 
}) => {
  const adRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const loadAdSenseAd = async () => {
      try {
        // Ensure AdSense script is loaded
        if (!window.adsbygoogle) {
          await loadAdSenseScript();
        }

        // Create the ad element
        if (adRef.current) {
          const adElement = document.createElement('ins');
          adElement.className = 'adsbygoogle';
          adElement.style.display = 'block';
          adElement.setAttribute('data-ad-client', 'ca-pub-3940256099942544'); // Test publisher ID
          adElement.setAttribute('data-ad-slot', adUnitId);
          adElement.setAttribute('data-ad-format', 'auto');
          adElement.setAttribute('data-full-width-responsive', 'true');

          adRef.current.appendChild(adElement);

          // Push the ad to AdSense
          try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
            setIsLoaded(true);
            console.log('AdSense video ad loaded');
          } catch (error) {
            console.error('Error pushing ad to AdSense:', error);
            onAdError?.('Failed to load ad');
          }
        }
      } catch (error) {
        console.error('Error loading AdSense ad:', error);
        onAdError?.('Failed to initialize ad');
      }
    };

    loadAdSenseAd();
  }, [adUnitId, onAdError]);

  const loadAdSenseScript = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') {
        reject(new Error('Window not available'));
        return;
      }

      // Check if script already exists
      if (document.querySelector('script[src*="adsbygoogle.js"]')) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
      script.crossOrigin = 'anonymous';
      
      script.onload = () => {
        console.log('AdSense script loaded');
        resolve();
      };
      
      script.onerror = () => {
        console.error('Failed to load AdSense script');
        reject(new Error('Failed to load AdSense script'));
      };
      
      document.head.appendChild(script);
    });
  };

  const handleAdComplete = () => {
    setIsCompleted(true);
    onAdComplete?.(true);
  };

  if (Platform.OS !== 'web') {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Video ads not supported on this platform</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Watch Video Ad</Text>
      <Text style={styles.subtitle}>Complete the ad to earn mining rewards</Text>
      
      <View style={styles.adContainer}>
        <div 
          ref={adRef}
          style={{
            width: '100%',
            minHeight: '250px',
            backgroundColor: '#f0f0f0',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid #ddd'
          }}
        >
          {!isLoaded && (
            <div style={{ textAlign: 'center', color: '#666' }}>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>📺</div>
              <div>Loading video ad...</div>
            </div>
          )}
        </div>
      </View>

      {isLoaded && !isCompleted && (
        <button
          onClick={handleAdComplete}
          style={{
            background: '#3154A5',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '16px',
            cursor: 'pointer',
            marginTop: '16px'
          }}
        >
          Complete Ad (Test)
        </button>
      )}

      {isCompleted && (
        <View style={styles.completedContainer}>
          <Text style={styles.completedText}>✅ Ad completed successfully!</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  adContainer: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 16,
  },
  completedContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
  },
  completedText: {
    fontSize: 16,
    color: '#16A34A',
    fontWeight: '600',
    textAlign: 'center',
  },
  text: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default WebVideoAd;
