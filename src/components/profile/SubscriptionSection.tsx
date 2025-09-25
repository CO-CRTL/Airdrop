import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Subscription } from '../../services/SubscriptionService';
import SubscriptionBadge from '../SubscriptionBadge';

interface SubscriptionSectionProps {
  subscription: Subscription | null;
  onUpgrade: () => void;
  onRenew: () => void;
  onViewDetails: () => void;
}

const SubscriptionSection: React.FC<SubscriptionSectionProps> = ({
  subscription,
  onUpgrade,
  onRenew,
  onViewDetails,
}) => {
  const getSubscriptionStatus = () => {
    if (!subscription) return 'Free';
    if (subscription.isActive) return 'Active';
    if (subscription.isExpired) return 'Expired';
    return 'Inactive';
  };

  const getSubscriptionColor = () => {
    const status = getSubscriptionStatus();
    switch (status) {
      case 'Active': return '#10B981';
      case 'Expired': return '#EF4444';
      case 'Inactive': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const formatExpiryDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Subscription</Text>
        <View style={[styles.statusBadge, { backgroundColor: getSubscriptionColor() + '20' }]}>
          <Text style={[styles.statusText, { color: getSubscriptionColor() }]}>
            {getSubscriptionStatus()}
          </Text>
        </View>
      </View>

      {subscription ? (
        <View style={styles.subscriptionInfo}>
          <View style={styles.subscriptionDetails}>
            <Text style={styles.subscriptionName}>{subscription.type}</Text>
            <Text style={styles.subscriptionDescription}>
              {subscription.description}
            </Text>
            
            {subscription.expiresAt && (
              <View style={styles.expiryContainer}>
                <Ionicons name="time-outline" size={16} color="#6B7280" />
                <Text style={styles.expiryText}>
                  {subscription.isExpired ? 'Expired' : 'Expires'} on {formatExpiryDate(subscription.expiresAt)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.subscriptionActions}>
            {subscription.isExpired ? (
              <TouchableOpacity style={styles.renewButton} onPress={onRenew}>
                <Ionicons name="refresh" size={16} color="#FFFFFF" />
                <Text style={styles.renewButtonText}>Renew</Text>
              </TouchableOpacity>
            ) : subscription.isActive ? (
              <TouchableOpacity style={styles.detailsButton} onPress={onViewDetails}>
                <Ionicons name="information-circle-outline" size={16} color="#3154A5" />
                <Text style={styles.detailsButtonText}>View Details</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.upgradeButton} onPress={onUpgrade}>
                <Ionicons name="arrow-up" size={16} color="#FFFFFF" />
                <Text style={styles.upgradeButtonText}>Upgrade</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.noSubscription}>
          <View style={styles.noSubscriptionIcon}>
            <Ionicons name="gift-outline" size={32} color="#6B7280" />
          </View>
          <Text style={styles.noSubscriptionTitle}>No Active Subscription</Text>
          <Text style={styles.noSubscriptionDescription}>
            Upgrade to unlock premium features and earn more rewards
          </Text>
          <TouchableOpacity style={styles.upgradeButton} onPress={onUpgrade}>
            <Ionicons name="arrow-up" size={16} color="#FFFFFF" />
            <Text style={styles.upgradeButtonText}>Upgrade Now</Text>
          </TouchableOpacity>
        </View>
      )}

      <SubscriptionBadge subscription={subscription} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  subscriptionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subscriptionDetails: {
    flex: 1,
  },
  subscriptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  subscriptionDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  expiryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expiryText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  subscriptionActions: {
    marginLeft: 16,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  renewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  renewButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  detailsButtonText: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  noSubscription: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noSubscriptionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  noSubscriptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  noSubscriptionDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
});

export default SubscriptionSection;
