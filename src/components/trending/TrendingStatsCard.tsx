import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TrendingStatsService, { TrendingStatsData, TrendingStat } from '../../services/TrendingStatsService';

interface TrendingStatsCardProps {
  onServerPress?: (serverId: string, serverName: string) => void;
}

const TrendingStatsCard: React.FC<TrendingStatsCardProps> = ({ onServerPress }) => {
  const [trendingData, setTrendingData] = useState<TrendingStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<'joins' | 'messages' | 'reactions'>('joins');

  useEffect(() => {
    loadTrendingData();
  }, []);

  const loadTrendingData = async () => {
    try {
      setLoading(true);
      const service = TrendingStatsService.getInstance();
      const data = await service.getTrendingStats();
      setTrendingData(data);
    } catch (error) {
      console.error('Error loading trending data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'joins': return 'person-add';
      case 'messages': return 'chatbubbles';
      case 'reactions': return 'heart';
      default: return 'trending-up';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'joins': return '#10B981';
      case 'messages': return '#3B82F6';
      case 'reactions': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'joins': return 'Joins';
      case 'messages': return 'Messages';
      case 'reactions': return 'Reactions';
      default: return 'Trending';
    }
  };

  const formatCount = (count: number) => {
    if (count >= 1000) {
      return (count / 1000).toFixed(1) + 'K';
    }
    return count.toString();
  };

  const renderTrendingItem = (item: TrendingStat, index: number) => (
    <TouchableOpacity
      key={item.id}
      style={styles.trendingItem}
      onPress={() => onServerPress?.(item.serverId, item.serverName)}
    >
      <View style={styles.rankContainer}>
        <View style={[styles.rankBadge, { backgroundColor: getTypeColor(selectedType) }]}>
          <Text style={styles.rankText}>#{index + 1}</Text>
        </View>
      </View>
      
      <View style={styles.serverInfo}>
        <Text style={styles.serverName} numberOfLines={1}>
          {item.serverName}
        </Text>
        <View style={styles.statsRow}>
          <Ionicons 
            name={getTypeIcon(selectedType) as any} 
            size={12} 
            color={getTypeColor(selectedType)} 
          />
          <Text style={[styles.countText, { color: getTypeColor(selectedType) }]}>
            {formatCount(item.count)} {getTypeLabel(selectedType).toLowerCase()}
          </Text>
        </View>
      </View>
      
      <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🔥 Trending</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#3154A5" />
          <Text style={styles.loadingText}>Loading trending stats...</Text>
        </View>
      </View>
    );
  }

  if (!trendingData) {
    return null;
  }

  const currentStats = trendingData[selectedType];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔥 Trending</Text>
        <Text style={styles.subtitle}>Resets at 00:00 UTC</Text>
      </View>

      {/* Type Selector */}
      <View style={styles.typeSelector}>
        {(['joins', 'messages', 'reactions'] as const).map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.typeButton,
              selectedType === type && styles.typeButtonActive
            ]}
            onPress={() => setSelectedType(type)}
          >
            <Ionicons 
              name={getTypeIcon(type) as any} 
              size={16} 
              color={selectedType === type ? '#fff' : getTypeColor(type)} 
            />
            <Text style={[
              styles.typeButtonText,
              selectedType === type && styles.typeButtonTextActive
            ]}>
              {getTypeLabel(type)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Trending List */}
      <View style={styles.trendingList}>
        {currentStats.map((item, index) => renderTrendingItem(item, index))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  typeSelector: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  typeButtonActive: {
    backgroundColor: '#3154A5',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  trendingList: {
    gap: 8,
  },
  trendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  rankContainer: {
    marginRight: 12,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  serverInfo: {
    flex: 1,
  },
  serverName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default TrendingStatsCard;
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TrendingStatsService, { TrendingStatsData, TrendingStat } from '../../services/TrendingStatsService';

interface TrendingStatsCardProps {
  onServerPress?: (serverId: string, serverName: string) => void;
}

const TrendingStatsCard: React.FC<TrendingStatsCardProps> = ({ onServerPress }) => {
  const [trendingData, setTrendingData] = useState<TrendingStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<'joins' | 'messages' | 'reactions'>('joins');

  useEffect(() => {
    loadTrendingData();
  }, []);

  const loadTrendingData = async () => {
    try {
      setLoading(true);
      const service = TrendingStatsService.getInstance();
      const data = await service.getTrendingStats();
      setTrendingData(data);
    } catch (error) {
      console.error('Error loading trending data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'joins': return 'person-add';
      case 'messages': return 'chatbubbles';
      case 'reactions': return 'heart';
      default: return 'trending-up';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'joins': return '#10B981';
      case 'messages': return '#3B82F6';
      case 'reactions': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'joins': return 'Joins';
      case 'messages': return 'Messages';
      case 'reactions': return 'Reactions';
      default: return 'Trending';
    }
  };

  const formatCount = (count: number) => {
    if (count >= 1000) {
      return (count / 1000).toFixed(1) + 'K';
    }
    return count.toString();
  };

  const renderTrendingItem = (item: TrendingStat, index: number) => (
    <TouchableOpacity
      key={item.id}
      style={styles.trendingItem}
      onPress={() => onServerPress?.(item.serverId, item.serverName)}
    >
      <View style={styles.rankContainer}>
        <View style={[styles.rankBadge, { backgroundColor: getTypeColor(selectedType) }]}>
          <Text style={styles.rankText}>#{index + 1}</Text>
        </View>
      </View>
      
      <View style={styles.serverInfo}>
        <Text style={styles.serverName} numberOfLines={1}>
          {item.serverName}
        </Text>
        <View style={styles.statsRow}>
          <Ionicons 
            name={getTypeIcon(selectedType) as any} 
            size={12} 
            color={getTypeColor(selectedType)} 
          />
          <Text style={[styles.countText, { color: getTypeColor(selectedType) }]}>
            {formatCount(item.count)} {getTypeLabel(selectedType).toLowerCase()}
          </Text>
        </View>
      </View>
      
      <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🔥 Trending</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#3154A5" />
          <Text style={styles.loadingText}>Loading trending stats...</Text>
        </View>
      </View>
    );
  }

  if (!trendingData) {
    return null;
  }

  const currentStats = trendingData[selectedType];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🔥 Trending</Text>
        <Text style={styles.subtitle}>Resets at 00:00 UTC</Text>
      </View>

      {/* Type Selector */}
      <View style={styles.typeSelector}>
        {(['joins', 'messages', 'reactions'] as const).map((type) => (
          <TouchableOpacity
            key={type}
            style={[
              styles.typeButton,
              selectedType === type && styles.typeButtonActive
            ]}
            onPress={() => setSelectedType(type)}
          >
            <Ionicons 
              name={getTypeIcon(type) as any} 
              size={16} 
              color={selectedType === type ? '#fff' : getTypeColor(type)} 
            />
            <Text style={[
              styles.typeButtonText,
              selectedType === type && styles.typeButtonTextActive
            ]}>
              {getTypeLabel(type)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Trending List */}
      <View style={styles.trendingList}>
        {currentStats.map((item, index) => renderTrendingItem(item, index))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  typeSelector: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  typeButtonActive: {
    backgroundColor: '#3154A5',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  trendingList: {
    gap: 8,
  },
  trendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  rankContainer: {
    marginRight: 12,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  serverInfo: {
    flex: 1,
  },
  serverName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default TrendingStatsCard;
