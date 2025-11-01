/**
 * Collaboration Orderbook Component
 * Fast-updating orderbook-style display for collaboration tasks
 * Updates every 500ms for real-time feel
 * Similar to trading screen - updates top-down
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import CollaborationService from '../../services/CollaborationService';

interface CollaborationTaskRow {
  id: string;
  taskId: string;
  title: string;
  creator: string;
  interactionType: string;
  contentType: string;
  platforms: string[];
  rewardAda: number;
  rewardErg: number;
  done: number;
  total: number;
  postUrl: string;
  timestamp: number;
}

const CollaborationOrderbook: React.FC = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<CollaborationTaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const scrollViewRef = useRef<ScrollView>(null);
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isScrollingRef = useRef(false);

  // Fast update interval (500ms for trading screen feel)
  const UPDATE_INTERVAL = 500;

  const loadTasks = useCallback(async () => {
    try {
      const activeTasks = await CollaborationService.getActiveTasks(100);
      
      // Transform to orderbook format
      const rows: CollaborationTaskRow[] = [];
      
      activeTasks.forEach(task => {
        task.interactionTypes.forEach((it: any) => {
          if (it.currentInteractions < it.maxInteractions) {
            rows.push({
              id: `${task.id}_${it.type}`,
              taskId: task.id,
              title: task.title.length > 40 ? task.title.substring(0, 40) + '...' : task.title,
              creator: task.contentCreatorName,
              interactionType: it.type.toUpperCase(),
              contentType: task.platform || 'MULTI',
              platforms: [task.platform], // Can be expanded if task has multiple platforms
              rewardAda: it.rewardAda,
              rewardErg: it.rewardErg,
              done: it.currentInteractions,
              total: it.maxInteractions,
              postUrl: task.postUrl,
              timestamp: task.createdAt ? new Date(task.createdAt).getTime() : Date.now(),
            });
          }
        });
      });

      // Sort by timestamp (newest first) - updates top down
      rows.sort((a, b) => b.timestamp - a.timestamp);

      setTasks(rows);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error loading collaboration tasks:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();

    // Start fast update interval
    updateIntervalRef.current = setInterval(() => {
      if (!isScrollingRef.current) {
        loadTasks();
      }
    }, UPDATE_INTERVAL);

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, [loadTasks]);

  const handleInteraction = useCallback(async (taskId: string, interactionType: string, postUrl: string) => {
    if (!user) {
      Alert.alert('Login Required', 'Please log in to interact with collaborations');
      return;
    }

    try {
      // Get user wallet addresses from OAuth wallet or connected wallet
      // For now, we'll pass undefined and let the service handle it
      // In production, you'd get these from the user's connected wallet
      let cardanoAddress: string | undefined;
      let ergoAddress: string | undefined;

      try {
        const OAuthWalletService = (await import('../../services/OAuthWalletService')).default;
        const oauthWallet = await OAuthWalletService.getInstance().getOAuthWallet(user.id);
        cardanoAddress = oauthWallet.address;
        // Generate ERG address from Cardano (simplified)
        // In production, use proper wallet derivation
      } catch (error) {
        console.warn('Could not get OAuth wallet, proceeding without addresses');
      }

      const result = await CollaborationService.recordInteraction(
        taskId,
        user.id,
        user.username || user.email || 'User',
        interactionType.toLowerCase() as any,
        cardanoAddress,
        ergoAddress
      );

      if (result.success) {
        // Open post URL immediately
        Linking.openURL(postUrl);
        
        // Quick success indicator (optional)
        Alert.alert(
          '✓ Interaction Recorded',
          `${result.payoutAda?.toFixed(3)} ADA / ${result.payoutErg?.toFixed(4)} ERG earned!`,
          [{ text: 'OK' }],
          { cancelable: true }
        );
        
        // Refresh immediately
        loadTasks();
      } else {
        Alert.alert('Unable to Interact', result.error || 'Task may be full or expired');
      }
    } catch (error) {
      console.error('Error recording interaction:', error);
      Alert.alert('Error', 'Failed to record interaction');
    }
  }, [user, loadTasks]);

  const handleScrollBegin = useCallback(() => {
    isScrollingRef.current = true;
  }, []);

  const handleScrollEnd = useCallback(() => {
    isScrollingRef.current = false;
    // Refresh after scroll ends
    setTimeout(() => loadTasks(), 100);
  }, [loadTasks]);

  const renderRow = useCallback(({ item, index }: { item: CollaborationTaskRow; index: number }) => {
    const progressPercent = (item.done / item.total) * 100;
    const isHighValue = item.rewardAda >= 1 || item.rewardErg >= 0.01;
    const isLowAvailability = item.total - item.done <= 5;

    return (
      <TouchableOpacity
        style={[
          styles.row,
          isHighValue && styles.rowHighValue,
          isLowAvailability && styles.rowLowAvailability,
          index % 2 === 0 && styles.rowEven,
        ]}
        onPress={() => handleInteraction(item.taskId, item.interactionType, item.postUrl)}
        activeOpacity={0.7}
      >
        {/* Reward Value */}
        <View style={styles.valueColumn}>
          <Text style={[styles.valueAda, isHighValue && styles.valueHigh]}>
            {item.rewardAda.toFixed(2)}
          </Text>
          <Text style={[styles.valueErg, isHighValue && styles.valueHigh]}>
            {item.rewardErg.toFixed(4)}
          </Text>
        </View>

        {/* Interaction Type */}
        <View style={styles.typeColumn}>
          <Text style={styles.interactionType}>{item.interactionType}</Text>
        </View>

        {/* Content Info */}
        <View style={styles.contentColumn}>
          <Text style={styles.titleText} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.creatorText}>{item.creator}</Text>
        </View>

        {/* Platforms */}
        <View style={styles.platformColumn}>
          <Text style={styles.platformText}>{item.contentType}</Text>
          {item.platforms.length > 1 && (
            <Text style={styles.platformCount}>+{item.platforms.length - 1}</Text>
          )}
        </View>

        {/* Progress */}
        <View style={styles.progressColumn}>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${progressPercent}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {item.done}/{item.total}
          </Text>
        </View>

        {/* Action Indicator */}
        <View style={styles.actionColumn}>
          <Ionicons 
            name="flash" 
            size={16} 
            color={item.total - item.done > 0 ? '#10B981' : '#9CA3AF'} 
          />
        </View>
      </TouchableOpacity>
    );
  }, [handleInteraction]);

  if (loading && tasks.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3154A5" />
        <Text style={styles.loadingText}>Loading collaborations...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="people" size={24} color="#3154A5" />
          <View>
            <Text style={styles.headerTitle}>COLLABORATION</Text>
            <Text style={styles.headerSubtitle}>
              {tasks.length} tasks • Updated {lastUpdate.toLocaleTimeString()}
            </Text>
          </View>
        </View>
      </View>

      {/* Column Headers */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerText, styles.valueHeader]}>VALUE</Text>
        <Text style={[styles.headerText, styles.typeHeader]}>TYPE</Text>
        <Text style={[styles.headerText, styles.contentHeader]}>CONTENT</Text>
        <Text style={[styles.headerText, styles.platformHeader]}>PLATFORM</Text>
        <Text style={[styles.headerText, styles.progressHeader]}>PROGRESS</Text>
        <Text style={[styles.headerText, styles.actionHeader]}>⚡</Text>
      </View>

      {/* Orderbook Rows - Using FlatList for better performance */}
      <FlatList
        ref={scrollViewRef as any}
        data={tasks}
        renderItem={renderRow}
        keyExtractor={(item) => item.id}
        onScrollBeginDrag={handleScrollBegin}
        onScrollEndDrag={handleScrollEnd}
        onMomentumScrollBegin={handleScrollBegin}
        onMomentumScrollEnd={handleScrollEnd}
        showsVerticalScrollIndicator={true}
        initialNumToRender={20}
        maxToRenderPerBatch={10}
        windowSize={10}
        removeClippedSubviews={true}
        getItemLayout={(data, index) => ({
          length: 60,
          offset: 60 * index,
          index,
        })}
        style={styles.list}
        contentContainerStyle={styles.listContent}
      />

      {/* Footer Info */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Tap any row to interact • Updates every {UPDATE_INTERVAL}ms • First-come-first-served
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  headerRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 2,
    borderBottomColor: '#E5E7EB',
    marginBottom: 4,
  },
  headerText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  valueHeader: { width: '15%' },
  typeHeader: { width: '10%' },
  contentHeader: { width: '30%' },
  platformHeader: { width: '12%' },
  progressHeader: { width: '18%' },
  actionHeader: { width: '5%', textAlign: 'center' },
  list: {
    flex: 1,
    maxHeight: 600,
  },
  listContent: {
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    minHeight: 60,
  },
  rowEven: {
    backgroundColor: '#FAFAFA',
  },
  rowHighValue: {
    backgroundColor: '#F0FDF4',
    borderLeftWidth: 3,
    borderLeftColor: '#10B981',
  },
  rowLowAvailability: {
    backgroundColor: '#FEF3C7',
  },
  valueColumn: {
    width: '15%',
    alignItems: 'flex-start',
  },
  valueAda: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
    fontFamily: 'monospace',
  },
  valueErg: {
    fontSize: 10,
    fontWeight: '600',
    color: '#3154A5',
    fontFamily: 'monospace',
    marginTop: 2,
  },
  valueHigh: {
    fontSize: 13,
    fontWeight: '800',
  },
  typeColumn: {
    width: '10%',
    alignItems: 'center',
  },
  interactionType: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6366F1',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contentColumn: {
    width: '30%',
    paddingRight: 8,
  },
  titleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  creatorText: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 2,
  },
  platformColumn: {
    width: '12%',
    alignItems: 'center',
  },
  platformText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#374151',
    textTransform: 'uppercase',
  },
  platformCount: {
    fontSize: 9,
    color: '#9CA3AF',
    marginTop: 2,
  },
  progressColumn: {
    width: '18%',
    alignItems: 'center',
  },
  progressBarContainer: {
    width: '100%',
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#374151',
    fontFamily: 'monospace',
  },
  actionColumn: {
    width: '5%',
    alignItems: 'center',
  },
  footer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerText: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default CollaborationOrderbook;

