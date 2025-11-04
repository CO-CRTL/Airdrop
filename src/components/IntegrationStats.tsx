/**
 * IntegrationStats - Display wallet creation and connection statistics
 * <X> All-time Wallets Created
 * Wallets connected in the last 24 hours: <Y>
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface IntegrationStatsProps {
  totalWallets?: number;
  recentConnections?: number;
}

const IntegrationStats: React.FC<IntegrationStatsProps> = ({
  totalWallets,
  recentConnections
}) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalWallets: totalWallets || 0,
    recentConnections: recentConnections || 0,
    totalIntegrations: 0,
    activePartners: 0
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      // In production, fetch from backend/storage
      // const data = await fetchIntegrationStats();
      // setStats(data);
      
      // For now, use props or defaults
      if (totalWallets !== undefined) {
        setStats(prev => ({ ...prev, totalWallets }));
      }
      if (recentConnections !== undefined) {
        setStats(prev => ({ ...prev, recentConnections }));
      }
    } catch (error) {
      console.error('Error loading integration stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#3154A5" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.statRow}>
        <Ionicons name="wallet" size={24} color="#3154A5" />
        <View style={styles.statContent}>
          <Text style={styles.statValue}>{stats.totalWallets.toLocaleString()}</Text>
          <Text style={styles.statLabel}>All-time Wallets Created</Text>
        </View>
      </View>

      <View style={styles.statRow}>
        <Ionicons name="flash" size={24} color="#10B981" />
        <View style={styles.statContent}>
          <Text style={styles.statValue}>{stats.recentConnections.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Wallets connected in the last 24 hours</Text>
        </View>
      </View>

      {stats.totalIntegrations > 0 && (
        <View style={styles.statRow}>
          <Ionicons name="link" size={24} color="#F59E0B" />
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{stats.totalIntegrations.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Total Integrations</Text>
          </View>
        </View>
      )}

      {stats.activePartners > 0 && (
        <View style={styles.statRow}>
          <Ionicons name="people" size={24} color="#8B5CF6" />
          <View style={styles.statContent}>
            <Text style={styles.statValue}>{stats.activePartners.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Active Partners</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statContent: {
    marginLeft: 12,
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default IntegrationStats;

