import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Read - Books, Articles, Documents

interface ReadItem {
  id: string;
  type: 'book' | 'article' | 'document' | 'whitepaper';
  title: string;
  author: string;
  description?: string;
  coverUrl?: string;
  progress?: number;
  readTime?: string;
  category: string;
  isFavorite?: boolean;
}

const ReadScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [items, setItems] = useState<ReadItem[]>([]);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    // Mock data
    setItems([
      {
        id: '1',
        type: 'whitepaper',
        title: 'Cardano Whitepaper',
        author: 'IOHK',
        description: 'The technical foundation of the Cardano blockchain',
        category: 'crypto',
        readTime: '45 min',
        progress: 0.3,
      },
      {
        id: '2',
        type: 'book',
        title: 'The Bitcoin Standard',
        author: 'Saifedean Ammous',
        description: 'The decentralized alternative to central banking',
        category: 'crypto',
        readTime: '8h',
        progress: 0.65,
        isFavorite: true,
      },
      {
        id: '3',
        type: 'article',
        title: 'Understanding DeFi',
        author: 'Coin Realm',
        description: 'A comprehensive guide to decentralized finance',
        category: 'finance',
        readTime: '15 min',
      },
      {
        id: '4',
        type: 'document',
        title: 'Smart Contract Best Practices',
        author: 'Developer Community',
        category: 'development',
        readTime: '30 min',
      },
    ]);
  };

  const categories = [
    { key: 'all', label: 'All' },
    { key: 'crypto', label: 'Crypto' },
    { key: 'finance', label: 'Finance' },
    { key: 'development', label: 'Development' },
    { key: 'favorites', label: 'Favorites' },
  ];

  const getTypeIcon = (type: ReadItem['type']): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'book': return 'book';
      case 'article': return 'newspaper';
      case 'document': return 'document-text';
      case 'whitepaper': return 'document';
    }
  };

  const getTypeColor = (type: ReadItem['type']): string => {
    switch (type) {
      case 'book': return '#8B5CF6';
      case 'article': return '#3B82F6';
      case 'document': return '#10B981';
      case 'whitepaper': return '#F59E0B';
    }
  };

  const renderCategoryTabs = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.categoryContainer}
    >
      {categories.map(cat => (
        <TouchableOpacity
          key={cat.key}
          style={[
            styles.categoryTab,
            { backgroundColor: activeCategory === cat.key ? theme.colors.primary : theme.colors.surface },
          ]}
          onPress={() => setActiveCategory(cat.key)}
        >
          <Text
            style={[
              styles.categoryText,
              { color: activeCategory === cat.key ? '#fff' : theme.colors.text },
            ]}
          >
            {cat.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderReadItem = (item: ReadItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.readCard, { backgroundColor: theme.colors.surface }]}
    >
      <View style={[styles.coverContainer, { backgroundColor: getTypeColor(item.type) + '20' }]}>
        <Ionicons name={getTypeIcon(item.type)} size={32} color={getTypeColor(item.type)} />
      </View>
      <View style={styles.readInfo}>
        <View style={styles.readHeader}>
          <Text style={[styles.typeLabel, { color: getTypeColor(item.type) }]}>
            {item.type.toUpperCase()}
          </Text>
          {item.isFavorite && (
            <Ionicons name="heart" size={16} color="#EF4444" />
          )}
        </View>
        <Text style={[styles.readTitle, { color: theme.colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={[styles.readAuthor, { color: theme.colors.textSecondary }]}>
          by {item.author}
        </Text>
        {item.description && (
          <Text style={[styles.readDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <View style={styles.readMeta}>
          {item.readTime && (
            <View style={styles.metaItem}>
              <Ionicons name="time" size={12} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {item.readTime}
              </Text>
            </View>
          )}
          {item.progress !== undefined && (
            <View style={styles.progressContainer}>
              <View style={[styles.progressBar, { backgroundColor: theme.colors.background }]}>
                <View 
                  style={[
                    styles.progressFill, 
                    { 
                      width: `${item.progress * 100}%`,
                      backgroundColor: theme.colors.primary,
                    }
                  ]} 
                />
              </View>
              <Text style={[styles.progressText, { color: theme.colors.textSecondary }]}>
                {Math.round(item.progress * 100)}%
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const filteredItems = activeCategory === 'all' 
    ? items 
    : activeCategory === 'favorites'
    ? items.filter(i => i.isFavorite)
    : items.filter(i => i.category === activeCategory);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Read" userPYBalance={0} />

      {/* Continue Reading */}
      {items.some(i => i.progress && i.progress > 0 && i.progress < 1) && (
        <View style={[styles.continueSection, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Continue Reading</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {items
              .filter(i => i.progress && i.progress > 0 && i.progress < 1)
              .map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.continueCard, { backgroundColor: theme.colors.background }]}
                >
                  <View style={[styles.continueCover, { backgroundColor: getTypeColor(item.type) }]}>
                    <Ionicons name={getTypeIcon(item.type)} size={24} color="#fff" />
                  </View>
                  <Text style={[styles.continueTitle, { color: theme.colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <View style={[styles.continueProgress, { backgroundColor: theme.colors.surface }]}>
                    <View 
                      style={[
                        styles.continueProgressFill, 
                        { 
                          width: `${(item.progress || 0) * 100}%`,
                          backgroundColor: theme.colors.primary,
                        }
                      ]} 
                    />
                  </View>
                </TouchableOpacity>
              ))}
          </ScrollView>
        </View>
      )}

      {/* Categories */}
      {renderCategoryTabs()}

      {/* Reading List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {filteredItems.map(renderReadItem)}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  continueSection: {
    padding: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  continueCard: {
    width: 120,
    padding: 12,
    borderRadius: 12,
    marginRight: 12,
  },
  continueCover: {
    width: 96,
    height: 96,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  continueTitle: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  continueProgress: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  continueProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  categoryContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  readCard: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  coverContainer: {
    width: 80,
    height: 100,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readInfo: {
    flex: 1,
    marginLeft: 12,
  },
  readHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  readTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  readAuthor: {
    fontSize: 12,
    marginBottom: 4,
  },
  readDescription: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  readMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
  },
  progressContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 11,
    minWidth: 32,
  },
});

export default ReadScreen;

