import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CustomWidgetScreenService from '../../services/CustomWidgetScreenService';
import { CustomWidgetScreen } from '../../types/customWidgetScreens';
import Card from '../Card';
import DemoModeService from '../../services/DemoModeService';

/**
 * TempTab - Refine custom widget screens to viewer's boundaries
 * Allows users to customize which screens they see and how they're displayed
 * Shows DEMO button for non-logged in users or when viewing other wallets
 */
interface TempTabProps {
  targetWalletId?: string;
  isViewingOtherWallet?: boolean;
}

const TempTab: React.FC<TempTabProps> = ({ targetWalletId, isViewingOtherWallet = false }) => {
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const demoModeService = DemoModeService.getInstance();
  const [isDemoModeActive, setIsDemoModeActive] = useState(false);
  const [screens, setScreens] = useState<CustomWidgetScreen[]>([]);
  const [filteredScreens, setFilteredScreens] = useState<CustomWidgetScreen[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [minVotes, setMinVotes] = useState<string>('0');
  const [showTrophiesOnly, setShowTrophiesOnly] = useState(false);

  useEffect(() => {
    loadData();
    checkDemoMode();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [screens, searchQuery, selectedCategory, minVotes, showTrophiesOnly]);

  const checkDemoMode = async () => {
    const active = await demoModeService.isDemoModeActive();
    setIsDemoModeActive(active);
  };

  const handleDemoMode = async () => {
    if (!targetWalletId) {
      Alert.alert('Demo Mode', 'Please select a wallet to demo');
      return;
    }

    try {
      const result = await demoModeService.startDemoMode(targetWalletId, user?.userId);
      if (result.success) {
        setIsDemoModeActive(true);
        Alert.alert('Demo Mode Started', 'You can now browse this wallet in read-only mode');
      } else {
        Alert.alert('Error', result.error || 'Failed to start demo mode');
      }
    } catch (error) {
      console.error('Error starting demo mode:', error);
      Alert.alert('Error', 'Failed to start demo mode');
    }
  };

  const handleStopDemoMode = async () => {
    try {
      await demoModeService.stopDemoMode();
      setIsDemoModeActive(false);
      Alert.alert('Demo Mode Stopped', 'Demo mode has been disabled');
    } catch (error) {
      console.error('Error stopping demo mode:', error);
    }
  };

  const loadData = async () => {
    try {
      const [publicScreens, allCategories] = await Promise.all([
        CustomWidgetScreenService.getPublicScreens({ limit: 100 }),
        CustomWidgetScreenService.getCategories(),
      ]);
      setScreens(publicScreens);
      setCategories(allCategories);
    } catch (error) {
      console.error('Error loading temp data:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...screens];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        s =>
          s.name.toLowerCase().includes(query) ||
          s.description?.toLowerCase().includes(query) ||
          s.ownerName?.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (selectedCategory) {
      filtered = filtered.filter(s => s.category === selectedCategory);
    }

    // Min votes filter
    const minVotesNum = parseInt(minVotes) || 0;
    if (minVotesNum > 0) {
      filtered = filtered.filter(s => s.tickerVotes >= minVotesNum);
    }

    // Trophies only filter
    if (showTrophiesOnly) {
      filtered = filtered.filter(s => s.trophies.length > 0);
    }

    setFilteredScreens(filtered);
  };

  const renderScreenCard = (screen: CustomWidgetScreen) => (
    <TouchableOpacity
      key={screen.id}
      style={[styles.screenCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      onPress={() => {
        // Navigate to screen view
        console.log('View screen:', screen.id);
      }}
    >
      <View style={styles.screenCardHeader}>
        <Text style={[styles.screenCardName, { color: theme.colors.text }]}>{screen.name}</Text>
        {screen.description && (
          <Text style={[styles.screenCardDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
            {screen.description}
          </Text>
        )}
      </View>
      <View style={styles.screenCardFooter}>
        <View style={styles.footerStats}>
          <View style={styles.footerStat}>
            <Ionicons name="thumbs-up" size={14} color={theme.colors.primary} />
            <Text style={[styles.footerStatText, { color: theme.colors.textSecondary }]}>
              {screen.tickerVotes}
            </Text>
          </View>
          {screen.trophies.length > 0 && (
            <View style={styles.footerStat}>
              <Ionicons name="trophy" size={14} color="#F59E0B" />
              <Text style={[styles.footerStatText, { color: '#F59E0B' }]}>
                {screen.trophies.length}
              </Text>
            </View>
          )}
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
      </View>
    </TouchableOpacity>
  );

  const showDemoButton = (!isAuthenticated || isViewingOtherWallet) && targetWalletId;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Refine Your View</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Customize which screens you see based on your preferences
        </Text>
        {showDemoButton && (
          <TouchableOpacity
            style={[styles.demoButton, { backgroundColor: theme.colors.primary }]}
            onPress={isDemoModeActive ? handleStopDemoMode : handleDemoMode}
          >
            <Ionicons name={isDemoModeActive ? 'eye-off' : 'eye'} size={16} color="#FFFFFF" />
            <Text style={styles.demoButtonText}>
              {isDemoModeActive ? 'Stop Demo' : 'DEMO Wallet'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filters */}
      <Card title="Filters">
        <View style={styles.filtersContainer}>
          {/* Search */}
          <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.colors.text }]}
              placeholder="Search screens..."
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Category Filter */}
          <View style={styles.filterRow}>
            <Text style={[styles.filterLabel, { color: theme.colors.text }]}>Category:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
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
              {categories.map(category => (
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
          </View>

          {/* Min Votes Filter */}
          <View style={styles.filterRow}>
            <Text style={[styles.filterLabel, { color: theme.colors.text }]}>Min Votes:</Text>
            <TextInput
              style={[styles.numberInput, { backgroundColor: theme.colors.surface, color: theme.colors.text, borderColor: theme.colors.border }]}
              placeholder="0"
              placeholderTextColor={theme.colors.textSecondary}
              value={minVotes}
              onChangeText={setMinVotes}
              keyboardType="number-pad"
            />
          </View>

          {/* Trophies Only Toggle */}
          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setShowTrophiesOnly(!showTrophiesOnly)}
          >
            <Text style={[styles.filterLabel, { color: theme.colors.text }]}>Show Trophies Only</Text>
            <View
              style={[
                styles.toggle,
                showTrophiesOnly && { backgroundColor: theme.colors.primary },
                { borderColor: theme.colors.border },
              ]}
            >
              {showTrophiesOnly && <View style={styles.toggleThumb} />}
            </View>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Results */}
      <View style={styles.resultsHeader}>
        <Text style={[styles.resultsCount, { color: theme.colors.text }]}>
          {filteredScreens.length} screen{filteredScreens.length !== 1 ? 's' : ''} found
        </Text>
        <View style={styles.viewModeToggle}>
          <TouchableOpacity
            style={[styles.viewModeButton, viewMode === 'list' && { backgroundColor: theme.colors.primary }]}
            onPress={() => setViewMode('list')}
          >
            <Ionicons
              name="list"
              size={18}
              color={viewMode === 'list' ? '#FFFFFF' : theme.colors.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewModeButton, viewMode === 'grid' && { backgroundColor: theme.colors.primary }]}
            onPress={() => setViewMode('grid')}
          >
            <Ionicons
              name="grid"
              size={18}
              color={viewMode === 'grid' ? '#FFFFFF' : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Screens List */}
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {filteredScreens.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="filter-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No screens match your filters
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Try adjusting your search or filter criteria
            </Text>
          </View>
        ) : (
          <View style={styles.screensList}>
            {filteredScreens.map(renderScreenCard)}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  filtersContainer: {
    padding: 16,
    gap: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '500',
    minWidth: 100,
  },
  categoryScroll: {
    flex: 1,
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
  numberInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    padding: 2,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-end',
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 8,
  },
  resultsCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  viewModeToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  viewModeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  scrollView: {
    flex: 1,
  },
  screensList: {
    padding: 16,
    paddingTop: 8,
  },
  screenCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  screenCardHeader: {
    marginBottom: 12,
  },
  screenCardName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  screenCardDescription: {
    fontSize: 14,
  },
  screenCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  footerStats: {
    flexDirection: 'row',
    gap: 16,
  },
  footerStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerStatText: {
    fontSize: 14,
    fontWeight: '500',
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
  demoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 12,
    gap: 8,
  },
  demoButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default TempTab;

