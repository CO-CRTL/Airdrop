import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Alert, ActivityIndicator, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StakingModalProps {
  isVisible: boolean;
  onClose: () => void;
  walletAddress?: string;
  onStakeComplete?: (stakeData: any) => void;
}

interface StakePool {
  id: string;
  name: string;
  ticker: string;
  description: string;
  apy: number;
  saturation: number;
  delegators: number;
  liveStake: number;
  pledge: number;
  margin: number;
  cost: number;
  isVerified: boolean;
  website?: string;
  social?: {
    twitter?: string;
    telegram?: string;
  };
}

interface StakingStats {
  totalStaked: number;
  lifetimeRewards: number;
  currentEpoch: number;
  nextRewardEpoch: number;
  estimatedAnnualReward: number;
  isStaking: boolean;
  stakePool?: StakePool;
}

const StakingModal: React.FC<StakingModalProps> = ({
  isVisible,
  onClose,
  walletAddress,
  onStakeComplete,
}) => {
  const [loading, setLoading] = useState(false);
  const [stakingStats, setStakingStats] = useState<StakingStats | null>(null);
  const [stakePools, setStakePools] = useState<StakePool[]>([]);
  const [selectedPool, setSelectedPool] = useState<StakePool | null>(null);
  const [stakeAmount, setStakeAmount] = useState('');
  const [viewMode, setViewMode] = useState<'overview' | 'pools' | 'stake'>('overview');

  // Mock data - in production, this would come from Cardano APIs
  const mockStakePools: StakePool[] = [
    {
      id: 'pool1abc123',
      name: 'Cardano Foundation',
      ticker: 'CF',
      description: 'Official Cardano Foundation stake pool',
      apy: 5.2,
      saturation: 45,
      delegators: 1250,
      liveStake: 25000000,
      pledge: 1000000,
      margin: 0.02,
      cost: 340,
      isVerified: true,
      website: 'https://cardanofoundation.org',
    },
    {
      id: 'pool1def456',
      name: 'IOHK Pool',
      ticker: 'IOHK',
      description: 'Input Output Hong Kong official pool',
      apy: 4.8,
      saturation: 38,
      delegators: 980,
      liveStake: 18000000,
      pledge: 2000000,
      margin: 0.015,
      cost: 340,
      isVerified: true,
      website: 'https://iohk.io',
    },
    {
      id: 'pool1ghi789',
      name: 'SNEK Pool',
      ticker: 'SNEK',
      description: 'Community pool supporting SNEK ecosystem',
      apy: 6.1,
      saturation: 25,
      delegators: 450,
      liveStake: 8000000,
      pledge: 500000,
      margin: 0.03,
      cost: 340,
      isVerified: false,
      social: {
        twitter: '@snek_pool',
        telegram: 't.me/snek_pool',
      },
    },
  ];

  useEffect(() => {
    if (isVisible) {
      loadStakingData();
    }
  }, [isVisible, walletAddress]);

  const loadStakingData = async () => {
    try {
      setLoading(true);
      
      // Mock staking stats - in production, fetch from Cardano APIs
      const mockStats: StakingStats = {
        totalStaked: 1250.75,
        lifetimeRewards: 45.32,
        currentEpoch: 425,
        nextRewardEpoch: 427,
        estimatedAnnualReward: 65.25,
        isStaking: true,
        stakePool: mockStakePools[0], // Currently staked to CF pool
      };

      setStakingStats(mockStats);
      setStakePools(mockStakePools);
    } catch (error) {
      console.error('Error loading staking data:', error);
      Alert.alert('Error', 'Failed to load staking data');
    } finally {
      setLoading(false);
    }
  };

  const handleStake = async () => {
    if (!selectedPool || !stakeAmount || parseFloat(stakeAmount) <= 0) {
      Alert.alert('Invalid Input', 'Please select a pool and enter a valid amount');
      return;
    }

    try {
      setLoading(true);
      
      // Mock staking transaction - in production, this would:
      // 1. Build delegation transaction
      // 2. Sign with user's wallet
      // 3. Submit to Cardano network
      
      Alert.alert(
        'Staking Transaction',
        `Delegate ${stakeAmount} ADA to ${selectedPool.name}?\n\nThis will take effect in 2 epochs (10 days).`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Confirm', 
            onPress: () => {
              // Mock successful staking
              const newStats = {
                ...stakingStats!,
                totalStaked: stakingStats!.totalStaked + parseFloat(stakeAmount),
                stakePool: selectedPool,
              };
              setStakingStats(newStats);
              onStakeComplete?.(newStats);
              setViewMode('overview');
              Alert.alert('Success', 'Staking transaction submitted successfully!');
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error staking:', error);
      Alert.alert('Error', 'Failed to stake ADA');
    } finally {
      setLoading(false);
    }
  };

  const formatAda = (value: number) => {
    if (value >= 1) return `${value.toFixed(2)} ADA`;
    return `${(value * 1000).toFixed(0)} mADA`;
  };

  const formatNumber = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toString();
  };

  const getSaturationColor = (saturation: number) => {
    if (saturation < 50) return '#10B981';
    if (saturation < 80) return '#F59E0B';
    return '#EF4444';
  };

  const renderOverview = () => {
    if (!stakingStats) return null;

    return (
      <ScrollView style={styles.overviewContainer}>
        {/* Current Staking Status */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <Ionicons 
              name={stakingStats.isStaking ? "checkmark-circle" : "pause-circle"} 
              size={24} 
              color={stakingStats.isStaking ? "#10B981" : "#6B7280"} 
            />
            <Text style={styles.statusTitle}>
              {stakingStats.isStaking ? 'Currently Staking' : 'Not Staking'}
            </Text>
          </View>
          
          {stakingStats.stakePool && (
            <View style={styles.currentPool}>
              <Text style={styles.poolName}>{stakingStats.stakePool.name}</Text>
              <Text style={styles.poolTicker}>{stakingStats.stakePool.ticker}</Text>
            </View>
          )}
        </View>

        {/* Staking Stats */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{formatAda(stakingStats.totalStaked)}</Text>
            <Text style={styles.statLabel}>Total Staked</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{formatAda(stakingStats.lifetimeRewards)}</Text>
            <Text style={styles.statLabel}>Lifetime Rewards</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{formatAda(stakingStats.estimatedAnnualReward)}</Text>
            <Text style={styles.statLabel}>Est. Annual Reward</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>Epoch {stakingStats.currentEpoch}</Text>
            <Text style={styles.statLabel}>Current Epoch</Text>
          </View>
        </View>

        {/* Next Rewards */}
        <View style={styles.rewardsCard}>
          <Text style={styles.rewardsTitle}>Next Rewards</Text>
          <Text style={styles.rewardsText}>
            Rewards will be distributed in Epoch {stakingStats.nextRewardEpoch} 
            (in {stakingStats.nextRewardEpoch - stakingStats.currentEpoch} epochs)
          </Text>
        </View>
      </ScrollView>
    );
  };

  const renderPools = () => {
    return (
      <ScrollView style={styles.poolsContainer}>
        <Text style={styles.sectionTitle}>Available Stake Pools</Text>
        {stakePools.map((pool) => (
          <TouchableOpacity
            key={pool.id}
            style={[
              styles.poolCard,
              selectedPool?.id === pool.id && styles.poolCardSelected
            ]}
            onPress={() => setSelectedPool(pool)}
          >
            <View style={styles.poolHeader}>
              <View style={styles.poolInfo}>
                <Text style={styles.poolName}>{pool.name}</Text>
                <Text style={styles.poolTicker}>{pool.ticker}</Text>
                {pool.isVerified && (
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                )}
              </View>
              <View style={styles.poolStats}>
                <Text style={styles.poolApy}>{pool.apy}% APY</Text>
                <View style={styles.saturationBar}>
                  <View 
                    style={[
                      styles.saturationFill, 
                      { 
                        width: `${pool.saturation}%`,
                        backgroundColor: getSaturationColor(pool.saturation)
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.saturationText}>
                  {pool.saturation}% saturated
                </Text>
              </View>
            </View>
            
            <Text style={styles.poolDescription}>{pool.description}</Text>
            
            <View style={styles.poolDetails}>
              <View style={styles.poolDetail}>
                <Text style={styles.poolDetailLabel}>Delegators</Text>
                <Text style={styles.poolDetailValue}>{formatNumber(pool.delegators)}</Text>
              </View>
              <View style={styles.poolDetail}>
                <Text style={styles.poolDetailLabel}>Live Stake</Text>
                <Text style={styles.poolDetailValue}>{formatAda(pool.liveStake)}</Text>
              </View>
              <View style={styles.poolDetail}>
                <Text style={styles.poolDetailLabel}>Margin</Text>
                <Text style={styles.poolDetailValue}>{(pool.margin * 100).toFixed(1)}%</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  const renderStake = () => {
    return (
      <View style={styles.stakeContainer}>
        <Text style={styles.sectionTitle}>Stake ADA</Text>
        
        {selectedPool && (
          <View style={styles.selectedPoolCard}>
            <Text style={styles.selectedPoolName}>{selectedPool.name}</Text>
            <Text style={styles.selectedPoolApy}>{selectedPool.apy}% APY</Text>
          </View>
        )}

        <View style={styles.amountInputContainer}>
          <Text style={styles.inputLabel}>Amount to Stake (ADA)</Text>
          <View style={styles.amountInput}>
            <Text style={styles.adaSymbol}>ADA</Text>
            <TextInput
              style={styles.amountTextInput}
              value={stakeAmount}
              onChangeText={setStakeAmount}
              placeholder="0.0"
              keyboardType="numeric"
              returnKeyType="done"
            />
          </View>
        </View>

        <View style={styles.stakeInfo}>
          <Text style={styles.stakeInfoTitle}>Staking Information</Text>
          <Text style={styles.stakeInfoText}>
            • Staking takes effect in 2 epochs (10 days)
          </Text>
          <Text style={styles.stakeInfoText}>
            • Rewards are distributed every epoch (5 days)
          </Text>
          <Text style={styles.stakeInfoText}>
            • You can change pools anytime
          </Text>
          <Text style={styles.stakeInfoText}>
            • Your ADA remains in your wallet
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.stakeButton,
            (!selectedPool || !stakeAmount || loading) && styles.stakeButtonDisabled
          ]}
          onPress={handleStake}
          disabled={!selectedPool || !stakeAmount || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.stakeButtonText}>
              Stake {stakeAmount || '0'} ADA
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="trending-up" size={24} color="#10B981" />
              <Text style={styles.title}>ADA Staking</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Navigation */}
          <View style={styles.navigation}>
            {(['overview', 'pools', 'stake'] as const).map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.navButton,
                  viewMode === mode && styles.navButtonActive
                ]}
                onPress={() => setViewMode(mode)}
              >
                <Text style={[
                  styles.navButtonText,
                  viewMode === mode && styles.navButtonTextActive
                ]}>
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Content */}
          <View style={styles.content}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#10B981" />
                <Text style={styles.loadingText}>Loading staking data...</Text>
              </View>
            ) : (
              <>
                {viewMode === 'overview' && renderOverview()}
                {viewMode === 'pools' && renderPools()}
                {viewMode === 'stake' && renderStake()}
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '95%',
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  navigation: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  navButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  navButtonActive: {
    backgroundColor: '#10B981',
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  navButtonTextActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  overviewContainer: {
    flex: 1,
  },
  statusCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  currentPool: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  poolName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  poolTicker: {
    fontSize: 12,
    color: '#6B7280',
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  rewardsCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  rewardsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  rewardsText: {
    fontSize: 14,
    color: '#059669',
  },
  poolsContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  poolCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  poolCardSelected: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  poolHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  poolInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  poolStats: {
    alignItems: 'flex-end',
  },
  poolApy: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
    marginBottom: 4,
  },
  saturationBar: {
    width: 60,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 2,
  },
  saturationFill: {
    height: '100%',
    borderRadius: 2,
  },
  saturationText: {
    fontSize: 10,
    color: '#6B7280',
  },
  poolDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  poolDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  poolDetail: {
    alignItems: 'center',
  },
  poolDetailLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  poolDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  stakeContainer: {
    flex: 1,
  },
  selectedPoolCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  selectedPoolName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  selectedPoolApy: {
    fontSize: 14,
    color: '#059669',
  },
  amountInputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  adaSymbol: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginRight: 12,
  },
  amountTextInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  stakeInfo: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  stakeInfoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  stakeInfoText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  stakeButton: {
    backgroundColor: '#10B981',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  stakeButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  stakeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default StakingModal;
