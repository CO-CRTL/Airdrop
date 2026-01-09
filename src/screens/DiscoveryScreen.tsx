import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Discovery - Explore realms, content, people, and more

interface DiscoveryItem {
  id: string;
  type: 'realm' | 'user' | 'coin' | 'quest' | 'shop' | 'content';
  title: string;
  subtitle?: string;
  stats?: { label: string; value: string }[];
  trending?: boolean;
  verified?: boolean;
}

const DiscoveryScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'trending' | 'realms' | 'people' | 'coins' | 'quests'>('trending');
  const [items, setItems] = useState<DiscoveryItem[]>([]);

  useEffect(() => {
    loadDiscoveryContent();
  }, [activeTab]);

  const loadDiscoveryContent = async () => {
    // Mock data based on tab
    const mockItems: DiscoveryItem[] = [
      {
        id: '1',
        type: 'realm',
        title: 'Coin Realm',
        subtitle: 'The main metaverse hub',
        stats: [{ label: 'Players', value: '12.5K' }, { label: 'Quests', value: '234' }],
        trending: true,
        verified: true,
      },
      {
        id: '2',
        type: 'user',
        title: 'CryptoExplorer',
        subtitle: 'Top quest hunter',
        stats: [{ label: 'Quests', value: '1,234' }, { label: 'Level', value: '45' }],
        trending: true,
      },
      {
        id: '3',
        type: 'coin',
        title: 'REAL Token',
        subtitle: 'Utility token',
        stats: [{ label: 'Holders', value: '45K' }, { label: 'Price', value: '$0.15' }],
        trending: true,
      },
      {
        id: '4',
        type: 'quest',
        title: 'Daily Treasure Hunt',
        subtitle: '50 REAL reward',
        stats: [{ label: 'Completions', value: '5,678' }, { label: 'Difficulty', value: 'Easy' }],
      },
    ];
    setItems(mockItems);
  };

  const getTypeIcon = (type: DiscoveryItem['type']): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'realm': return 'planet';
      case 'user': return 'person';
      case 'coin': return 'logo-bitcoin';
      case 'quest': return 'shield-checkmark';
      case 'shop': return 'storefront';
      case 'content': return 'document';
    }
  };

  const getTypeColor = (type: DiscoveryItem['type']): string => {
    switch (type) {
      case 'realm': return '#8B5CF6';
      case 'user': return '#3B82F6';
      case 'coin': return '#F59E0B';
      case 'quest': return '#10B981';
      case 'shop': return '#EF4444';
      case 'content': return '#6B7280';
    }
  };

  const renderTabs = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.tabContainer}
    >
      {[
        { key: 'trending', label: 'Trending', icon: 'trending-up' },
        { key: 'realms', label: 'Realms', icon: 'planet' },
        { key: 'people', label: 'People', icon: 'people' },
        { key: 'coins', label: 'Coins', icon: 'logo-bitcoin' },
        { key: 'quests', label: 'Quests', icon: 'shield-checkmark' },
      ].map(tab => (
        <TouchableOpacity
          key={tab.key}
          style={[
            styles.tab,
            { backgroundColor: activeTab === tab.key ? theme.colors.primary : theme.colors.surface },
          ]}
          onPress={() => setActiveTab(tab.key as any)}
        >
          <Ionicons
            name={tab.icon as any}
            size={16}
            color={activeTab === tab.key ? '#fff' : theme.colors.text}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === tab.key ? '#fff' : theme.colors.text },
            ]}
          >
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderDiscoveryCard = (item: DiscoveryItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.discoveryCard, { backgroundColor: theme.colors.surface }]}
    >
      <View style={[styles.cardIcon, { backgroundColor: getTypeColor(item.type) + '20' }]}>
        <Ionicons name={getTypeIcon(item.type)} size={28} color={getTypeColor(item.type)} />
      </View>
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{item.title}</Text>
          {item.verified && <Ionicons name="checkmark-circle" size={16} color="#3B82F6" />}
          {item.trending && (
            <View style={[styles.trendingBadge, { backgroundColor: '#EF4444' + '20' }]}>
              <Ionicons name="trending-up" size={12} color="#EF4444" />
            </View>
          )}
        </View>
        {item.subtitle && (
          <Text style={[styles.cardSubtitle, { color: theme.colors.textSecondary }]}>
            {item.subtitle}
          </Text>
        )}
        {item.stats && (
          <View style={styles.statsContainer}>
            {item.stats.map((stat, index) => (
              <View key={index} style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.colors.primary }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{stat.label}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Discovery" userPYBalance={0} />

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search realms, people, coins..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs */}
      {renderTabs()}

      {/* Discovery Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {items.map(renderDiscoveryCard)}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  tabContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  discoveryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
    marginLeft: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  trendingBadge: {
    padding: 4,
    borderRadius: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  statLabel: {
    fontSize: 12,
  },
});

export default DiscoveryScreen;

