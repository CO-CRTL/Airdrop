import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import PySystemService from '../services/PySystemService';
import { useAuth } from '../context/UnifiedAuthContext';

type ChainFilter = 'ADA' | 'ERG' | 'ALL';

interface PyBalanceDisplayProps {
  showDetails?: boolean;
  onClaimPress?: () => void;
  onStakePress?: () => void;
}

const PyBalanceDisplay: React.FC<PyBalanceDisplayProps> = ({
  showDetails = false,
  onClaimPress,
  onStakePress,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [chainFilter, setChainFilter] = useState<ChainFilter>('ALL');
  const [balance, setBalance] = useState({
    unclaimedPy: 0,
    claimedPy: 0,
    totalPy: 0,
    stakingRewards: 0,
    totalStaked: 0,
    // Dual-chain support
    adaPy: 0,
    ergPy: 0,
    adaClaimed: 0,
    ergClaimed: 0,
    adaUnclaimed: 0,
    ergUnclaimed: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);

  // Calculate display values based on filter
  const getPyDisplay = () => {
    if (chainFilter === 'ADA') return balance.adaPy;
    if (chainFilter === 'ERG') return balance.ergPy;
    return balance.adaPy + balance.ergPy;
  };

  const getClaimedDisplay = () => {
    if (chainFilter === 'ADA') return balance.adaClaimed;
    if (chainFilter === 'ERG') return balance.ergClaimed;
    return balance.adaClaimed + balance.ergClaimed;
  };

  const getUnclaimedDisplay = () => {
    if (chainFilter === 'ADA') return balance.adaUnclaimed;
    if (chainFilter === 'ERG') return balance.ergUnclaimed;
    return balance.adaUnclaimed + balance.ergUnclaimed;
  };

  useEffect(() => {
    if (user?.userId) {
      loadBalance();
    }
  }, [user?.userId]);

  const loadBalance = async () => {
    try {
      setIsLoading(true);
      const pyService = PySystemService.getInstance();
      const balanceData = await pyService.getPyBalanceSummary(user!.userId);
      setBalance(balanceData);
    } catch (error) {
      console.error('Error loading Py balance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClaim = async () => {
    try {
      const pyService = PySystemService.getInstance();
      const result = await pyService.claimPy(user!.userId);
      
      if (result.success) {
        Alert.alert('Success', `Claimed ${result.claimedAmount} PY tokens!`);
        await loadBalance();
        onClaimPress?.();
      } else {
        Alert.alert('Error', 'No unclaimed Py tokens to claim');
      }
    } catch (error) {
      console.error('Error claiming Py:', error);
      Alert.alert('Error', 'Failed to claim Py tokens');
    }
  };

  const handleStake = () => {
    setShowModal(false);
    onStakePress?.();
  };

  const styles = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.card,
      borderRadius: 12,
      padding: 16,
      marginVertical: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    title: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
    },
    balanceContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    balanceLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginRight: 8,
    },
    balanceValue: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    balanceSubtext: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginLeft: 4,
    },
    eyeletButton: {
      padding: 4,
      marginLeft: 8,
    },
    detailsContainer: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    detailRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    detailLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    detailValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    actionButtons: {
      flexDirection: 'row',
      marginTop: 12,
      gap: 8,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
    },
    claimButton: {
      backgroundColor: theme.colors.primary,
    },
    stakeButton: {
      backgroundColor: theme.colors.secondary,
    },
    actionButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#FFFFFF',
    },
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
    modalSection: {
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    infoCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      marginBottom: 8,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 4,
    },
    infoLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    infoValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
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
    chainToggle: {
      flexDirection: 'row',
      gap: 8,
      marginBottom: 12,
    },
    chainToggleButton: {
      flex: 1,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 6,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
    },
    chainToggleActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    chainToggleText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    chainToggleTextActive: {
      color: '#FFFFFF',
    },
  });

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading Py balance...</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Py Balance</Text>
          {showDetails && (
            <TouchableOpacity
              onPress={() => setShowModal(true)}
              style={styles.closeButton}
            >
              <Ionicons name="information-circle-outline" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Chain Filter Toggle */}
        <View style={styles.chainToggle}>
          {(['ADA', 'ERG', 'ALL'] as ChainFilter[]).map(chain => (
            <TouchableOpacity
              key={chain}
              style={[
                styles.chainToggleButton,
                chainFilter === chain && styles.chainToggleActive
              ]}
              onPress={() => setChainFilter(chain)}
            >
              <Text style={[
                styles.chainToggleText,
                chainFilter === chain && styles.chainToggleTextActive
              ]}>
                {chain === 'ADA' ? '🔵 ADA' : chain === 'ERG' ? '🟠 ERG' : '⚡ ALL'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Total Py:</Text>
          <Text style={styles.balanceValue}>
            {isBalanceHidden ? '****.****' : getPyDisplay().toFixed(2)}
          </Text>
          <Text style={styles.balanceSubtext}>
            {chainFilter === 'ADA' ? 'PY (ADA)' : chainFilter === 'ERG' ? 'PY (ERG)' : 'PY'}
          </Text>
          <TouchableOpacity
            onPress={() => setIsBalanceHidden(!isBalanceHidden)}
            style={styles.eyeletButton}
          >
            <Ionicons
              name={isBalanceHidden ? 'eye-off' : 'eye'}
              size={20}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {showDetails && (
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Unclaimed:</Text>
              <Text style={styles.detailValue}>
                {isBalanceHidden ? '****.****' : getUnclaimedDisplay().toFixed(2)} Py
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Claimed:</Text>
              <Text style={styles.detailValue}>
                {isBalanceHidden ? '****.****' : getClaimedDisplay().toFixed(2)} PY
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Staking Rewards:</Text>
              <Text style={styles.detailValue}>
                {isBalanceHidden ? '****.****' : balance.stakingRewards.toFixed(2)} Py
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Total Staked:</Text>
              <Text style={styles.detailValue}>
                {isBalanceHidden ? '****.****' : balance.totalStaked.toFixed(2)} PY
              </Text>
            </View>
          </View>
        )}

        {(balance.unclaimedPy > 0 || balance.claimedPy > 0) && (
          <View style={styles.actionButtons}>
            {balance.unclaimedPy > 0 && (
              <TouchableOpacity style={[styles.actionButton, styles.claimButton]} onPress={handleClaim}>
                <Text style={styles.actionButtonText}>Claim Py</Text>
              </TouchableOpacity>
            )}
            {balance.claimedPy > 0 && (
              <TouchableOpacity style={[styles.actionButton, styles.stakeButton]} onPress={handleStake}>
                <Text style={styles.actionButtonText}>Stake PY</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Py Balance Details</Text>
              <TouchableOpacity
                onPress={() => setShowModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalSection}>
                <Text style={styles.sectionTitle}>Balance Overview</Text>
                <View style={styles.infoCard}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Total Py</Text>
                    <Text style={styles.infoValue}>
                      {isBalanceHidden ? '****.****' : balance.totalPy.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Unclaimed Py</Text>
                    <Text style={styles.infoValue}>
                      {isBalanceHidden ? '****.****' : balance.unclaimedPy.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Claimed PY</Text>
                    <Text style={styles.infoValue}>
                      {isBalanceHidden ? '****.****' : balance.claimedPy.toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.sectionTitle}>Staking Information</Text>
                <View style={styles.infoCard}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Total Staked</Text>
                    <Text style={styles.infoValue}>
                      {isBalanceHidden ? '****.****' : balance.totalStaked.toFixed(2)} PY
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Pending Rewards</Text>
                    <Text style={styles.infoValue}>
                      {isBalanceHidden ? '****.****' : balance.stakingRewards.toFixed(2)} Py
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.modalSection}>
                <Text style={styles.sectionTitle}>How Py Works</Text>
                <View style={styles.infoCard}>
                  <Text style={styles.infoLabel}>
                    • Py tokens are earned through quests, achievements, and staking{'\n'}
                    • Py becomes PY when claimed{'\n'}
                    • PY can be staked for additional rewards{'\n'}
                    • PY can be transferred off-platform and to other chains
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default PyBalanceDisplay;
