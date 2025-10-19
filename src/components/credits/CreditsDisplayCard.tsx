import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CALLERSCreditService from '../../services/CALLERSCreditService';

interface CreditsDisplayCardProps {
  userId: string;
  onPurchaseCredits: () => void;
  onViewHistory: () => void;
}

const CreditsDisplayCard: React.FC<CreditsDisplayCardProps> = ({
  userId,
  onPurchaseCredits,
  onViewHistory
}) => {
  const [credits, setCredits] = useState<CALLERSCredits | null>(null);
  const [usageStats, setUsageStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const creditService = CALLERSCreditService.getInstance();

  useEffect(() => {
    loadCreditsData();
  }, [userId]);

  const loadCreditsData = async () => {
    try {
      setIsLoading(true);
      const [creditsData, stats] = await Promise.all([
        creditService.getUserCredits(userId),
        creditService.getUsageStats(userId)
      ]);
      setCredits(creditsData);
      setUsageStats(stats);
    } catch (error) {
      console.error('Error loading credits data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getUsagePercentage = () => {
    if (!credits || credits.totalCredits === 0) return 0;
    return (credits.usedCredits / credits.totalCredits) * 100;
  };

  const getCreditsStatus = () => {
    if (!credits) return 'loading';
    if (credits.availableCredits === 0) return 'empty';
    if (credits.availableCredits < 1000) return 'low';
    return 'good';
  };

  const getStatusColor = () => {
    const status = getCreditsStatus();
    switch (status) {
      case 'empty': return '#EF4444';
      case 'low': return '#F59E0B';
      case 'good': return '#10B981';
      default: return '#6B7280';
    }
  };

  const getStatusText = () => {
    const status = getCreditsStatus();
    switch (status) {
      case 'empty': return 'No credits remaining';
      case 'low': return 'Low credits';
      case 'good': return 'Credits available';
      default: return 'Loading...';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#3154A5" />
          <Text style={styles.loadingText}>Loading credits...</Text>
        </View>
      </View>
    );
  }

  if (!credits) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Failed to load credits</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons name="diamond" size={24} color="#3154A5" />
          <Text style={styles.title}>CALLERS Credits</Text>
        </View>
        <TouchableOpacity onPress={onViewHistory} style={styles.historyButton}>
          <Ionicons name="time" size={16} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Credits Balance */}
      <View style={styles.balanceSection}>
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Available Credits</Text>
          <Text style={styles.balanceAmount}>
            {credits.availableCredits.toLocaleString()}
          </Text>
          <View style={styles.statusContainer}>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
            <Text style={[styles.statusText, { color: getStatusColor() }]}>
              {getStatusText()}
            </Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${getUsagePercentage()}%`,
                  backgroundColor: getStatusColor()
                }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            {credits.usedCredits.toLocaleString()} / {credits.totalCredits.toLocaleString()} used
          </Text>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.statsSection}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Total Purchased</Text>
          <Text style={styles.statValue}>
            {credits.totalCredits.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Total Used</Text>
          <Text style={styles.statValue}>
            {credits.usedCredits.toLocaleString()}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Auto Top-up</Text>
          <Text style={[styles.statValue, { color: credits.autoTopUp ? '#10B981' : '#6B7280' }]}>
            {credits.autoTopUp ? 'ON' : 'OFF'}
          </Text>
        </View>
      </View>

      {/* Usage by Service */}
      {usageStats && (
        <View style={styles.usageSection}>
          <Text style={styles.usageTitle}>Usage by Service</Text>
          <View style={styles.usageGrid}>
            {Object.entries(usageStats.creditsByService).map(([service, amount]) => (
              <View key={service} style={styles.usageItem}>
                <Text style={styles.usageService}>
                  {service.charAt(0).toUpperCase() + service.slice(1)}
                </Text>
                <Text style={styles.usageAmount}>
                  {Number(amount).toLocaleString()}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Free Tier Usage */}
      {usageStats && usageStats.freeTierUsage && Object.keys(usageStats.freeTierUsage).length > 0 && (
        <View style={styles.freeTierSection}>
          <Text style={styles.freeTierTitle}>Free Tier Usage Today</Text>
          <View style={styles.freeTierGrid}>
            {Object.entries(usageStats.freeTierUsage).map(([service, usage]) => (
              <View key={service} style={styles.freeTierItem}>
                <Text style={styles.freeTierService}>
                  {service.charAt(0).toUpperCase() + service.slice(1)}
                </Text>
                <Text style={styles.freeTierUsage}>
                  {Number(usage)} calls
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsSection}>
        <TouchableOpacity 
          style={styles.purchaseButton}
          onPress={onPurchaseCredits}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={styles.purchaseButtonText}>Buy Credits</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.historyButtonLarge}
          onPress={onViewHistory}
        >
          <Ionicons name="time" size={16} color="#3154A5" />
          <Text style={styles.historyButtonText}>View History</Text>
        </TouchableOpacity>
      </View>

      {/* Pricing Info */}
      <View style={styles.pricingInfo}>
        <Text style={styles.pricingText}>
          $1 = 1,000 CALLERS • Credits never expire
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  errorText: {
    textAlign: 'center',
    color: '#EF4444',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  historyButton: {
    padding: 4,
  },
  balanceSection: {
    marginBottom: 20,
  },
  balanceContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  balanceLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  statsSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  usageSection: {
    marginBottom: 16,
  },
  usageTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 8,
  },
  usageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  usageItem: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  usageService: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  usageAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  freeTierSection: {
    marginBottom: 16,
  },
  freeTierTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 8,
  },
  freeTierGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  freeTierItem: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  freeTierService: {
    fontSize: 12,
    color: '#059669',
    marginBottom: 2,
  },
  freeTierUsage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  actionsSection: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  purchaseButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 6,
  },
  purchaseButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  historyButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 6,
  },
  historyButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3154A5',
  },
  pricingInfo: {
    alignItems: 'center',
  },
  pricingText: {
    fontSize: 12,
    color: '#6B7280',
  },
});

export default CreditsDisplayCard;
