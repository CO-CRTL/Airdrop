import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import PySystemService from '../services/PySystemService';
import { StakingOption, StakingPosition } from '../types/pySystem';

interface StakingModalProps {
  visible: boolean;
  onClose: () => void;
  onStakeComplete?: () => void;
}

const StakingModal: React.FC<StakingModalProps> = ({
  visible,
  onClose,
  onStakeComplete,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [stakingOptions, setStakingOptions] = useState<StakingOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<StakingOption | null>(null);
  const [stakeAmount, setStakeAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [balance, setBalance] = useState({
    unclaimedPy: 0,
    claimedPy: 0,
    totalPy: 0,
    stakingRewards: 0,
    totalStaked: 0,
  });
  const [existingPositions, setExistingPositions] = useState<StakingPosition[]>([]);

  useEffect(() => {
    if (visible && user?.userId) {
      loadStakingData();
    }
  }, [visible, user?.userId]);

  const loadStakingData = async () => {
    try {
      setIsLoading(true);
      const pyService = PySystemService.getInstance();
      
      const [options, balanceData, positions] = await Promise.all([
        pyService.getStakingOptions(),
        pyService.getPyBalanceSummary(user!.userId),
        pyService.getStakingPositions(user!.userId),
      ]);
      
      setStakingOptions(options);
      setBalance(balanceData);
      setExistingPositions(positions);
    } catch (error) {
      console.error('Error loading staking data:', error);
      Alert.alert('Error', 'Failed to load staking data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStake = async () => {
    if (!selectedOption || !stakeAmount || parseFloat(stakeAmount) <= 0) {
      Alert.alert('Invalid Input', 'Please select a staking option and enter a valid amount');
      return;
    }

    const amount = parseFloat(stakeAmount);
    
    if (selectedOption.type === 'py' && amount > balance.claimedPy) {
      Alert.alert('Insufficient Balance', 'You don\'t have enough PY tokens to stake');
      return;
    }

    try {
      setIsLoading(true);
      const pyService = PySystemService.getInstance();
      const result = await pyService.createStakingPosition(user!.userId, selectedOption.id, amount);
      
      if (result.success) {
        Alert.alert('Success', `Successfully staked ${amount} ${selectedOption.type.toUpperCase()}!`);
        setStakeAmount('');
        setSelectedOption(null);
        await loadStakingData();
        onStakeComplete?.();
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to create staking position');
      }
    } catch (error) {
      console.error('Error staking:', error);
      Alert.alert('Error', 'Failed to stake tokens');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClaimRewards = async () => {
    try {
      setIsLoading(true);
      const pyService = PySystemService.getInstance();
      const result = await pyService.claimStakingRewards(user!.userId);
      
      if (result.success) {
        Alert.alert('Success', `Claimed ${result.rewards.toFixed(2)} Py rewards!`);
        await loadStakingData();
      } else {
        Alert.alert('Info', 'No rewards available to claim');
      }
    } catch (error) {
      console.error('Error claiming rewards:', error);
      Alert.alert('Error', 'Failed to claim rewards');
    } finally {
      setIsLoading(false);
    }
  };

  const getAvailableBalance = (optionType: 'ada' | 'py'): number => {
    if (optionType === 'py') {
      return balance.claimedPy;
    }
    // For ADA, you would get the actual ADA balance from the wallet
    return 0; // Placeholder
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '90%',
      maxWidth: 400,
      maxHeight: '80%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    section: {
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    optionCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    selectedOption: {
      borderColor: theme.colors.primary,
    },
    optionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    optionName: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
    },
    optionApy: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.primary,
    },
    optionDescription: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginBottom: 8,
    },
    optionDetails: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    detailLabel: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    detailValue: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.text,
    },
    inputContainer: {
      marginBottom: 16,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 8,
    },
    input: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    balanceInfo: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 4,
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    actionButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    positionsSection: {
      marginTop: 20,
    },
    positionCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      marginBottom: 8,
    },
    positionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    positionType: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    positionStatus: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.primary,
    },
    positionDetails: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    rewardsCard: {
      backgroundColor: theme.colors.primary + '20',
      borderRadius: 8,
      padding: 12,
      marginBottom: 16,
    },
    rewardsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.primary,
      marginBottom: 8,
    },
    rewardsAmount: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 20,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  if (isLoading && stakingOptions.length === 0) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading staking options...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Stake Tokens</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Rewards Section */}
            {balance.stakingRewards > 0 && (
              <View style={styles.section}>
                <View style={styles.rewardsCard}>
                  <Text style={styles.rewardsTitle}>Pending Rewards</Text>
                  <Text style={styles.rewardsAmount}>{balance.stakingRewards.toFixed(2)} Py</Text>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.secondaryButton]}
                    onPress={handleClaimRewards}
                    disabled={isLoading}
                  >
                    <Text style={styles.actionButtonText}>Claim Rewards</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Staking Options */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Choose Staking Option</Text>
              {stakingOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionCard,
                    selectedOption?.id === option.id && styles.selectedOption,
                  ]}
                  onPress={() => setSelectedOption(option)}
                >
                  <View style={styles.optionHeader}>
                    <Text style={styles.optionName}>{option.name}</Text>
                    <Text style={styles.optionApy}>{option.apy}% APY</Text>
                  </View>
                  <Text style={styles.optionDescription}>{option.description}</Text>
                  <View style={styles.optionDetails}>
                    <Text style={styles.detailLabel}>Min Amount:</Text>
                    <Text style={styles.detailValue}>{option.minAmount} {option.type.toUpperCase()}</Text>
                  </View>
                  <View style={styles.optionDetails}>
                    <Text style={styles.detailLabel}>Lock Period:</Text>
                    <Text style={styles.detailValue}>{option.lockPeriod} days</Text>
                  </View>
                  <View style={styles.optionDetails}>
                    <Text style={styles.detailLabel}>Available:</Text>
                    <Text style={styles.detailValue}>{getAvailableBalance(option.type).toFixed(2)} {option.type.toUpperCase()}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Amount Input */}
            {selectedOption && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Stake Amount</Text>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Amount ({selectedOption.type.toUpperCase()})</Text>
                  <TextInput
                    style={styles.input}
                    value={stakeAmount}
                    onChangeText={setStakeAmount}
                    placeholder="Enter amount to stake"
                    placeholderTextColor={theme.colors.textSecondary}
                    keyboardType="numeric"
                  />
                  <Text style={styles.balanceInfo}>
                    Available: {getAvailableBalance(selectedOption.type).toFixed(2)} {selectedOption.type.toUpperCase()}
                  </Text>
                </View>
              </View>
            )}

            {/* Existing Positions */}
            {existingPositions.length > 0 && (
              <View style={styles.positionsSection}>
                <Text style={styles.sectionTitle}>Active Positions</Text>
                {existingPositions.map((position) => {
                  const option = stakingOptions.find(opt => opt.id === position.optionId);
                  return (
                    <View key={position.id} style={styles.positionCard}>
                      <View style={styles.positionHeader}>
                        <Text style={styles.positionType}>
                          {option?.name || 'Unknown Option'}
                        </Text>
                        <Text style={styles.positionStatus}>
                          {position.status.charAt(0).toUpperCase() + position.status.slice(1)}
                        </Text>
                      </View>
                      <View style={styles.positionDetails}>
                        <Text style={styles.detailLabel}>Amount:</Text>
                        <Text style={styles.detailValue}>{position.amount.toFixed(2)}</Text>
                      </View>
                      <View style={styles.positionDetails}>
                        <Text style={styles.detailLabel}>Start Date:</Text>
                        <Text style={styles.detailValue}>
                          {position.startDate.toLocaleDateString()}
                        </Text>
                      </View>
                      <View style={styles.positionDetails}>
                        <Text style={styles.detailLabel}>End Date:</Text>
                        <Text style={styles.detailValue}>
                          {position.endDate.toLocaleDateString()}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Action Buttons */}
            {selectedOption && stakeAmount && (
              <View style={styles.actionButtons}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.primaryButton]}
                  onPress={handleStake}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.actionButtonText}>Stake Now</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default StakingModal;
