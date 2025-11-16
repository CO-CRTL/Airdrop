/**
 * Cloud List Component
 * Shows cloud solutions with network size in PB (scaled to EB/ZB/YB)
 * Toggle between $ Made and Network Size
 * Expandable to show operators, services, and user totals
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CloudNetworkService, { CloudNetworkStats, Operator, ServiceBreakdown, UserProviderTotals } from '../../services/CloudNetworkService';
import DataScalingService from '../../services/DataScalingService';
import CloudExpansionView from './CloudExpansionView';

interface CloudListProps {
  sortBy: 'revenue' | 'networkSize';
}

const CloudList: React.FC<CloudListProps> = ({ sortBy }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [clouds, setClouds] = useState<CloudNetworkStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCloud, setExpandedCloud] = useState<string | null>(null);
  const scalingService = DataScalingService.getInstance();

  useEffect(() => {
    loadClouds();
  }, [sortBy]);

  const loadClouds = async () => {
    try {
      setLoading(true);
      const service = CloudNetworkService.getInstance();
      const sorted = await service.getAllCloudNetworks(sortBy === 'revenue' ? 'revenue' : 'networkSize');
      setClouds(sorted);
    } catch (error) {
      console.error('Error loading clouds:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView style={styles.scrollView}>
        {clouds.map(cloud => {
          const scaledNetwork = scalingService.formatData(cloud.networkSize);
          return (
            <CloudCard
              key={cloud.cloudId}
              cloud={cloud}
              scaledNetwork={scaledNetwork}
              isExpanded={expandedCloud === cloud.cloudId}
              onPress={() => setExpandedCloud(expandedCloud === cloud.cloudId ? null : cloud.cloudId)}
            />
          );
        })}
      </ScrollView>

      {/* Expanded Cloud Modal */}
      {expandedCloud && (
        <CloudExpansionView
          cloud={clouds.find(c => c.cloudId === expandedCloud)!}
          visible={!!expandedCloud}
          onClose={() => setExpandedCloud(null)}
        />
      )}
    </View>
  );
};

interface CloudCardProps {
  cloud: CloudNetworkStats;
  scaledNetwork: { display: string; fullName: string; tooltip: string };
  isExpanded: boolean;
  onPress: () => void;
}

const CloudCard: React.FC<CloudCardProps> = ({ cloud, scaledNetwork, isExpanded, onPress }) => {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.cloudCard, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cloudHeader}>
        <Text style={[styles.cloudName, { color: theme.colors.text }]}>{cloud.name}</Text>
        <Ionicons
          name={isExpanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.colors.textSecondary}
        />
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Network Size</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]} title={scaledNetwork.tooltip}>
            {scaledNetwork.display}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>% Share</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {cloud.networkShare.toFixed(2)}%
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>$ Made</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            ${cloud.revenueGenerated.toLocaleString()}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Downtime</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {cloud.downtime.toFixed(2)}%
          </Text>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStats}>
        <View style={styles.quickStat}>
          <Ionicons name="server" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.quickStatText, { color: theme.colors.textSecondary }]}>
            {cloud.chainsHosting.length} Chains
          </Text>
        </View>
        <View style={styles.quickStat}>
          <Ionicons name="wallet" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.quickStatText, { color: theme.colors.textSecondary }]}>
            {cloud.walletsHosting.toLocaleString()} Wallets
          </Text>
        </View>
        <View style={styles.quickStat}>
          <Ionicons name="trophy" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.quickStatText, { color: theme.colors.textSecondary }]}>
            {cloud.qpGenerated.toLocaleString()} qp
          </Text>
        </View>
        <View style={styles.quickStat}>
          <Ionicons name="cash" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.quickStatText, { color: theme.colors.textSecondary }]}>
            ${cloud.referralDollarsGenerated.toLocaleString()} Referral
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  cloudCard: {
    padding: 16,
    margin: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cloudHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cloudName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  quickStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quickStatText: {
    fontSize: 12,
  },
});

export default CloudList;

