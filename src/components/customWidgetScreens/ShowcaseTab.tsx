import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CustomWidgetScreenService from '../../services/CustomWidgetScreenService';
import { CustomWidgetScreen } from '../../types/customWidgetScreens';
import Card from '../Card';

interface ShowcaseTabProps {
  userId?: string; // If provided, show this user's public screens. Otherwise, show all public screens
}

const ShowcaseTab: React.FC<ShowcaseTabProps> = ({ userId }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [screens, setScreens] = useState<CustomWidgetScreen[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadScreens();
  }, [userId]);

  const loadScreens = async () => {
    try {
      setLoading(true);
      if (userId) {
        // Load specific user's public screens OR screens privately shared with current user
        const userScreens = await CustomWidgetScreenService.getUserScreens(userId);
        const currentUserId = user?.userId;
        
        // Filter: public screens OR screens shared with current user
        const visibleScreens = userScreens.filter(s => 
          s.visibility === 'public' || 
          (currentUserId && s.coSigners.some(cs => cs.userId === currentUserId))
        );
        setScreens(visibleScreens);
      } else {
        // Load all public screens (Showcase only shows public or privately shared)
        const publicScreens = await CustomWidgetScreenService.getPublicScreens({
          sortBy: 'votes',
          limit: 50,
        });
        setScreens(publicScreens);
      }
    } catch (error) {
      console.error('Error loading showcase screens:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadScreens();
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
        <View style={styles.screenCardInfo}>
          <View style={styles.screenCardTitleRow}>
            <Text style={[styles.screenCardName, { color: theme.colors.text }]}>{screen.name}</Text>
            {screen.isMuseumWallet && (
              <View style={[styles.museumBadge, { backgroundColor: theme.colors.primary + '20' }]}>
                <Ionicons name="library" size={12} color={theme.colors.primary} />
                <Text style={[styles.museumBadgeText, { color: theme.colors.primary }]}>Museum</Text>
              </View>
            )}
          </View>
          {screen.description && (
            <Text style={[styles.screenCardDescription, { color: theme.colors.textSecondary }]} numberOfLines={2}>
              {screen.description}
            </Text>
          )}
          <View style={styles.screenCardMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="person" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {screen.ownerName || 'Unknown'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="pricetag" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                {screen.category}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.screenCardStats}>
        <View style={styles.statItem}>
          <Ionicons name="thumbs-up" size={16} color={theme.colors.primary} />
          <Text style={[styles.statText, { color: theme.colors.primary }]}>
            {screen.tickerVotes}
          </Text>
        </View>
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
        {screen.coSigners.length > 0 && (
          <View style={styles.statItem}>
            <Ionicons name="people" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.statText, { color: theme.colors.textSecondary }]}>
              {screen.coSigners.length}
            </Text>
          </View>
        )}
      </View>

      {screen.widgets.length > 0 && (
        <View style={styles.widgetsPreview}>
          <Text style={[styles.widgetsPreviewText, { color: theme.colors.textSecondary }]}>
            {screen.widgets.length} widget{screen.widgets.length !== 1 ? 's' : ''}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.colors.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {userId ? 'Public Showcase' : 'Public Custom Widget Screens'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {userId
              ? 'Public screens created by this user'
              : 'Discover and explore custom widget screens created by the community'}
          </Text>
        </View>

        {screens.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="grid-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No screens available
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              {userId
                ? 'This user has no public screens or screens shared with you'
                : 'Showcase only appears when custom widget screens are public or privately shared with you'}
            </Text>
          </View>
        ) : (
          <View style={styles.screensList}>
            {screens.map(renderScreenCard)}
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
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  scrollView: {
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
  screenCardInfo: {
    flex: 1,
  },
  screenCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  screenCardName: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  museumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  museumBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  screenCardDescription: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
  screenCardMeta: {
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
  screenCardStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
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
  widgetsPreview: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  widgetsPreviewText: {
    fontSize: 12,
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

export default ShowcaseTab;

