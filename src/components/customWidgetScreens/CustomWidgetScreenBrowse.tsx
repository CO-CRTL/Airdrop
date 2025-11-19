import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CustomWidgetScreenService from '../../services/CustomWidgetScreenService';
import { CustomWidgetScreen } from '../../types/customWidgetScreens';
import ContextAwareClaudeService from '../../services/ContextAwareClaudeService';

interface CustomWidgetScreenBrowseProps {
  onSelectScreen?: (screen: CustomWidgetScreen) => void;
  onCopyScreen?: (screen: CustomWidgetScreen) => void;
  showCreateButton?: boolean;
  onCreateNew?: () => void;
}

const CustomWidgetScreenBrowse: React.FC<CustomWidgetScreenBrowseProps> = ({
  onSelectScreen,
  onCopyScreen,
  showCreateButton = true,
  onCreateNew,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [screens, setScreens] = useState<CustomWidgetScreen[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'votes' | 'views' | 'recent' | 'copies'>('votes');
  const [loading, setLoading] = useState(true);
  const [aiSearching, setAiSearching] = useState(false);

  useEffect(() => {
    loadData();
  }, [selectedCategory, sortBy, searchQuery]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [screensData, categoriesData] = await Promise.all([
        CustomWidgetScreenService.getPublicScreens({
          category: selectedCategory || undefined,
          searchQuery: searchQuery || undefined,
          sortBy,
        }),
        CustomWidgetScreenService.getCategories(),
      ]);
      setScreens(screensData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error loading screens:', error);
      Alert.alert('Error', 'Failed to load custom widget screens');
    } finally {
      setLoading(false);
    }
  };

  const handleAISearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      setAiSearching(true);
      const claudeService = ContextAwareClaudeService.getInstance();
      
      // Use AI to help find relevant screens
      const prompt = `Help me find custom widget screens related to: ${searchQuery}. 
      Consider categories like: ${categories.join(', ')}.
      What keywords or categories should I search for?`;
      
      const response = await claudeService.generateResponse(prompt, {
        context: 'custom_widget_screen_search',
      });

      // Extract suggested search terms from AI response
      // For now, just show the response
      Alert.alert('AI Search Suggestion', response);
    } catch (error) {
      console.error('AI search error:', error);
      Alert.alert('Error', 'AI search failed. Please try a regular search.');
    } finally {
      setAiSearching(false);
    }
  };

  const handleCopyScreen = async (screen: CustomWidgetScreen) => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to copy screens');
      return;
    }

    try {
      const copied = await CustomWidgetScreenService.copyScreen(
        screen.id,
        user.userId,
        user.username || 'User'
      );
      
      if (copied) {
        Alert.alert('Success', 'Screen copied to your collection!');
        if (onCopyScreen) {
          onCopyScreen(copied);
        }
      }
    } catch (error) {
      console.error('Error copying screen:', error);
      Alert.alert('Error', 'Failed to copy screen');
    }
  };

  const handleVote = async (screen: CustomWidgetScreen) => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to vote');
      return;
    }

    try {
      const result = await CustomWidgetScreenService.voteForScreen(screen.id, user.userId);
      if (result.success) {
        // Reload screens to update vote count
        await loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to vote');
      }
    } catch (error) {
      console.error('Error voting:', error);
      Alert.alert('Error', 'Failed to vote');
    }
  };

  const renderScreenCard = (screen: CustomWidgetScreen) => (
    <View
      key={screen.id}
      style={[styles.screenCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <View style={styles.screenHeader}>
        <View style={styles.screenInfo}>
          <Text style={[styles.screenName, { color: theme.colors.text }]}>{screen.name}</Text>
          {screen.description && (
            <Text style={[styles.screenDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
              {screen.description}
            </Text>
          )}
          <View style={styles.screenMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="pricetag" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {screen.category}
              </Text>
            </View>
            {screen.isMuseumWallet && (
              <View style={styles.metaItem}>
                <Ionicons name="library" size={14} color={theme.colors.primary} />
                <Text style={[styles.metaText, { color: theme.colors.primary }]}>Museum</Text>
              </View>
            )}
            {screen.accessType !== 'free' && (
              <View style={styles.metaItem}>
                <Ionicons name="lock-closed" size={14} color={theme.colors.textSecondary} />
                <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                  {screen.accessType}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <View style={styles.screenStats}>
        <TouchableOpacity
          style={styles.statButton}
          onPress={() => handleVote(screen)}
        >
          <Ionicons name="thumbs-up" size={16} color={theme.colors.primary} />
          <Text style={[styles.statText, { color: theme.colors.primary }]}>
            {screen.tickerVotes}
          </Text>
        </TouchableOpacity>
        <View style={styles.statItem}>
          <Ionicons name="eye" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.statText, { color: theme.colors.textSecondary }]}>
            {screen.viewCount || 0}
          </Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="copy" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.statText, { color: theme.colors.textSecondary }]}>
            {screen.copyCount || 0}
          </Text>
        </View>
        {screen.trophies.length > 0 && (
          <View style={styles.statItem}>
            <Ionicons name="trophy" size={16} color="#F59E0B" />
            <Text style={[styles.statText, { color: '#F59E0B' }]}>
              {screen.trophies.length}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.screenActions}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => {
            if (onSelectScreen) {
              onSelectScreen(screen);
            }
          }}
        >
          <Ionicons name="eye" size={16} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>View</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }]}
          onPress={() => handleCopyScreen(screen)}
        >
          <Ionicons name="copy" size={16} color={theme.colors.text} />
          <Text style={[styles.actionButtonText, { color: theme.colors.text }]}>Copy</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Browse Custom Widget Screens</Text>
        {showCreateButton && onCreateNew && (
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
            onPress={onCreateNew}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.createButtonText}>Create</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search screens..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={handleAISearch}
            disabled={aiSearching}
            style={styles.aiButton}
          >
            {aiSearching ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Ionicons name="sparkles" size={20} color={theme.colors.primary} />
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesContainer}
        contentContainerStyle={styles.categoriesContent}
      >
        <TouchableOpacity
          style={[
            styles.categoryChip,
            selectedCategory === null && { backgroundColor: theme.colors.primary },
            { borderColor: theme.colors.border },
          ]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text
            style={[
              styles.categoryChipText,
              selectedCategory === null && { color: '#FFFFFF' },
              { color: theme.colors.text },
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              selectedCategory === category && { backgroundColor: theme.colors.primary },
              { borderColor: theme.colors.border },
            ]}
            onPress={() => setSelectedCategory(category)}
          >
            <Text
              style={[
                styles.categoryChipText,
                selectedCategory === category && { color: '#FFFFFF' },
                { color: theme.colors.text },
              ]}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Sort Options */}
      <View style={styles.sortContainer}>
        <Text style={[styles.sortLabel, { color: theme.colors.textSecondary }]}>Sort by:</Text>
        {(['votes', 'views', 'recent', 'copies'] as const).map((sort) => (
          <TouchableOpacity
            key={sort}
            style={[
              styles.sortChip,
              sortBy === sort && { backgroundColor: theme.colors.primary },
              { borderColor: theme.colors.border },
            ]}
            onPress={() => setSortBy(sort)}
          >
            <Text
              style={[
                styles.sortChipText,
                sortBy === sort && { color: '#FFFFFF' },
                { color: theme.colors.text },
              ]}
            >
              {sort.charAt(0).toUpperCase() + sort.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Screens List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : screens.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="grid-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No screens found
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Try adjusting your search or create a new screen
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.screensList} showsVerticalScrollIndicator={false}>
          {screens.map(renderScreenCard)}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  aiButton: {
    padding: 4,
  },
  categoriesContainer: {
    marginBottom: 16,
  },
  categoriesContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  sortLabel: {
    fontSize: 14,
    marginRight: 8,
  },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  sortChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  screensList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  screenCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  screenHeader: {
    marginBottom: 12,
  },
  screenInfo: {
    flex: 1,
  },
  screenName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  screenDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  screenMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  screenStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  statButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 14,
    fontWeight: '500',
  },
  screenActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
});

export default CustomWidgetScreenBrowse;

