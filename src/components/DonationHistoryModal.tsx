import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import DonationService, { Donation, DonationStats } from '../services/DonationService';

interface DonationHistoryModalProps {
  visible: boolean;
  onClose: () => void;
  userId?: string; // If not provided, shows current user's history
}

const DonationHistoryModal: React.FC<DonationHistoryModalProps> = ({
  visible,
  onClose,
  userId,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [donationService] = useState(() => DonationService.getInstance());
  const [donationStats, setDonationStats] = useState<DonationStats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'sent' | 'received'>('sent');

  const targetUserId = userId || user?.userId;

  useEffect(() => {
    if (visible && targetUserId) {
      loadDonationData();
    }
  }, [visible, targetUserId]);

  const loadDonationData = async () => {
    try {
      setIsLoading(true);
      const [stats, sentDonations, receivedDonations] = await Promise.all([
        donationService.getDonationStats(targetUserId!),
        donationService.getDonationsSent(targetUserId!),
        donationService.getDonationsReceived(targetUserId!),
      ]);

      setDonationStats(stats);
      setDonations(activeTab === 'sent' ? sentDonations : receivedDonations);
    } catch (error) {
      console.error('Error loading donation data:', error);
      Alert.alert('Error', 'Failed to load donation history');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTabChange = async (tab: 'sent' | 'received') => {
    setActiveTab(tab);
    try {
      const newDonations = tab === 'sent'
        ? await donationService.getDonationsSent(targetUserId!)
        : await donationService.getDonationsReceived(targetUserId!);
      setDonations(newDonations);
    } catch (error) {
      console.error('Error loading donations:', error);
    }
  };

  const formatAmount = (amount: number, currency: string) => {
    return `${amount.toFixed(2)} ${currency}`;
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return theme.colors.success || '#00AA00';
      case 'pending': return theme.colors.warning || '#F59E0B';
      case 'failed': return theme.colors.error || '#FF4444';
      default: return theme.colors.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return 'checkmark-circle';
      case 'pending': return 'time';
      case 'failed': return 'close-circle';
      default: return 'help-circle';
    }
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
      width: '95%',
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    statsContainer: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
    },
    statsTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    statItem: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: theme.colors.card,
      borderRadius: 8,
      padding: 12,
      alignItems: 'center',
    },
    statValue: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.primary,
      marginBottom: 4,
    },
    statLabel: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    tabContainer: {
      flexDirection: 'row',
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 4,
      marginBottom: 16,
    },
    tab: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 6,
      alignItems: 'center',
    },
    activeTab: {
      backgroundColor: theme.colors.primary,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    activeTabText: {
      color: '#FFFFFF',
    },
    donationList: {
      maxHeight: 300,
    },
    donationItem: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
    },
    donationIcon: {
      marginRight: 12,
    },
    donationInfo: {
      flex: 1,
    },
    donationAmount: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 2,
    },
    donationDetails: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginBottom: 4,
    },
    donationMessage: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      fontStyle: 'italic',
    },
    donationStatus: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    statusIcon: {
      marginRight: 4,
    },
    statusText: {
      fontSize: 12,
      fontWeight: '500',
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 32,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
    emptyContainer: {
      alignItems: 'center',
      padding: 32,
    },
    emptyText: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      marginTop: 8,
    },
  });

  if (isLoading) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading donation history...</Text>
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
            <Text style={styles.modalTitle}>Donation History</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {donationStats && (
              <View style={styles.statsContainer}>
                <Text style={styles.statsTitle}>Statistics</Text>
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>
                      {formatAmount(donationStats.totalDonated, 'ADA')}
                    </Text>
                    <Text style={styles.statLabel}>Total Donated</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>
                      {formatAmount(donationStats.totalReceived, 'ADA')}
                    </Text>
                    <Text style={styles.statLabel}>Total Received</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>
                      {donationStats.donationCount}
                    </Text>
                    <Text style={styles.statLabel}>Donations Sent</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>
                      {donationStats.receivedCount}
                    </Text>
                    <Text style={styles.statLabel}>Donations Received</Text>
                  </View>
                </View>
              </View>
            )}

            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
                onPress={() => handleTabChange('sent')}
              >
                <Text style={[styles.tabText, activeTab === 'sent' && styles.activeTabText]}>
                  Sent
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'received' && styles.activeTab]}
                onPress={() => handleTabChange('received')}
              >
                <Text style={[styles.tabText, activeTab === 'received' && styles.activeTabText]}>
                  Received
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.donationList}>
              {donations.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="gift" size={48} color={theme.colors.textSecondary} />
                  <Text style={styles.emptyText}>
                    No {activeTab} donations yet
                  </Text>
                </View>
              ) : (
                donations.map((donation) => (
                  <View key={donation.id} style={styles.donationItem}>
                    <Ionicons
                      name={activeTab === 'sent' ? 'arrow-up' : 'arrow-down'}
                      size={24}
                      color={theme.colors.primary}
                      style={styles.donationIcon}
                    />
                    <View style={styles.donationInfo}>
                      <Text style={styles.donationAmount}>
                        {formatAmount(donation.amount, donation.currency)}
                      </Text>
                      <Text style={styles.donationDetails}>
                        {activeTab === 'sent' ? `To: ${donation.toUserName}` : `From: ${donation.fromUserName}`}
                      </Text>
                      <Text style={styles.donationDetails}>
                        {formatDate(donation.timestamp)}
                      </Text>
                      {donation.message && (
                        <Text style={styles.donationMessage}>
                          "{donation.message}"
                        </Text>
                      )}
                    </View>
                    <View style={styles.donationStatus}>
                      <Ionicons
                        name={getStatusIcon(donation.status) as any}
                        size={16}
                        color={getStatusColor(donation.status)}
                        style={styles.statusIcon}
                      />
                      <Text style={[styles.statusText, { color: getStatusColor(donation.status) }]}>
                        {donation.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default DonationHistoryModal;
