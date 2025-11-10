/**
 * Claim Airdrop Panel
 * Panel for claiming airdrops with cursor trail button
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import AirdropButtonWithCursorTrail from './airdrop/AirdropButtonWithCursorTrail';
import QueueSparkleVisualization from './queue/QueueSparkleVisualization';
import FairAirdropQueueService from '../services/FairAirdropQueueService';
import MultiTokenAirdropService from '../services/MultiTokenAirdropService';

interface ClaimAirdropPanelProps {
  userId: string;
  userAddress: string;
}

const ClaimAirdropPanel: React.FC<ClaimAirdropPanelProps> = ({
  userId,
  userAddress,
}) => {
  const { theme } = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [queuePosition, setQueuePosition] = useState<number | undefined>();
  const [totalInQueue, setTotalInQueue] = useState(0);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    loadQueueStatus();
    const interval = setInterval(loadQueueStatus, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, [userId, userAddress]);

  const loadQueueStatus = async () => {
    try {
      const queueService = FairAirdropQueueService.getInstance();
      const position = await queueService.getUserQueuePosition(userId);
      const total = await queueService.getTotalQueueSize();
      const active = await queueService.isUserActive(userId);

      setQueuePosition(position);
      setTotalInQueue(total);
      setIsActive(active);
    } catch (error) {
      console.error('Error loading queue status:', error);
    }
  };

  const handleClaimAirdrop = async () => {
    if (!userAddress) {
      Alert.alert('Error', 'Please connect a wallet to claim airdrops');
      return;
    }

    setIsLoading(true);
    try {
      const airdropService = MultiTokenAirdropService.getInstance();
      const result = await airdropService.claimAirdropForUser(userId, userAddress);

      if (result.success) {
        Alert.alert(
          'Success',
          `Successfully claimed airdrop! ${result.tokens?.length || 0} token(s) received.`
        );
        await loadQueueStatus();
      } else {
        Alert.alert('Error', result.error || 'Failed to claim airdrop');
      }
    } catch (error) {
      console.error('Error claiming airdrop:', error);
      Alert.alert('Error', 'Failed to claim airdrop. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
      <View style={styles.header}>
        <Ionicons name="gift" size={24} color={theme.colors.primary} />
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Claim Airdrop
        </Text>
      </View>

      <View style={styles.content}>
        {/* Queue Visualization with Sparkle Effect */}
        <QueueSparkleVisualization
          queuePosition={queuePosition}
          totalInQueue={totalInQueue}
          isActive={isActive}
        />

        {/* Airdrop Button with Cursor Trail */}
        <View style={styles.buttonContainer}>
          <AirdropButtonWithCursorTrail
            onPress={handleClaimAirdrop}
            disabled={!userAddress || !isActive}
            loading={isLoading}
            text={isActive ? 'Claim Airdrop' : 'Join Queue First'}
          />
        </View>

        {!userAddress && (
          <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
            Connect a wallet to claim airdrops
          </Text>
        )}

        {userAddress && !isActive && (
          <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
            Sign active to join the queue and become eligible for airdrops
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    gap: 16,
  },
  buttonContainer: {
    alignItems: 'center',
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default ClaimAirdropPanel;

