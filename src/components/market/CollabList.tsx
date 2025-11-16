/**
 * Collab List Component
 * Shows wallet layer (operators/nodes and wallets)
 * Ordered by power from compute on OAuth and Chains with qp generated
 * Shows: EDI scores, Unique wallets, Coins they support, overview of public kingdom and contributions
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CollabNetworkService, { CollabSite } from '../../services/CollabNetworkService';
import DataScalingService from '../../services/DataScalingService';

interface CollabListProps {
  currentSiteId?: string;
}

const CollabList: React.FC<CollabListProps> = ({ currentSiteId }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [sites, setSites] = useState<CollabSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'power' | 'ticker' | 'kotl' | 'popularity'>('power');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const scalingService = DataScalingService.getInstance();

  useEffect(() => {
    loadCollabSites();
  }, [sortBy]);

  const loadCollabSites = async () => {
    try {
      setLoading(true);
      const service = CollabNetworkService.getInstance();
      const allSites = await service.getAllSites(sortBy);
      setSites(allSites);
    } catch (error) {
      console.error('Error loading collab sites:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = (siteId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(siteId)) {
        newFavorites.delete(siteId);
      } else {
        newFavorites.add(siteId);
      }
      return newFavorites;
    });
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Sort Toggles */}
      <View style={[styles.sortContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'power' && styles.sortButtonActive]}
          onPress={() => setSortBy('power')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'power' && styles.sortButtonTextActive]}>
            Power
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'ticker' && styles.sortButtonActive]}
          onPress={() => setSortBy('ticker')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'ticker' && styles.sortButtonTextActive]}>
            Ticker
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'kotl' && styles.sortButtonActive]}
          onPress={() => setSortBy('kotl')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'kotl' && styles.sortButtonTextActive]}>
            KOTL
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sortButton, sortBy === 'popularity' && styles.sortButtonActive]}
          onPress={() => setSortBy('popularity')}
        >
          <Text style={[styles.sortButtonText, sortBy === 'popularity' && styles.sortButtonTextActive]}>
            Popularity
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sites List */}
      <ScrollView style={styles.scrollView}>
        {sites.map(site => (
          <CollabSiteCard
            key={site.id}
            site={site}
            isCurrentSite={site.id === currentSiteId}
            isFavorite={favorites.has(site.id)}
            onToggleFavorite={handleToggleFavorite}
            scalingService={scalingService}
          />
        ))}

        {/* Add Your Site Button */}
        <TouchableOpacity
          style={[styles.addSiteButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => {
            // Navigate to add site screen
          }}
        >
          <Ionicons name="add-circle" size={24} color="#FFFFFF" />
          <Text style={styles.addSiteText}>Create Your Own Site</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

interface CollabSiteCardProps {
  site: CollabSite;
  isCurrentSite: boolean;
  isFavorite: boolean;
  onToggleFavorite: (siteId: string) => void;
  scalingService: DataScalingService;
}

const CollabSiteCard: React.FC<CollabSiteCardProps> = ({
  site,
  isCurrentSite,
  isFavorite,
  onToggleFavorite,
  scalingService,
}) => {
  const { theme } = useTheme();
  const scaledNetwork = scalingService.formatData(site.networkSize);

  return (
    <View
      style={[
        styles.siteCard,
        { backgroundColor: theme.colors.surface },
        isCurrentSite && { borderColor: theme.colors.primary, borderWidth: 2 },
      ]}
    >
      {/* Header */}
      <View style={styles.siteHeader}>
        <View style={styles.siteInfo}>
          <Text style={[styles.siteName, { color: theme.colors.text }]}>{site.name}</Text>
          {isCurrentSite && (
            <View style={[styles.currentBadge, { backgroundColor: theme.colors.primary }]}>
              <Text style={styles.currentBadgeText}>Current Site</Text>
            </View>
          )}
        </View>
        <TouchableOpacity onPress={() => onToggleFavorite(site.id)}>
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={24}
            color={isFavorite ? '#EF4444' : theme.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Downtime</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {site.downtime.toFixed(2)}%
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Unique Wallets</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {site.uniqueWalletLogins.toLocaleString()}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>qp Generated</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {site.qpGenerated.toLocaleString()}
          </Text>
        </View>
      </View>

      {/* OAuth Connected */}
      <View style={styles.oauthSection}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>OAuth:</Text>
        {site.oauthConnected.parent && (
          <View style={styles.oauthBadge}>
            <Text style={styles.oauthText}>Parent: {site.oauthConnected.parent}</Text>
          </View>
        )}
        {site.oauthConnected.partner && site.oauthConnected.partner.length > 0 && (
          <View style={styles.oauthBadge}>
            <Text style={styles.oauthText}>
              Partners: {site.oauthConnected.partner.join(', ')}
            </Text>
          </View>
        )}
      </View>

      {/* Chains & Coins */}
      <View style={styles.chainsSection}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Chains:</Text>
        <Text style={[styles.chainsText, { color: theme.colors.text }]}>
          {site.chainsHosting.join(', ')}
        </Text>
      </View>

      <View style={styles.coinsSection}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Coins Supported:</Text>
        <Text style={[styles.coinsText, { color: theme.colors.text }]}>
          {site.coinsSupported.length} coins
        </Text>
      </View>

      {/* EDI Score */}
      {site.ediScore && (
        <View style={styles.ediSection}>
          <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>EDI Score:</Text>
          <Text style={[styles.ediScore, { color: theme.colors.primary }]}>
            {site.ediScore.toFixed(1)}
          </Text>
        </View>
      )}

      {/* Public Kingdom Overview */}
      <View style={styles.kingdomSection}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Public Kingdom:</Text>
        <Text style={[styles.kingdomText, { color: theme.colors.text }]}>
          {site.publicKingdomOverview}
        </Text>
      </View>

      {/* Ticker & KOTL */}
      <View style={styles.votingSection}>
        <View style={styles.votingStat}>
          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Ticker Votes</Text>
          <Text style={[styles.statValue, { color: theme.colors.text }]}>
            {site.tickerVotes.toLocaleString()}
          </Text>
        </View>
        {site.kotlRank && (
          <View style={styles.votingStat}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>KOTL Rank</Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>#{site.kotlRank}</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sortContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sortButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  sortButtonActive: {
    backgroundColor: '#3154A5',
  },
  sortButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  sortButtonTextActive: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  siteCard: {
    padding: 16,
    margin: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  siteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  siteInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  siteName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  currentBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  oauthSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
  },
  oauthBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
  oauthText: {
    fontSize: 12,
    color: '#6B7280',
  },
  chainsSection: {
    marginBottom: 8,
  },
  chainsText: {
    fontSize: 14,
  },
  coinsSection: {
    marginBottom: 8,
  },
  coinsText: {
    fontSize: 14,
  },
  ediSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  ediScore: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  kingdomSection: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  kingdomText: {
    fontSize: 14,
    lineHeight: 20,
  },
  votingSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
  },
  votingStat: {
    alignItems: 'center',
  },
  addSiteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    margin: 12,
    borderRadius: 12,
    gap: 8,
  },
  addSiteText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CollabList;

