/**
 * Referral Layer Component
 * 
 * Prominent display of 7 referrals and badges
 * Auto-appears with active subscriptions
 * Can order by "Total made"
 * + button to view all
 * When referral is empty, resets to mine
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import ReferralCodeService, { ReferralCode } from '../../services/ReferralCodeService';
import BadgesService from '../../services/BadgesService';
import ReferralEarningsService from '../../services/ReferralEarningsService';
import ReferralCodeSettings from './ReferralCodeSettings';
import ReferralEarningsCharts from './ReferralEarningsCharts';
import SubscriptionService from '../../services/SubscriptionService';

interface ReferralLayerProps {
  visible?: boolean; // Optional - auto-appears with active subscriptions
  onClose?: () => void;
}

const ReferralLayer: React.FC<ReferralLayerProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const referralCodeService = ReferralCodeService.getInstance();
  const badgesService = BadgesService.getInstance();
  const earningsService = ReferralEarningsService.getInstance();

  const [referrals, setReferrals] = useState<ReferralCode[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [sortBy, setSortBy] = useState<'total' | 'name' | 'category'>('total');
  const [showAllModal, setShowAllModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [hoveredReferral, setHoveredReferral] = useState<string | null>(null);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [isVisible, setIsVisible] = useState(visible ?? false);
  const [invalidCodes, setInvalidCodes] = useState<Set<string>>(new Set());

  useEffect(() => {
    checkSubscription();
  }, [user?.userId]);

  useEffect(() => {
    // Auto-appear with active subscriptions
    if (hasActiveSubscription) {
      setIsVisible(true);
    } else if (visible !== undefined) {
      setIsVisible(visible);
    }
  }, [hasActiveSubscription, visible]);

  useEffect(() => {
    if (isVisible && user?.userId) {
      loadReferrals();
      loadBadges();
      loadTotalEarnings();
      validateAllCodes();
    }
  }, [isVisible, user?.userId, sortBy]);

  const validateAllCodes = async () => {
    if (!user?.userId) return;
    const codes = await referralCodeService.getReferralCodes(user.userId);
    const invalid = new Set<string>();
    
    for (const code of codes) {
      const validation = await validateReferralCode(code);
      if (!validation.valid) {
        invalid.add(code.providerId);
      }
    }
    
    setInvalidCodes(invalid);
  };

  const checkSubscription = async () => {
    if (!user?.userId) return;
    const subscriptionService = SubscriptionService.getInstance();
    const hasActive = await subscriptionService.hasActiveSubscription(user.userId);
    setHasActiveSubscription(hasActive);
  };

  const loadReferrals = async () => {
    if (!user?.userId) return;
    
    let codes: ReferralCode[] = [];
    
    // Get favorites first (7)
    const favorites = await referralCodeService.getFavoriteReferrals(user.userId);
    
    if (favorites.length > 0) {
      codes = favorites;
    } else {
      // If empty, reset to all user's referrals
      codes = await referralCodeService.getReferralCodes(user.userId);
    }

    // Sort by selected criteria
    const sorted = [...codes].sort((a, b) => {
      if (sortBy === 'total') {
        return (b.earnings.total || 0) - (a.earnings.total || 0);
      } else if (sortBy === 'name') {
        return a.providerName.localeCompare(b.providerName);
      } else {
        return a.category.localeCompare(b.category);
      }
    });

    setReferrals(sorted.slice(0, 7)); // Show top 7
  };

  const loadBadges = async () => {
    if (!user?.userId) return;
    const referralBadges = badgesService.getReferralBadges(user.userId);
    setBadges(referralBadges);
  };

  const loadTotalEarnings = async () => {
    if (!user?.userId) return;
    const earnings = await earningsService.getEarningsBreakdown(user.userId);
    setTotalEarnings(earnings.totalEarnings);
  };

  const validateReferralCode = async (code: ReferralCode): Promise<{ valid: boolean; reason?: string }> => {
    // Check if code is valid
    if (!code.referralCode || code.referralCode.trim().length === 0) {
      return { valid: false, reason: 'Referral code is empty' };
    }

    // Basic format validation
    if (code.referralCode.length < 3) {
      return { valid: false, reason: 'Referral code is too short' };
    }

    // Check for invalid characters
    if (!/^[a-zA-Z0-9_-]+$/.test(code.referralCode)) {
      return { valid: false, reason: 'Referral code contains invalid characters' };
    }
    
    // In production, would validate with provider API
    // For now, return valid if format is correct
    return { valid: true };
  };

  const handleReferralClick = async (code: ReferralCode) => {
    const validation = await validateReferralCode(code);
    
    if (!validation.valid) {
      Alert.alert(
        'Invalid Referral Code',
        `The referral code for ${code.providerName} is invalid: ${validation.reason}. Please update it in settings.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Update Code',
            onPress: () => setShowSettings(true),
          },
        ]
      );
      return;
    }

    // Open referral link
    const ReferralRedirectService = require('../../services/ReferralRedirectService').default;
    const referralService = ReferralRedirectService.getInstance();
    const referralLink = referralService.getReferralLink(code.providerId);
    
    if (referralLink) {
      const url = await referralCodeService.getReferralUrl(
        user!.userId,
        code.providerId,
        referralLink.url
      );
      const { Linking } = require('react-native');
      await Linking.openURL(url);
    }
  };

  if (!isVisible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="star" size={24} color="#F59E0B" />
          <Text style={styles.title}>Referrals & Badges</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.sortButton}
            onPress={() => {
              const options = ['total', 'name', 'category'];
              const currentIndex = options.indexOf(sortBy);
              const nextIndex = (currentIndex + 1) % options.length;
              setSortBy(options[nextIndex] as any);
            }}
          >
            <Ionicons name="swap-vertical" size={20} color="#3154A5" />
            <Text style={styles.sortButtonText}>
              {sortBy === 'total' ? 'Total' : sortBy === 'name' ? 'Name' : 'Category'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => setShowAllModal(true)}
          >
            <Ionicons name="add" size={24} color="#3154A5" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Total Earnings with Hover */}
      <TouchableOpacity
        style={styles.totalEarningsCard}
        onPress={() => setShowCharts(true)}
        onPressIn={() => setHoveredReferral('total')}
        onPressOut={() => setHoveredReferral(null)}
      >
        <Text style={styles.totalEarningsLabel}>Total Made:</Text>
        <Text style={styles.totalEarningsAmount}>${totalEarnings.toFixed(2)}</Text>
        {hoveredReferral === 'total' && (
          <View style={styles.hoverTooltip}>
            <Text style={styles.tooltipText}>
              Click to view detailed earnings charts with provider analytics
            </Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={20} color="#6B7280" />
      </TouchableOpacity>

      {/* Referrals Grid (7) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.referralsScroll}>
        {referrals.map((referral, index) => {
          const isValid = !invalidCodes.has(referral.providerId);
          
          return (
            <TouchableOpacity
              key={referral.providerId}
              style={[
                styles.referralCard,
                !isValid && styles.referralCardInvalid,
              ]}
              onPress={() => handleReferralClick(referral)}
            >
              {!isValid && (
                <View style={styles.invalidBadge}>
                  <Ionicons name="warning" size={16} color="#EF4444" />
                  <Text style={styles.invalidText}>Invalid</Text>
                </View>
              )}
              <View style={styles.referralHeader}>
                <Text style={styles.referralNumber}>{index + 1}</Text>
                <Ionicons
                  name={referral.isFavorite ? 'star' : 'star-outline'}
                  size={16}
                  color={referral.isFavorite ? '#F59E0B' : '#9CA3AF'}
                />
              </View>
              <Text style={styles.referralProvider} numberOfLines={1}>
                {referral.providerName}
              </Text>
              <Text style={styles.referralEarnings}>
                ${referral.earnings.total.toFixed(2)}
              </Text>
              <View style={styles.referralCategory}>
                <Text style={styles.referralCategoryText}>{referral.category}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Badges Display */}
      {badges.length > 0 && (
        <View style={styles.badgesSection}>
          <Text style={styles.badgesTitle}>Contribution Badges</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {badges.map(badge => (
              <View key={badge.id} style={styles.badgeCard}>
                <Ionicons name={badge.icon as any} size={24} color="#3154A5" />
                <Text style={styles.badgeTitle}>{badge.meta?.title}</Text>
                <Text style={styles.badgeDescription}>{badge.meta?.description}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* View All Modal */}
      <Modal
        visible={showAllModal}
        animationType="slide"
        onRequestClose={() => setShowAllModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>All Referrals</Text>
            <TouchableOpacity onPress={() => setShowAllModal(false)}>
              <Ionicons name="close" size={24} color="#111827" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent}>
            {referrals.map((referral, index) => (
              <TouchableOpacity
                key={referral.providerId}
                style={styles.allReferralItem}
                onPress={() => handleReferralClick(referral)}
              >
                <Text style={styles.allReferralName}>{referral.providerName}</Text>
                <Text style={styles.allReferralEarnings}>
                  ${referral.earnings.total.toFixed(2)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Settings Modal */}
      <ReferralCodeSettings
        visible={showSettings}
        onClose={() => {
          setShowSettings(false);
          loadReferrals();
        }}
      />

      {/* Earnings Charts Modal */}
      <ReferralEarningsCharts
        visible={showCharts}
        onClose={() => setShowCharts(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  sortButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3154A5',
  },
  viewAllButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0E7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalEarningsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#10B981',
    position: 'relative',
  },
  totalEarningsLabel: {
    fontSize: 14,
    color: '#065F46',
    fontWeight: '500',
  },
  totalEarningsAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
    flex: 1,
    textAlign: 'right',
    marginRight: 8,
  },
  hoverTooltip: {
    position: 'absolute',
    bottom: -40,
    left: 0,
    right: 0,
    backgroundColor: '#111827',
    borderRadius: 8,
    padding: 8,
    zIndex: 1000,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 12,
    textAlign: 'center',
  },
  referralsScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  referralCard: {
    width: 140,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  referralCardInvalid: {
    borderColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  invalidBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 10,
  },
  invalidText: {
    fontSize: 10,
    color: '#EF4444',
    fontWeight: '600',
  },
  referralHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  referralNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  referralProvider: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  referralEarnings: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
    marginBottom: 8,
  },
  referralCategory: {
    alignSelf: 'flex-start',
    backgroundColor: '#E0E7FF',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  referralCategoryText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#4338CA',
    textTransform: 'uppercase',
  },
  badgesSection: {
    marginTop: 16,
  },
  badgesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  badgeCard: {
    width: 120,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  badgeTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
    marginTop: 8,
    textAlign: 'center',
  },
  badgeDescription: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  allReferralItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  allReferralName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  allReferralEarnings: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
});

export default ReferralLayer;

