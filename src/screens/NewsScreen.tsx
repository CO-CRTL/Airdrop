import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  FlatList,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Linking } from 'expo-linking';
import AppHeader from '../components/AppHeader';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import NewsAggregationService, { NewsArticle } from '../services/NewsAggregationService';
import ExternalRedirectService from '../services/ExternalRedirectService';

const { width } = Dimensions.get('window');

type NewsCategory = 'all' | 'crypto' | 'traditional';

const NewsScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const { isAuthenticated } = useAuth();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<NewsCategory>('all');
  
  const newsService = NewsAggregationService.getInstance();
  const redirectService = ExternalRedirectService.getInstance();

  useEffect(() => {
    loadArticles();
  }, [activeCategory]);

  const loadArticles = async () => {
    setLoading(true);
    try {
      const result = await newsService.searchNews(
        searchQuery || undefined,
        activeCategory,
        20
      );
      setArticles(result.articles);
    } catch (error) {
      console.error('Error loading articles:', error);
      Alert.alert('Error', 'Failed to load news articles');
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadArticles();
    setRefreshing(false);
  };

  const handleSearch = () => {
    loadArticles();
  };

  const handleArticlePress = async (article: NewsArticle) => {
    try {
      Alert.alert(
        'External News Source',
        `This will open ${article.source} in your browser. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open Article', 
            onPress: async () => {
              const result = await redirectService.handleProductClick({
                productId: article.id,
                provider: article.source,
                externalUrl: article.url,
                productTitle: article.title,
                price: 0,
                currency: 'N/A'
              });
              
              if (!result.success) {
                Alert.alert('Error', result.error || 'Failed to open article');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error handling article press:', error);
      Alert.alert('Error', 'Failed to open article');
    }
  };

  const renderArticleCard = (article: NewsArticle) => (
    <TouchableOpacity
      key={article.id}
      style={[styles.articleCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleArticlePress(article)}
      activeOpacity={0.7}
    >
      {article.imageUrl && (
        <Image source={{ uri: article.imageUrl }} style={styles.articleImage} />
      )}
      
      <View style={styles.articleContent}>
        <View style={styles.articleHeader}>
          <Text style={[styles.articleSource, { color: theme.colors.primary }]}>
            {article.source}
          </Text>
          {article.isCrypto && (
            <View style={styles.cryptoBadge}>
              <Ionicons name="logo-bitcoin" size={12} color="#FFB800" />
              <Text style={styles.cryptoBadgeText}>Crypto</Text>
            </View>
          )}
        </View>

        <Text style={[styles.articleTitle, { color: theme.colors.text }]} numberOfLines={3}>
          {article.title}
        </Text>
        
        <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
          {article.description}
        </Text>
        
        <View style={styles.articleMeta}>
          <Ionicons name="time-outline" size={12} color={theme.colors.textSecondary} />
          <Text style={[styles.articleMetaText, { color: theme.colors.textSecondary }]}>
            {new Date(article.publishedAt).toLocaleDateString()}
          </Text>
          {article.author && (
            <>
              <Text style={[styles.articleMetaText, { color: theme.colors.textSecondary }]}> • </Text>
              <Text style={[styles.articleMetaText, { color: theme.colors.textSecondary }]}>
                {article.author}
              </Text>
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <AppHeader title="News" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>
            Loading news...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="News" />
      
      {/* Category Filter */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={[styles.categoryContainer, { backgroundColor: theme.colors.surface }]}
        contentContainerStyle={styles.categoryContent}
      >
        {[
          { id: 'all' as NewsCategory, name: 'All News', icon: 'newspaper' },
          { id: 'crypto' as NewsCategory, name: 'Crypto', icon: 'logo-bitcoin' },
          { id: 'traditional' as NewsCategory, name: 'Traditional', icon: 'document-text' },
        ].map((category) => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryButton,
              activeCategory === category.id && styles.categoryButtonActive
            ]}
            onPress={() => setActiveCategory(category.id)}
          >
            <Ionicons 
              name={category.icon as any} 
              size={18} 
              color={activeCategory === category.id ? '#FFFFFF' : theme.colors.textSecondary} 
            />
            <Text style={[
              styles.categoryButtonText,
              activeCategory === category.id && styles.categoryButtonTextActive
            ]}>
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text, backgroundColor: theme.colors.background }]}
          placeholder="Search articles..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
        />
        <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
          <Ionicons name="search" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Articles List */}
      <FlatList
        data={articles}
        renderItem={({ item }) => renderArticleCard(item)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.articlesList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="newspaper-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyStateText, { color: theme.colors.text }]}>
              No articles found
            </Text>
            <Text style={[styles.emptyStateSubtext, { color: theme.colors.textSecondary }]}>
              Try a different search or category
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  categoryContainer: {
    maxHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  categoryContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  categoryButtonActive: {
    backgroundColor: '#3154A5',
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 6,
  },
  categoryButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 8,
    fontSize: 16,
    marginRight: 8,
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  articlesList: {
    padding: 16,
  },
  articleCard: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  articleImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  articleContent: {
    padding: 16,
  },
  articleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  articleSource: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  cryptoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFB80020',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    gap: 4,
  },
  cryptoBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFB800',
  },
  articleTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    lineHeight: 24,
  },
  articleDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  articleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  articleMetaText: {
    fontSize: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyStateText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyStateSubtext: {
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center',
  },
});

export default NewsScreen;

