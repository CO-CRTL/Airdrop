import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { Camera } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import LocationAirdropService, { LocationAirdrop } from '../../services/LocationAirdropService';
import { useAuth } from '../../context/UnifiedAuthContext';
import * as Location from 'expo-location';
import { useTheme } from '../../context/ThemeContext';

interface ARCoinScannerProps {
  onCoinScanned?: (airdrop: LocationAirdrop) => void;
  mode?: 'physical' | 'digital';
}

const ARCoinScanner: React.FC<ARCoinScannerProps> = ({ onCoinScanned, mode }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [nearbyAirdrops, setNearbyAirdrops] = useState<LocationAirdrop[]>([]);
  const [scanning, setScanning] = useState(false);
  const [selectedAirdrop, setSelectedAirdrop] = useState<LocationAirdrop | null>(null);
  const cameraRef = useRef<Camera>(null);
  const airdropService = LocationAirdropService.getInstance();

  useEffect(() => {
    requestPermissions();
  }, []);

  useEffect(() => {
    if (currentLocation) {
      loadNearbyAirdrops();
    }
  }, [currentLocation, mode]);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
    const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
    setHasPermission(cameraStatus === 'granted' && locationStatus === 'granted');

    if (locationStatus === 'granted') {
      const location = await Location.getCurrentPositionAsync({});
      setCurrentLocation({
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      });
    }
  };

  const loadNearbyAirdrops = async () => {
    if (!currentLocation || !user?.userId) return;

    const airdrops = await airdropService.getNearbyAirdrops({
      location: currentLocation,
      radius: 2000, // ~1.2 miles to surface coindrops (>=1 mile)
      mode: mode || 'both',
    });
    setNearbyAirdrops(airdrops);
  };

  const handleScan = async (airdrop: LocationAirdrop) => {
    if (!currentLocation || !user?.userId) {
      Alert.alert('Error', 'Location or user not available');
      return;
    }

    setScanning(true);
    setSelectedAirdrop(airdrop);
    
    try {
      // Capture image for verification
      let cameraScanData: string | undefined;
      if (cameraRef.current && airdrop.requiresCameraScan) {
        // In real implementation, capture actual image
        cameraScanData = 'scan_result';
      }

      const result = await airdropService.scanAndClaimAirdrop({
        userId: user.userId,
        airdropId: airdrop.id,
        userLocation: currentLocation,
        cameraScanData,
        mode: mode || airdrop.mode === 'both' ? undefined : airdrop.mode,
      });

      if (result.success && result.reward) {
        Alert.alert(
          'Success! 🎉', 
          `You claimed ${result.reward.value} ${result.reward.currency}!\n\n${airdrop.coinName || 'Coin'} airdrop collected.`
        );
        onCoinScanned?.(airdrop);
        loadNearbyAirdrops(); // Refresh list
      } else {
        Alert.alert('Failed', result.error || 'Could not claim airdrop');
      }
    } catch (error) {
      console.error('Error scanning coin:', error);
      Alert.alert('Error', 'Failed to scan coin');
    } finally {
      setScanning(false);
      setSelectedAirdrop(null);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>Requesting permissions...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Ionicons name="camera-outline" size={64} color={theme.colors.textSecondary} />
        <Text style={[styles.permissionText, { color: theme.colors.text }]}>
          Camera and location permissions are required
        </Text>
        <TouchableOpacity
          style={[styles.permissionButton, { backgroundColor: theme.colors.primary }]}
          onPress={requestPermissions}
        >
          <Text style={styles.permissionButtonText}>Grant Permissions</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera style={styles.camera} ref={cameraRef} type={Camera.Constants.Type.back}>
        {/* AR Overlay - Floating coin indicators with actual coin images */}
        <View style={styles.overlay}>
          {nearbyAirdrops.map((airdrop, index) => {
            const distance = currentLocation 
              ? airdropService.calculateDistance(currentLocation, airdrop.location)
              : Infinity;
            
            // Calculate AR position (simplified - in real implementation use AR framework)
            const angle = (index * 360) / nearbyAirdrops.length;
            const radius = Math.min(distance / 10, 200); // Scale for display
            
            return (
              <View
                key={airdrop.id}
                style={[
                  styles.coinIndicator,
                  {
                    // Position based on AR coordinates
                    transform: [
                      { translateX: Math.cos(angle * Math.PI / 180) * radius },
                      { translateY: Math.sin(angle * Math.PI / 180) * radius },
                    ],
                  },
                ]}
              >
                {/* Actual Coin Image */}
                {airdrop.coinImage ? (
                  <Image 
                    source={{ uri: airdrop.coinImage }} 
                    style={styles.coinImage}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={[styles.coinPlaceholder, { backgroundColor: theme.colors.primary }]}>
                    <Ionicons name="gift" size={32} color="#fff" />
                  </View>
                )}
                
                {/* Coin Info Overlay */}
                <View style={[styles.coinInfo, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
                  <Text style={styles.coinName} numberOfLines={1}>
                    {airdrop.coinName || airdrop.coinSymbol || 'Coin'}
                  </Text>
                  <Text style={styles.coinValue}>
                    {airdrop.rewardValue} {airdrop.rewardCurrency}
                  </Text>
                  <Text style={styles.coinDistance}>
                    {Math.round(distance)}m
                  </Text>
                  {airdrop.mode !== 'both' && (
                    <View style={styles.modeBadge}>
                      <Text style={styles.modeText}>{airdrop.mode}</Text>
                    </View>
                  )}
                </View>

                {/* Scan Button on Coin */}
                <TouchableOpacity
                  style={[
                    styles.scanCoinButton,
                    { backgroundColor: scanning && selectedAirdrop?.id === airdrop.id ? '#10B981' : 'rgba(255,215,0,0.9)' }
                  ]}
                  onPress={() => handleScan(airdrop)}
                  disabled={scanning || distance > airdrop.scanRadius}
                >
                  {scanning && selectedAirdrop?.id === airdrop.id ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Ionicons name="scan" size={20} color="#000" />
                  )}
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        {/* Mode Indicator */}
        {mode && (
          <View style={[styles.modeIndicator, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
            <Text style={styles.modeIndicatorText}>
              Mode: {mode === 'physical' ? '📍 Physical' : '💻 Digital'}
            </Text>
          </View>
        )}

        {/* Scan Controls */}
        <View style={styles.scanControls}>
          <TouchableOpacity
            style={[
              styles.scanButton,
              { backgroundColor: scanning ? '#10B981' : 'rgba(0,0,0,0.7)' }
            ]}
            onPress={() => {
              if (nearbyAirdrops.length > 0) {
                handleScan(nearbyAirdrops[0]);
              } else {
                Alert.alert('No Coins', 'No airdrop coins found nearby');
              }
            }}
            disabled={scanning || nearbyAirdrops.length === 0}
          >
            {scanning ? (
              <ActivityIndicator size="large" color="#fff" />
            ) : (
              <>
                <Ionicons name="scan" size={48} color="#fff" />
                <Text style={styles.scanButtonText}>
                  Scan Nearest Coin
                </Text>
                {nearbyAirdrops.length > 0 && (
                  <Text style={styles.scanButtonSubtext}>
                    {nearbyAirdrops.length} coin{nearbyAirdrops.length !== 1 ? 's' : ''} nearby
                  </Text>
                )}
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Info Panel */}
        {nearbyAirdrops.length === 0 && (
          <View style={[styles.infoPanel, { backgroundColor: 'rgba(0,0,0,0.7)' }]}>
            <Ionicons name="information-circle" size={24} color="#fff" />
            <Text style={styles.infoText}>
              No airdrop coins found nearby.{'\n'}
              Move around to discover coins!
            </Text>
          </View>
        )}
      </Camera>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    position: 'relative',
  },
  coinIndicator: {
    position: 'absolute',
    top: '40%',
    left: '50%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#FFD700',
  },
  coinPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinInfo: {
    marginTop: 8,
    padding: 6,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
  },
  coinName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  coinValue: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  coinDistance: {
    color: '#fff',
    fontSize: 10,
    marginTop: 2,
  },
  modeBadge: {
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#1E88E5',
  },
  modeText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  scanCoinButton: {
    marginTop: 8,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeIndicator: {
    position: 'absolute',
    top: 50,
    left: 20,
    padding: 8,
    borderRadius: 8,
  },
  modeIndicatorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  scanControls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scanButton: {
    borderRadius: 50,
    padding: 20,
    alignItems: 'center',
    minWidth: 200,
  },
  scanButtonText: {
    color: '#fff',
    marginTop: 8,
    fontSize: 16,
    fontWeight: 'bold',
  },
  scanButtonSubtext: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
    opacity: 0.8,
  },
  infoPanel: {
    position: 'absolute',
    top: 100,
    left: 20,
    right: 20,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 12,
    flex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  permissionButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default ARCoinScanner;


