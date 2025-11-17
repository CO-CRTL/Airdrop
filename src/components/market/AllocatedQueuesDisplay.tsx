/**
 * Allocated Queues Display
 * Shows queues the user has joined (allocated) above Coin Market
 * Only visible for logged-in users
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import CustomQueueService from '../../services/CustomQueueService';

interface AllocatedQueue {
  queueId: string;
  queueName: string;
  isKOTL: boolean;
  uniqueWallets: number;
  priceToSign?: number;
  yourAirdrops: number;
  allTimeAirdrops: number;
  tokenTypes: string[];
  hasRequirements: boolean;
}

const AllocatedQueuesDisplay: React.FC<{
  onQueuePress?: (queueId: string) => void;
  onDiscoverMore?: () => void;
}> = ({ onQueuePress, onDiscoverMore }) => {
  const { isAuthenticated, user } = useAuth();
  const [allocatedQueues, setAllocatedQueues] = useState<AllocatedQueue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated && user?.userId) {
      loadAllocatedQueues();
    } else {
      setAllocatedQueues([]);
      setLoading(false);
    }
  }, [isAuthenticated, user?.userId]);

  const loadAllocatedQueues = async () => {
    try {
      setLoading(true);
      const customQueueService = CustomQueueService.getInstance();
      const allocations = await customQueueService.getUserAllocations(user!.userId);
      
      // Get queue details for each allocation
      const queueDetails: AllocatedQueue[] = [];
      for (const allocation of allocations) {
        const queue = await customQueueService.getQueue(allocation.queueId);
        if (queue) {
          const stats = await customQueueService.getAllQueueStats();
          const queueStats = stats.find(s => s.queueId === allocation.queueId);
          
          queueDetails.push({
            queueId: queue.queueId,
            queueName: queue.name,
            isKOTL: customQueueService.isCustomQueueMain() && 
                   customQueueService.getMainQueueId() === queue.queueId,
            uniqueWallets: queueStats?.uniqueWallets || 0,
            priceToSign: queueStats?.priceToSign,
            yourAirdrops: queueStats?.yourAirdrops || 0,
            allTimeAirdrops: queueStats?.allTimeAirdrops || 0,
            tokenTypes: queueStats?.tokenTypes || [],
            hasRequirements: (queue.requirements?.length || 0) > 0,
          });
        }
      }
      
      setAllocatedQueues(queueDetails);
    } catch (error) {
      console.error('Error loading allocated queues:', error);
      setAllocatedQueues([]);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated || !user?.userId) {
    return null; // Only show for logged-in users
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading queues...</Text>
      </View>
    );
  }

  if (allocatedQueues.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Allocated Queues</Text>
          <TouchableOpacity onPress={onDiscoverMore} style={styles.discoverButton}>
            <Text style={styles.discoverText}>Discover More</Text>
            <Ionicons name="arrow-forward" size={16} color="#3154A5" />
          </TouchableOpacity>
        </View>
        <Text style={styles.emptyText}>No queues allocated yet. Discover queues in Coin Market!</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Allocated Queues</Text>
        <TouchableOpacity onPress={onDiscoverMore} style={styles.discoverButton}>
          <Text style={styles.discoverText}>Discover More</Text>
          <Ionicons name="arrow-forward" size={16} color="#3154A5" />
        </TouchableOpacity>
      </View>
      
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
        {allocatedQueues.map((queue) => (
          <TouchableOpacity
            key={queue.queueId}
            style={styles.queueCard}
            onPress={() => onQueuePress?.(queue.queueId)}
          >
            <View style={styles.queueHeader}>
              <Text style={styles.queueName} numberOfLines={1}>{queue.queueName}</Text>
              {queue.isKOTL && (
                <View style={styles.kotlBadge}>
                  <Ionicons name="trophy" size={12} color="#F59E0B" />
                  <Text style={styles.kotlText}>KOTL</Text>
                </View>
              )}
            </View>
            
            <View style={styles.queueStats}>
              <View style={styles.statRow}>
                <Ionicons name="people-outline" size={12} color="#6B7280" />
                <Text style={styles.statText}>{queue.uniqueWallets} wallets</Text>
              </View>
              {queue.priceToSign !== undefined && (
                <View style={styles.statRow}>
                  <Ionicons name="cash-outline" size={12} color="#6B7280" />
                  <Text style={styles.statText}>
                    {queue.priceToSign > 0 ? `₳${queue.priceToSign}` : 'Free'}
                  </Text>
                </View>
              )}
              <View style={styles.statRow}>
                <Ionicons name="gift-outline" size={12} color="#6B7280" />
                <Text style={styles.statText}>{queue.yourAirdrops} airdrops</Text>
              </View>
            </View>
            
            {queue.hasRequirements && (
              <View style={styles.requirementsBadge}>
                <Ionicons name="checkmark-circle" size={10} color="#10B981" />
                <Text style={styles.requirementsText}>Requirements</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  discoverButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  discoverText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 8,
  },
  scrollView: {
    flexGrow: 0,
  },
  queueCard: {
    width: 200,
    padding: 12,
    marginRight: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  queueName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  kotlBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  kotlText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#F59E0B',
  },
  queueStats: {
    gap: 4,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: '#6B7280',
  },
  requirementsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 4,
  },
  requirementsText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#10B981',
  },
});

export default AllocatedQueuesDisplay;


