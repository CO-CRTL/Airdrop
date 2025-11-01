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
import LibraryService, { BookItem, AcademicPaper } from '../services/LibraryService';
import LettersService, { Newsletter, LetterItem } from '../services/LettersService';
import PapersService from '../services/PapersService';
import LicensesService, { OssLicense } from '../services/LicensesService';
import ExternalRedirectService from '../services/ExternalRedirectService';

const { width } = Dimensions.get('window');

type NewsCategory = 'all' | 'crypto' | 'traditional' | 'sports';
type ContentType = 'all' | 'articles' | 'letters' | 'library' | 'papers';
type TimeFilter = '1h' | '12h' | '24h' | 'all';

// Sports genres/categories
export const SPORTS_GENRES = [
  'Premier League',
  'Champions League',
  'La Liga',
  'F1',
  'NFL',
  'MLB',
  'NBA',
  'Tennis',
  'Golf',
  'Cricket',
  'Live',
  'World Cup',
  'Cycling',
  'Europa League',
  'Serie A',
  'International Football',
  'League Cup',
  'Championship',
  'League One',
  'League Two',
  'NCAAM',
  'NHL',
  'Boxing',
  'MMA',
  'Memorabilia & Collectibles',
  'NCAAF',
  'College Sports',
  'NASCAR',
  'Olympics',
  'Paralympics',
] as const;

export type SportsGenre = typeof SPORTS_GENRES[number];

const NewsScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const { isAuthenticated } = useAuth();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [papers, setPapers] = useState<AcademicPaper[]>([]);
  const [licenses, setLicenses] = useState<OssLicense[]>([]);
  const [newsletters, setNewsletters] = useState<Newsletter[]>([]);
  const [letterItems, setLetterItems] = useState<LetterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<NewsCategory>('all');
  const [activeContentType, setActiveContentType] = useState<ContentType>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedSportsGenre, setSelectedSportsGenre] = useState<SportsGenre | null>(null);
  const [showSportsGenres, setShowSportsGenres] = useState(false);
  
  const newsService = NewsAggregationService.getInstance();
  const libraryService = LibraryService.getInstance();
  const lettersService = LettersService.getInstance();
  const papersService = PapersService.getInstance();
  const licensesService = LicensesService.getInstance();
  const redirectService = ExternalRedirectService.getInstance();

  useEffect(() => {
    loadContent();
  }, [activeCategory, activeContentType, timeFilter, selectedSources, selectedLocations, selectedSportsGenre]);

  const loadContent = async () => {
    setLoading(true);
    try {
      // Clear previous content
      setArticles([]);
      setBooks([]);
      setPapers([]);
      setNewsletters([]);
      setLetterItems([]);

      // Load content based on active content type
      switch (activeContentType) {
        case 'articles':
          let articlesQuery = searchQuery;
          // If sports category is active, add sports genre to query
          if (activeCategory === 'sports' && selectedSportsGenre) {
            articlesQuery = `${selectedSportsGenre} ${searchQuery || ''}`.trim();
          } else if (activeCategory === 'sports') {
            articlesQuery = `sports ${searchQuery || ''}`.trim();
          }
          
          const articlesResult = await newsService.searchNews(
            articlesQuery || undefined,
            activeCategory,
            20
          );
          setArticles(articlesResult.articles);
          break;

        case 'letters':
          const lettersResult = await lettersService.searchLetters(
            searchQuery || undefined,
            activeCategory === 'crypto' ? 'crypto' : activeCategory === 'traditional' ? 'tech' : undefined,
            20
          );
          setNewsletters(lettersResult.newsletters);
          setLetterItems(lettersResult.items);
          break;

        case 'library':
          const libraryResult = await libraryService.searchLibrary(
            searchQuery || undefined,
            'books',
            undefined,
            undefined,
            20
          );
          setBooks(libraryResult.books);
          break;

        case 'papers':
          const [papersResultOnly, licensesResultOnly] = await Promise.all([
            papersService.searchPapers(
            searchQuery || undefined,
            undefined,
            undefined,
            20
            ),
            licensesService.getLicenses(20)
          ]);
          setPapers(papersResultOnly.papers);
          setLicenses(licensesResultOnly);
          break;

        default:
          // Load all content types
          const [articlesResult, lettersResult, libraryResult, papersResult, licensesResult] = await Promise.all([
            newsService.searchNews(searchQuery || undefined, activeCategory, 10),
            lettersService.searchLetters(searchQuery || undefined, undefined, 10),
            libraryService.searchLibrary(searchQuery || undefined, 'books', undefined, undefined, 10),
            papersService.searchPapers(searchQuery || undefined, undefined, undefined, 10),
            licensesService.getLicenses(10)
          ]);
          
          setArticles(articlesResult.articles);
          setNewsletters(lettersResult.newsletters);
          setLetterItems(lettersResult.items);
          setBooks(libraryResult.books);
          setPapers(papersResult.papers);
          setLicenses(licensesResult);
          break;
      }
    } catch (error) {
      console.error('Error loading content:', error);
      Alert.alert('Error', 'Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadContent();
    setRefreshing(false);
  };

  const handleSearch = () => {
    loadContent();
  };

  /**
   * Get all content based on active content type
   */
  const getAllContent = () => {
    switch (activeContentType) {
      case 'articles':
        return articles;
      case 'letters':
        return [...newsletters, ...letterItems];
      case 'library':
        return books;
      case 'papers':
        return [...papers, ...licenses];
      default:
        return [...articles, ...letterItems, ...books, ...papers, ...licenses];
    }
  };

  /**
   * Render content card based on type
   */
  const renderContentCard = (item: any) => {
    if ('isCrypto' in item) {
      // News article or letter item
      return renderArticleCard(item);
    } else if ('spdx_id' in item && 'key' in item) {
      // OSS License
      return renderLicenseCard(item);
    } else if ('authors' in item && 'source' in item && item.source.includes('arxiv')) {
      // Academic paper
      return renderPaperCard(item);
    } else if ('authors' in item && 'source' in item && !item.source.includes('arxiv')) {
      // Book
      return renderBookCard(item);
    } else if ('category' in item && 'subscribeUrl' in item) {
      // Newsletter
      return renderNewsletterCard(item);
    }
    return null;
  };

  /**
   * Render newsletter card
   */
  const renderNewsletterCard = (newsletter: Newsletter) => (
    <TouchableOpacity
      key={newsletter.id}
      style={[styles.articleCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleNewsletterPress(newsletter)}
      activeOpacity={0.7}
    >
      <View style={styles.articleContent}>
        <View style={styles.articleHeader}>
          <Text style={[styles.articleSource, { color: theme.colors.primary }]}>
            {newsletter.publisher}
          </Text>
          <View style={styles.newsletterBadge}>
            <Ionicons name="mail" size={12} color="#3B82F6" />
            <Text style={styles.newsletterBadgeText}>Newsletter</Text>
          </View>
        </View>

        <Text style={[styles.articleTitle, { color: theme.colors.text }]} numberOfLines={2}>
          {newsletter.name}
        </Text>
        
        <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
          {newsletter.description}
        </Text>
        
        <View style={styles.articleMeta}>
          <Text style={[styles.articleMetaText, { color: theme.colors.textSecondary }]}>
            {newsletter.frequency} • {newsletter.category}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  /**
   * Render book card
   */
  const renderBookCard = (book: BookItem) => (
    <TouchableOpacity
      key={book.id}
      style={[styles.articleCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleBookPress(book)}
      activeOpacity={0.7}
    >
      {book.thumbnailUrl && (
        <Image source={{ uri: book.thumbnailUrl }} style={styles.bookImage} />
      )}
      
      <View style={styles.articleContent}>
        <View style={styles.articleHeader}>
          <Text style={[styles.articleSource, { color: theme.colors.primary }]}>
            {book.source.replace('_', ' ').toUpperCase()}
          </Text>
          {book.isOpenAccess && (
            <View style={styles.openAccessBadge}>
              <Ionicons name="unlock" size={12} color="#10B981" />
              <Text style={styles.openAccessBadgeText}>Free</Text>
            </View>
          )}
        </View>

        <Text style={[styles.articleTitle, { color: theme.colors.text }]} numberOfLines={3}>
          {book.title}
        </Text>
        
        {book.authors && book.authors.length > 0 && (
          <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            by {book.authors.join(', ')}
          </Text>
        )}
        
        <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
          {book.description}
        </Text>
        
        <View style={styles.articleMeta}>
          <Text style={[styles.articleMetaText, { color: theme.colors.textSecondary }]}>
            {book.category} • {book.publishedAt}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  /**
   * Render academic paper card
   */
  const renderPaperCard = (paper: AcademicPaper) => (
    <TouchableOpacity
      key={paper.id}
      style={[styles.articleCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => handlePaperPress(paper)}
      activeOpacity={0.7}
    >
      <View style={styles.articleContent}>
        <View style={styles.articleHeader}>
          <Text style={[styles.articleSource, { color: theme.colors.primary }]}>
            {paper.source.toUpperCase()}
          </Text>
          {paper.isOpenAccess && (
            <View style={styles.openAccessBadge}>
              <Ionicons name="unlock" size={12} color="#10B981" />
              <Text style={styles.openAccessBadgeText}>Open Access</Text>
            </View>
          )}
        </View>

        <Text style={[styles.articleTitle, { color: theme.colors.text }]} numberOfLines={3}>
          {paper.title}
        </Text>
        
        {paper.authors && paper.authors.length > 0 && (
          <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {paper.authors.join(', ')}
          </Text>
        )}
        
        <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
          {paper.abstract}
        </Text>
        
        <View style={styles.articleMeta}>
          <Text style={[styles.articleMetaText, { color: theme.colors.textSecondary }]}>
            {paper.category} • {paper.publishedAt}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  /**
   * Render OSS License card
   */
  const renderLicenseCard = (license: OssLicense) => (
    <TouchableOpacity
      key={license.key}
      style={[styles.articleCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleLicensePress(license)}
      activeOpacity={0.7}
    >
      <View style={styles.articleContent}>
        <View style={styles.articleHeader}>
          <Text style={[styles.articleSource, { color: theme.colors.primary }]}>Open Source License</Text>
          <View style={styles.openAccessBadge}>
            <Ionicons name="code-slash" size={12} color="#3154A5" />
            <Text style={styles.openAccessBadgeText}>{license.spdx_id}</Text>
          </View>
        </View>

        <Text style={[styles.articleTitle, { color: theme.colors.text }]} numberOfLines={2}>
          {license.name}
        </Text>
        
        {license.description && (
          <Text style={[styles.articleDescription, { color: theme.colors.textSecondary }]} numberOfLines={3}>
            {license.description}
          </Text>
        )}

        <View style={styles.articleMeta}>
          <Text style={[styles.articleMetaText, { color: theme.colors.textSecondary }]}>
            Permissions: {(license.permissions || []).slice(0, 3).join(', ') || 'See details'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  /**
   * Handle license press
   */
  const handleLicensePress = async (license: OssLicense) => {
    const url = license.html_url || `https://choosealicense.com/licenses/${license.key}/`;
    try {
      Alert.alert(
        'Open Source License',
        `Open ${license.spdx_id} on its canonical page?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open', 
            onPress: async () => {
              const result = await redirectService.handleProductClick({
                productId: license.key,
                provider: 'GitHub Licenses',
                externalUrl: url,
                productTitle: license.name,
                price: 0,
                currency: 'N/A'
              });
              
              if (!result.success) {
                Alert.alert('Error', result.error || 'Failed to open license');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error handling license press:', error);
      Alert.alert('Error', 'Failed to open license');
    }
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

  /**
   * Handle newsletter press
   */
  const handleNewsletterPress = async (newsletter: Newsletter) => {
    try {
      Alert.alert(
        'Newsletter Subscription',
        `Subscribe to ${newsletter.name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Subscribe', 
            onPress: async () => {
              const result = await redirectService.handleProductClick({
                productId: newsletter.id,
                provider: newsletter.publisher,
                externalUrl: newsletter.subscribeUrl,
                productTitle: newsletter.name,
                price: 0,
                currency: 'N/A'
              });
              
              if (!result.success) {
                Alert.alert('Error', result.error || 'Failed to open subscription page');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error handling newsletter press:', error);
      Alert.alert('Error', 'Failed to open subscription page');
    }
  };

  /**
   * Handle book press
   */
  const handleBookPress = async (book: BookItem) => {
    try {
      Alert.alert(
        'External Book Source',
        `This will open ${book.source} in your browser. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open Book', 
            onPress: async () => {
              const result = await redirectService.handleProductClick({
                productId: book.id,
                provider: book.source,
                externalUrl: book.externalUrl,
                productTitle: book.title,
                price: 0,
                currency: 'N/A'
              });
              
              if (!result.success) {
                Alert.alert('Error', result.error || 'Failed to open book');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error handling book press:', error);
      Alert.alert('Error', 'Failed to open book');
    }
  };

  /**
   * Handle paper press
   */
  const handlePaperPress = async (paper: AcademicPaper) => {
    try {
      Alert.alert(
        'Academic Paper',
        `This will open ${paper.source} in your browser. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Open Paper', 
            onPress: async () => {
              const result = await redirectService.handleProductClick({
                productId: paper.id,
                provider: paper.source,
                externalUrl: paper.externalUrl,
                productTitle: paper.title,
                price: 0,
                currency: 'N/A'
              });
              
              if (!result.success) {
                Alert.alert('Error', result.error || 'Failed to open paper');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error handling paper press:', error);
      Alert.alert('Error', 'Failed to open paper');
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
      
      {/* Content Type Tabs */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={[styles.categoryContainer, { backgroundColor: theme.colors.surface }]}
        contentContainerStyle={styles.categoryContent}
      >
        {[
          { id: 'all' as ContentType, name: 'All', icon: 'grid' },
          { id: 'articles' as ContentType, name: 'Articles', icon: 'newspaper' },
          { id: 'letters' as ContentType, name: 'Letters', icon: 'mail' },
          { id: 'library' as ContentType, name: 'Library', icon: 'library' },
          { id: 'papers' as ContentType, name: 'Papers', icon: 'document-text' },
        ].map((contentType) => (
          <TouchableOpacity
            key={contentType.id}
            style={[
              styles.categoryButton,
              activeContentType === contentType.id && styles.categoryButtonActive
            ]}
            onPress={() => setActiveContentType(contentType.id)}
          >
            <Ionicons 
              name={contentType.icon as any} 
              size={18} 
              color={activeContentType === contentType.id ? '#FFFFFF' : theme.colors.textSecondary} 
            />
            <Text style={[
              styles.categoryButtonText,
              activeContentType === contentType.id && styles.categoryButtonTextActive
            ]}>
              {contentType.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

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
          { id: 'sports' as NewsCategory, name: 'Sports', icon: 'football' },
        ].map((category) => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryButton,
              activeCategory === category.id && styles.categoryButtonActive
            ]}
            onPress={() => {
              setActiveCategory(category.id);
              if (category.id === 'sports') {
                setShowSportsGenres(true);
              } else {
                setShowSportsGenres(false);
                setSelectedSportsGenre(null);
              }
            }}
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

      {/* Sports Genres Filter - Only shown when Sports category is active */}
      {activeCategory === 'sports' && (
        <View style={[styles.sportsGenresContainer, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sportsGenresHeader}>
            <Text style={[styles.sportsGenresTitle, { color: theme.colors.text }]}>
              Sports Genres
            </Text>
            <TouchableOpacity onPress={() => setShowSportsGenres(!showSportsGenres)}>
              <Ionicons 
                name={showSportsGenres ? 'chevron-up' : 'chevron-down'} 
                size={20} 
                color={theme.colors.textSecondary} 
              />
            </TouchableOpacity>
          </View>
          
          {showSportsGenres && (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sportsGenresContent}
            >
              <TouchableOpacity
                style={[
                  styles.sportsGenreButton,
                  !selectedSportsGenre && styles.sportsGenreButtonActive
                ]}
                onPress={() => setSelectedSportsGenre(null)}
              >
                <Text style={[
                  styles.sportsGenreButtonText,
                  !selectedSportsGenre && styles.sportsGenreButtonTextActive
                ]}>
                  All
                </Text>
              </TouchableOpacity>
              
              {SPORTS_GENRES.map((genre) => (
                <TouchableOpacity
                  key={genre}
                  style={[
                    styles.sportsGenreButton,
                    selectedSportsGenre === genre && styles.sportsGenreButtonActive
                  ]}
                  onPress={() => setSelectedSportsGenre(genre)}
                >
                  <Text style={[
                    styles.sportsGenreButtonText,
                    selectedSportsGenre === genre && styles.sportsGenreButtonTextActive
                  ]}>
                    {genre}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {/* Time Filter */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={[styles.categoryContainer, { backgroundColor: theme.colors.surface }]}
        contentContainerStyle={styles.categoryContent}
      >
        {[
          { id: '1h' as TimeFilter, name: '1 Hour', icon: 'time' },
          { id: '12h' as TimeFilter, name: '12 Hours', icon: 'time' },
          { id: '24h' as TimeFilter, name: '24 Hours', icon: 'time' },
          { id: 'all' as TimeFilter, name: 'All Time', icon: 'infinite' },
        ].map((timeFilter) => (
          <TouchableOpacity
            key={timeFilter.id}
            style={[
              styles.categoryButton,
              timeFilter === timeFilter.id && styles.categoryButtonActive
            ]}
            onPress={() => setTimeFilter(timeFilter.id)}
          >
            <Ionicons 
              name={timeFilter.icon as any} 
              size={18} 
              color={timeFilter === timeFilter.id ? '#FFFFFF' : theme.colors.textSecondary} 
            />
            <Text style={[
              styles.categoryButtonText,
              timeFilter === timeFilter.id && styles.categoryButtonTextActive
            ]}>
              {timeFilter.name}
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

      {/* Content List */}
      <FlatList
        data={getAllContent()}
        renderItem={({ item }) => renderContentCard(item)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.articlesList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="newspaper-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyStateText, { color: theme.colors.text }]}>
              No content found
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
  bookImage: {
    width: '100%',
    height: 150,
    resizeMode: 'cover',
  },
  newsletterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F620',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    gap: 4,
  },
  newsletterBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#3B82F6',
  },
  openAccessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B98120',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    gap: 4,
  },
  openAccessBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#10B981',
  },
  sportsGenresContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sportsGenresHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sportsGenresTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  sportsGenresContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sportsGenreButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sportsGenreButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  sportsGenreButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  sportsGenreButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default NewsScreen;

