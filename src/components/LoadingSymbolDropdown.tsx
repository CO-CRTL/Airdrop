/**
 * LoadingSymbolDropdown - Main mining interface component
 * 
 * Features:
 * - Small queue display within Loading symbol
 * - Dropdown with Queue, Mining (ECO/LITE/Operator), Airdrop tabs
 * - Real-time mining status and rewards
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CompactQueueDisplay from './wallet/CompactQueueDisplay';
import MiningService from '../services/MiningService';
import { LiveQueueService } from '../services/LiveQueueService';

interface LoadingSymbolDropdownProps {
  visible: boolean;
  onClose: () => void;
  userId?: string;
}

type TabType = 'queue' | 'mining' | 'airdrop';

const LoadingSymbolDropdown: React.FC<LoadingSymbolDropdownProps> = ({
  visible,
  onClose,
  userId,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('queue');
  const [miningStatus, setMiningStatus] = useState<any>(null);
  const [ecoEnabled, setEcoEnabled] = useState(true); // Default ON
  const [liteEnabled, setLiteEnabled] = useState(false);
  const [operatorEnabled, setOperatorEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recentRewards, setRecentRewards] = useState<any[]>([]);
  const [showAllRewards, setShowAllRewards] = useState(false);

  const miningService = MiningService.getInstance();
  const liveQueueService = LiveQueueService.getInstance();

  useEffect(() => {
    if (visible && userId) {
      loadMiningStatus();
      loadRecentRewards();
      // Auto-refresh every 5 seconds
      const interval = setInterval(() => {
        loadMiningStatus();
        loadRecentRewards();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [visible, userId]);

  const loadMiningStatus = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const status = await miningService.getMiningStatus(userId);
      setMiningStatus(status);
      
      // Load node states
      setEcoEnabled(status.ecoNode?.enabled ?? true);
      setLiteEnabled(status.liteNode?.enabled ?? false);
      setOperatorEnabled(status.operator?.enabled ?? false);
    } catch (error) {
      console.error('Error loading mining status:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRecentRewards = async () => {
    if (!userId) return;
    
    try {
      const rewards = await miningService.getRecentRewards(userId);
      setRecentRewards(rewards);
    } catch (error) {
      console.error('Error loading recent rewards:', error);
    }
  };

  const handleToggleEco = async (value: boolean) => {
    if (!userId) return;
    setEcoEnabled(value);
    await miningService.toggleEcoNode(userId, value);
    loadMiningStatus();
  };

  const handleToggleLite = async (value: boolean) => {
    if (!userId) return;
    setLiteEnabled(value);
    await miningService.toggleLiteNode(userId, value);
    loadMiningStatus();
  };

  const handleToggleOperator = async (value: boolean) => {
    if (!userId) return;
    setOperatorEnabled(value);
    await miningService.toggleOperator(userId, value);
    loadMiningStatus();
  };

  const styles = createStyles(theme);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
          style={styles.modalContent}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
              Loading
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {/* Tabs */}
          <View style={styles.tabsContainer}>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'queue' && styles.tabActive,
              ]}
              onPress={() => setActiveTab('queue')}
            >
              <Ionicons
                name="list"
                size={20}
                color={
                  activeTab === 'queue'
                    ? theme.colors.primary
                    : theme.colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'queue'
                        ? theme.colors.primary
                        : theme.colors.textSecondary,
                  },
                ]}
              >
                Queue
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'mining' && styles.tabActive,
              ]}
              onPress={() => setActiveTab('mining')}
            >
              <Ionicons
                name="hardware-chip"
                size={20}
                color={
                  activeTab === 'mining'
                    ? theme.colors.primary
                    : theme.colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'mining'
                        ? theme.colors.primary
                        : theme.colors.textSecondary,
                  },
                ]}
              >
                Mining
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'airdrop' && styles.tabActive,
              ]}
              onPress={() => setActiveTab('airdrop')}
            >
              <Ionicons
                name="gift"
                size={20}
                color={
                  activeTab === 'airdrop'
                    ? theme.colors.primary
                    : theme.colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'airdrop'
                        ? theme.colors.primary
                        : theme.colors.textSecondary,
                  },
                ]}
              >
                Airdrop
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {activeTab === 'queue' && (
              <View style={styles.queueContainer}>
                <CompactQueueDisplay currentUserId={userId} />
              </View>
            )}

            {activeTab === 'mining' && (
              <View style={styles.miningContainer}>
                {loading ? (
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                ) : (
                  <>
                    {/* ECO Node */}
                    <View style={styles.nodeCard}>
                      <View style={styles.nodeHeader}>
                        <Ionicons
                          name="leaf"
                          size={24}
                          color="#10B981"
                        />
                        <Text
                          style={[styles.nodeTitle, { color: theme.colors.text }]}
                        >
                          ECO Node
                        </Text>
                        <Switch
                          value={ecoEnabled}
                          onValueChange={handleToggleEco}
                          trackColor={{
                            false: theme.colors.border,
                            true: '#10B981',
                          }}
                          thumbColor={ecoEnabled ? '#FFFFFF' : theme.colors.textSecondary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.nodeDescription,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        Transaction facilitating (Default ON)
                      </Text>
                      {miningStatus?.ecoNode && (
                        <View style={styles.nodeStats}>
                          <Text
                            style={[
                              styles.statText,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Transactions: {miningStatus.ecoNode.transactionsProcessed}
                          </Text>
                          <Text
                            style={[
                              styles.statText,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Rewards: {miningStatus.ecoNode.rewardsEarned} QP
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* LITE Node */}
                    <View style={styles.nodeCard}>
                      <View style={styles.nodeHeader}>
                        <Ionicons
                          name="flash"
                          size={24}
                          color="#F59E0B"
                        />
                        <Text
                          style={[styles.nodeTitle, { color: theme.colors.text }]}
                        >
                          LITE Node
                        </Text>
                        <Switch
                          value={liteEnabled}
                          onValueChange={handleToggleLite}
                          trackColor={{
                            false: theme.colors.border,
                            true: '#F59E0B',
                          }}
                          thumbColor={liteEnabled ? '#FFFFFF' : theme.colors.textSecondary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.nodeDescription,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        Compute from Server/Hardware (Auto-enabled with Cloud credits)
                      </Text>
                      {miningStatus?.liteNode && (
                        <View style={styles.nodeStats}>
                          <Text
                            style={[
                              styles.statText,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Compute: {miningStatus.liteNode.computeShare}%
                          </Text>
                          <Text
                            style={[
                              styles.statText,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Rewards: {miningStatus.liteNode.rewardsEarned} QP
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Operator */}
                    <View style={styles.nodeCard}>
                      <View style={styles.nodeHeader}>
                        <Ionicons
                          name="server"
                          size={24}
                          color="#3B82F6"
                        />
                        <Text
                          style={[styles.nodeTitle, { color: theme.colors.text }]}
                        >
                          Operator
                        </Text>
                        <Switch
                          value={operatorEnabled}
                          onValueChange={handleToggleOperator}
                          trackColor={{
                            false: theme.colors.border,
                            true: '#3B82F6',
                          }}
                          thumbColor={operatorEnabled ? '#FFFFFF' : theme.colors.textSecondary}
                        />
                      </View>
                      <Text
                        style={[
                          styles.nodeDescription,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        Cloud/Hardware (100GB starting, 500GB recommended)
                      </Text>
                      {miningStatus?.operator && (
                        <View style={styles.nodeStats}>
                          <Text
                            style={[
                              styles.statText,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Storage: {miningStatus.operator.storageUsed}GB / {miningStatus.operator.storageTotal}GB
                          </Text>
                          <Text
                            style={[
                              styles.statText,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Compute: {miningStatus.operator.computeShare}%
                          </Text>
                          <Text
                            style={[
                              styles.statText,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Rewards: {miningStatus.operator.rewardsEarned} QP
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Recent Rewards */}
                    {recentRewards.length > 0 && (
                      <View style={styles.rewardsCard}>
                        <Text
                          style={[styles.rewardsTitle, { color: theme.colors.text }]}
                        >
                          Recent Rewards
                        </Text>
                        {(showAllRewards ? recentRewards : recentRewards.slice(0, 3)).map((reward, index) => (
                          <View key={index} style={styles.rewardItem}>
                            <View style={styles.rewardLeft}>
                              <Ionicons
                                name={
                                  reward.nodeType === 'eco'
                                    ? 'leaf'
                                    : reward.nodeType === 'lite'
                                    ? 'flash'
                                    : 'server'
                                }
                                size={16}
                                color={
                                  reward.nodeType === 'eco'
                                    ? '#10B981'
                                    : reward.nodeType === 'lite'
                                    ? '#F59E0B'
                                    : '#3B82F6'
                                }
                              />
                              <Text
                                style={[styles.rewardType, { color: theme.colors.text }]}
                              >
                                {reward.nodeType.toUpperCase()}
                              </Text>
                            </View>
                            <Text
                              style={[styles.rewardAmount, { color: theme.colors.text }]}
                            >
                              +{reward.amount} QP
                            </Text>
                          </View>
                        ))}
                        {recentRewards.length > 3 && (
                          <TouchableOpacity
                            style={styles.viewMoreButton}
                            onPress={() => setShowAllRewards(!showAllRewards)}
                          >
                            <Text
                              style={[
                                styles.viewMoreText,
                                { color: theme.colors.primary },
                              ]}
                            >
                              {showAllRewards ? 'Show Less' : 'View More'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}

                    {/* Mining Stats */}
                    {miningStatus && (
                      <View style={styles.statsCard}>
                        <Text
                          style={[styles.statsTitle, { color: theme.colors.text }]}
                        >
                          Mining Statistics
                        </Text>
                        <View style={styles.statsRow}>
                          <Text
                            style={[
                              styles.statsLabel,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Transactions/s:
                          </Text>
                          <Text
                            style={[styles.statsValue, { color: theme.colors.text }]}
                          >
                            {miningStatus.txPerSecond || 0}/10
                          </Text>
                        </View>
                        <View style={styles.statsRow}>
                          <Text
                            style={[
                              styles.statsLabel,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            Total QP Earned:
                          </Text>
                          <Text
                            style={[styles.statsValue, { color: theme.colors.text }]}
                          >
                            {miningStatus.totalQPEarned || 0}
                          </Text>
                        </View>
                      </View>
                    )}
                  </>
                )}
              </View>
            )}

            {activeTab === 'airdrop' && (
              <View style={styles.airdropContainer}>
                <Text
                  style={[styles.airdropTitle, { color: theme.colors.text }]}
                >
                  Airdrop Queue
                </Text>
                <Text
                  style={[
                    styles.airdropDescription,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  View and manage your airdrop rewards
                </Text>
                {/* Airdrop content will be implemented */}
              </View>
            )}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.background,
      borderRadius: 16,
      width: '90%',
      maxWidth: 500,
      maxHeight: '80%',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '700',
    },
    closeButton: {
      padding: 4,
    },
    tabsContainer: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      gap: 6,
    },
    tabActive: {
      borderBottomWidth: 2,
      borderBottomColor: theme.colors.primary,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '600',
    },
    content: {
      flex: 1,
      padding: 16,
    },
    queueContainer: {
      minHeight: 200,
    },
    miningContainer: {
      gap: 16,
    },
    nodeCard: {
      backgroundColor: theme.colors.cardBackground || theme.colors.background,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    nodeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 8,
    },
    nodeTitle: {
      fontSize: 16,
      fontWeight: '600',
      flex: 1,
    },
    nodeDescription: {
      fontSize: 12,
      marginBottom: 8,
    },
    nodeStats: {
      marginTop: 8,
      gap: 4,
    },
    statText: {
      fontSize: 12,
    },
    statsCard: {
      backgroundColor: theme.colors.cardBackground || theme.colors.background,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginTop: 8,
    },
    statsTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 12,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    statsLabel: {
      fontSize: 14,
    },
    statsValue: {
      fontSize: 14,
      fontWeight: '600',
    },
    airdropContainer: {
      padding: 16,
    },
    airdropTitle: {
      fontSize: 18,
      fontWeight: '700',
      marginBottom: 8,
    },
    airdropDescription: {
      fontSize: 14,
    },
    rewardsCard: {
      backgroundColor: theme.colors.cardBackground || theme.colors.background,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginTop: 8,
    },
    rewardsTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 12,
    },
    rewardItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    rewardLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    rewardType: {
      fontSize: 12,
      fontWeight: '600',
    },
    rewardAmount: {
      fontSize: 14,
      fontWeight: '600',
    },
    viewMoreButton: {
      marginTop: 12,
      paddingVertical: 8,
      alignItems: 'center',
    },
    viewMoreText: {
      fontSize: 14,
      fontWeight: '600',
    },
  });

export default LoadingSymbolDropdown;

