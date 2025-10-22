/**
 * Fair Airdrop System
 * Main component for the Fair and 100% On-Chain Airdrop System
 * 
 * Features:
 * - Active sign management
 * - Queue position tracking
 * - PY distribution
 * - Airdrop creation and processing
 * - Real-time progress visualization
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import FairAirdropProgressChart from './FairAirdropProgressChart';
import ActiveSignService from '../services/ActiveSignService';
import FairAirdropQueueService from '../services/FairAirdropQueueService';
import MultiTokenAirdropService from '../services/MultiTokenAirdropService';

interface FairAirdropSystemProps {
  userId: string;
  walletAddress?: string;
  onStatusChange?: (status: string) => void;
}

const FairAirdropSystem: React.FC<FairAirdropSystemProps> = ({
  userId,
  walletAddress,
  onStatusChange
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [queuePosition, setQueuePosition] = useState(-1);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [pyEarned, setPyEarned] = useState(0);
  const [windowsScore, setWindowsScore] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentWindow, setCurrentWindow] = useState({
    windowStart: new Date(0),
    windowEarnings: 0,
    timeRemaining: 0,
    isActive: false
  });

  useEffect(() => {
    loadSystemStatus();
    const interval = setInterval(loadSystemStatus, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [userId]);

  const loadSystemStatus = async () => {
    try {
      const activeService = ActiveSignService.getInstance();
      const queueService = FairAirdropQueueService.getInstance();

      // Get Active sign stats
      const stats = await activeService.getActiveStats(userId);
      setPyEarned(stats.totalPyDistributed);
      setWindowsScore(stats.windowsScore);
      setIsActive(stats.isOnline);

      // Get current window info
      const windowInfo = await activeService.getCurrentWindowInfo(userId);
      setCurrentWindow(windowInfo);

      // Get queue position
      const position = await queueService.getPlayerPosition(userId);
      setQueuePosition(position.position);
      setTotalPlayers(position.totalPlayers);
      setIsConnected(position.position >= 0);

      // Calculate progress
      const progressValue = totalPlayers > 0 ? Math.max(0, (totalPlayers - position.position) / totalPlayers) : 0;
      setProgress(progressValue);

      onStatusChange?.(isActive ? 'active' : 'inactive');
    } catch (error) {
      console.error('Error loading system status:', error);
    }
  };

  const handleConnectWallet = async () => {
    if (!walletAddress) {
      Alert.alert('Error', 'Wallet address required');
      return;
    }

    setIsLoading(true);
    try {
      const activeService = ActiveSignService.getInstance();
      
      // Start session
      const sessionResult = await activeService.startActiveSession(userId, walletAddress, windowsScore);
      if (!sessionResult.success) {
        Alert.alert('Error', sessionResult.error || 'Failed to start session');
        return;
      }

      // Connect wallet (mock signature for now)
      const connectResult = await activeService.connectWallet(userId, 'mock_signature_' + Date.now());
      if (connectResult.success) {
        setIsConnected(true);
        Alert.alert('Success', connectResult.message);
      } else {
        Alert.alert('Error', connectResult.message);
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      Alert.alert('Error', 'Failed to connect wallet');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignActive = async () => {
    if (!isConnected) {
      Alert.alert('Error', 'Must connect wallet first');
      return;
    }

    setIsLoading(true);
    try {
      const activeService = ActiveSignService.getInstance();
      
      // Sign Active (mock signature for now)
      const signResult = await activeService.signActive(userId, 'mock_secret_signature_' + Date.now(), ['PY', 'CO', 'SNEK']);
      
      if (signResult.success) {
        setIsActive(true);
        setPyEarned(prev => prev + signResult.pyEarned);
        setQueuePosition(signResult.queuePosition);
        Alert.alert('Success', signResult.message);
        loadSystemStatus(); // Refresh status
      } else {
        Alert.alert('Error', signResult.message);
      }
    } catch (error) {
      console.error('Error signing Active:', error);
      Alert.alert('Error', 'Failed to sign Active');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateWindowsScore = async (newScore: number) => {
    try {
      const activeService = ActiveSignService.getInstance();
      const result = await activeService.updateWindowsScore(userId, newScore);
      
      if (result.success) {
        setWindowsScore(newScore);
        Alert.alert('Success', result.message);
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      console.error('Error updating Windows score:', error);
      Alert.alert('Error', 'Failed to update Windows score');
    }
  };

  const handleCreateAirdrop = async () => {
    try {
      const airdropService = MultiTokenAirdropService.getInstance();
      
      // Create airdrop with multiple tokens
      const result = await airdropService.createAirdropTransaction(
        walletAddress || 'donator_address',
        [
          { policyId: 'policy1', assetName: 'PY', quantity: 1 },
          { policyId: 'policy2', assetName: 'CO', quantity: 10 },
          { policyId: 'policy3', assetName: 'SNEK', quantity: 100 }
        ]
      );

      if (result.success && result.transaction) {
        Alert.alert(
          'Airdrop Created',
          `Created airdrop for ${result.transaction.recipients.length} recipients. Fee: ${result.transaction.totalFee.toFixed(4)} ADA`
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to create airdrop');
      }
    } catch (error) {
      console.error('Error creating airdrop:', error);
      Alert.alert('Error', 'Failed to create airdrop');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fair Airdrop System</Text>
        <Text style={styles.subtitle}>100% On-Chain • Fair Distribution</Text>
      </View>

      {/* Progress Chart */}
      <FairAirdropProgressChart
        userId={userId}
        onProgressUpdate={setProgress}
      />

      {/* Status Cards */}
      <View style={styles.statusCards}>
        <View style={styles.statusCard}>
          <Text style={styles.statusCardTitle}>Queue Status</Text>
          <Text style={styles.statusCardValue}>
            {queuePosition === -1 ? 'Not in queue' : `Position ${queuePosition + 1}`}
          </Text>
          <Text style={styles.statusCardSubtext}>
            {totalPlayers} total players
          </Text>
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusCardTitle}>PY Earned</Text>
          <Text style={styles.statusCardValue}>{pyEarned.toFixed(2)} PY</Text>
          <Text style={styles.statusCardSubtext}>
            Sent to Cardano wallet
          </Text>
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusCardTitle}>Windows Score</Text>
          <Text style={styles.statusCardValue}>{windowsScore.toLocaleString()}</Text>
          <Text style={styles.statusCardSubtext}>
            Active signs count (display only)
          </Text>
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusCardTitle}>Current Window</Text>
          <Text style={styles.statusCardValue}>{currentWindow.windowEarnings.toFixed(2)} PY</Text>
          <Text style={styles.statusCardSubtext}>
            {currentWindow.timeRemaining > 0 
              ? `${Math.floor(currentWindow.timeRemaining)}h ${Math.floor((currentWindow.timeRemaining % 1) * 60)}m left`
              : 'Window expired'
            }
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        {!isConnected ? (
          <TouchableOpacity
            style={[styles.button, styles.connectButton]}
            onPress={handleConnectWallet}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Connecting...' : 'Connect Wallet'}
            </Text>
          </TouchableOpacity>
        ) : !isActive ? (
          <TouchableOpacity
            style={[styles.button, styles.activeButton]}
            onPress={handleSignActive}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Signing...' : 'Sign Active (1 PY + Join Queue)'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.activeStatus}>
            <Text style={styles.activeStatusText}>✅ Active - In Queue</Text>
            <Text style={styles.activeStatusSubtext}>
              You're earning PY and eligible for airdrops!
            </Text>
          </View>
        )}

        {/* Windows Score Update */}
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={() => handleUpdateWindowsScore(windowsScore + 100)}
        >
          <Text style={styles.buttonText}>Update Windows Score (+100)</Text>
        </TouchableOpacity>

        {/* Create Airdrop (for testing) */}
        {walletAddress && (
          <TouchableOpacity
            style={[styles.button, styles.airdropButton]}
            onPress={handleCreateAirdrop}
          >
            <Text style={styles.buttonText}>Create Test Airdrop</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* System Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>How It Works</Text>
        <Text style={styles.infoText}>
          • Sign Active to earn 1 PY (sent instantly to your Cardano wallet)
        </Text>
        <Text style={styles.infoText}>
          • Start new 24-hour window when you sign Active
        </Text>
        <Text style={styles.infoText}>
          • Join queue at FRONT when Active, back gets filled
        </Text>
        <Text style={styles.infoText}>
          • Airdrops go to people at BACK of queue first, then work forward
        </Text>
        <Text style={styles.infoText}>
          • Windows score shows your Active sign count (display only)
        </Text>
        <Text style={styles.infoText}>
          • Each window shows what you earned in that 24-hour period
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  statusCards: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statusCard: {
    flex: 1,
    minWidth: 100,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statusCardTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 4,
  },
  statusCardValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  statusCardSubtext: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  actionsContainer: {
    padding: 16,
    gap: 12,
  },
  button: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  connectButton: {
    backgroundColor: '#3B82F6',
  },
  activeButton: {
    backgroundColor: '#10B981',
  },
  secondaryButton: {
    backgroundColor: '#6B7280',
  },
  airdropButton: {
    backgroundColor: '#F59E0B',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  activeStatus: {
    backgroundColor: '#D1FAE5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  activeStatusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#065F46',
    marginBottom: 4,
  },
  activeStatusSubtext: {
    fontSize: 14,
    color: '#047857',
    textAlign: 'center',
  },
  infoContainer: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 8,
    lineHeight: 20,
  },
});

export default FairAirdropSystem;
