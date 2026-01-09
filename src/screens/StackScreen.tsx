import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Stack is the renamed Feed page
// Shows incoming coins with refresh loading symbol

type StackFilter = 'all' | 'match' | 'coins' | 'shop' | 'recommended';

interface StackItem {
  id: string;
  type: 'coin' | 'match' | 'quest' | 'shop' | 'recommendation';
  title: string;
  description?: string;
  value?: number;
  currency?: string;
  timestamp: string;
  source?: string;
  imageUrl?: string;
}

const StackScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState<StackFilter>('all');
  const [items, setItems] = useState<StackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStackItems();
  }, [activeFilter]);

  const loadStackItems = async () => {
    setLoading(true);
    try {
      // Load stack items based on filter
      const mockItems: StackItem[] = [
        {
          id: '1',
          type: 'coin',
          title: 'ADA Received',
          description: 'From Quest completion',
          value: 5.5,
          currency: 'ADA',
          timestamp: new Date().toISOString(),
          source: 'Coin Realm',
        },
        {
          id: '2',
          type: 'match',
          title: 'New Match!',
          description: 'CryptoExplorer wants to connect',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: '3',
          type: 'quest',
          title: 'Quest Completed',
          description: 'Collected 10 coins in Coin Realm',
          value: 100,
          currency: 'REAL',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
        },
        {
          id: '4',
          type: 'recommendation',
          title: 'Recommended Realm',
          description: 'Based on your activity',
          timestamp: new Date(Date.now() - 10800000).toISOString(),
          source: 'AI Recommendation',
        },
      ];

      // Filter based on active filter
      const filtered = activeFilter === 'all' 
        ? mockItems 
        : mockItems.filter(item => {
            switch (activeFilter) {
              case 'match': return item.type === 'match';
              case 'coins': return item.type === 'coin';
              case 'shop': return item.type === 'shop';
              case 'recommended': return item.type === 'recommendation';
              default: return true;
            }
          });

      setItems(filtered);
    } catch (error) {
      console.error('Error loading stack items:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStackItems();
    setRefreshing(false);
  };

  const getItemIcon = (type: StackItem['type']): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'coin': return 'logo-bitcoin';
      case 'match': return 'heart';
      case 'quest': return 'shield-checkmark';
      case 'shop': return 'cart';
      case 'recommendation': return 'sparkles';
      default: return 'ellipse';
    }
  };

  const getItemColor = (type: StackItem['type']): string => {
    switch (type) {
      case 'coin': return '#F59E0B';
      case 'match': return '#EF4444';
      case 'quest': return '#10B981';
      case 'shop': return '#3B82F6';
      case 'recommendation': return '#8B5CF6';
      default: return '#6B7280';
    }
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
  };

  const renderFilterButtons = () => (
    <View style={styles.filterContainer}>
      {[
        { key: 'all', label: 'All', icon: 'apps' },
        { key: 'match', label: 'Match', icon: 'heart' },
        { key: 'coins', label: 'Coins', icon: 'logo-bitcoin' },
        { key: 'shop', label: 'Shop', icon: 'cart' },
        { key: 'recommended', label: 'For You', icon: 'sparkles' },
      ].map(filter => (
        <TouchableOpacity
          key={filter.key}
          style={[
            styles.filterButton,
            { backgroundColor: activeFilter === filter.key ? theme.colors.primary : theme.colors.surface },
          ]}
          onPress={() => setActiveFilter(filter.key as StackFilter)}
        >
          <Ionicons
            name={filter.icon as any}
            size={14}
            color={activeFilter === filter.key ? '#fff' : theme.colors.text}
          />
          <Text
            style={[
              styles.filterText,
              { color: activeFilter === filter.key ? '#fff' : theme.colors.text },
            ]}
          >
            {filter.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderStackItem = (item: StackItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.stackItem, { backgroundColor: theme.colors.surface }]}
    >
      <View style={[styles.itemIcon, { backgroundColor: getItemColor(item.type) + '20' }]}>
        <Ionicons name={getItemIcon(item.type)} size={24} color={getItemColor(item.type)} />
      </View>
      <View style={styles.itemContent}>
        <Text style={[styles.itemTitle, { color: theme.colors.text }]}>{item.title}</Text>
        {item.description && (
          <Text style={[styles.itemDescription, { color: theme.colors.textSecondary }]}>
            {item.description}
          </Text>
        )}
        <View style={styles.itemMeta}>
          {item.value && (
            <Text style={[styles.itemValue, { color: getItemColor(item.type) }]}>
              +{item.value} {item.currency}
            </Text>
          )}
          <Text style={[styles.itemTimestamp, { color: theme.colors.textSecondary }]}>
            {formatTimestamp(item.timestamp)}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Stack" userPYBalance={0} />

      {/* Filters */}
      {renderFilterButtons()}

      {/* Stack Items */}
      <ScrollView
        style={styles.stackContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            {/* Loading symbol for incoming coins */}
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
              Loading stack...
            </Text>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="layers-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.text }]}>
              Your stack is empty
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Complete quests and collect coins to fill your stack
            </Text>
          </View>
        ) : (
          items.map(renderStackItem)
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 6,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 16,
    gap: 4,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '500',
  },
  stackContainer: {
    flex: 1,
    padding: 16,
  },
  stackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    marginLeft: 12,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemDescription: {
    fontSize: 14,
    marginTop: 2,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  itemValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  itemTimestamp: {
    fontSize: 12,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default StackScreen;

