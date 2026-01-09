import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

type MatchTab = 'friends' | 'dating';
type MatchFilter = 'fof' | 'anyone' | 'choices';

interface MatchProfile {
  id: string;
  walletAddress: string;
  displayName: string;
  profilePicture?: string;
  bio?: string;
  distance?: number; // miles
  sharedOAuth?: string[];
  isFriend?: boolean;
  matchScore?: number;
  lastActive?: string;
}

interface MatchSettings {
  coinFilter?: string[];
  areaRadius: number; // 2 mile minimum
  ageRange?: { min: number; max: number };
  languages?: string[];
  oauthFilters?: string[];
}

const MatchScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<MatchTab>('friends');
  const [activeFilter, setActiveFilter] = useState<MatchFilter>('fof');
  const [profiles, setProfiles] = useState<MatchProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<MatchSettings>({
    areaRadius: 2, // 2 mile minimum
  });

  useEffect(() => {
    loadProfiles();
  }, [activeTab, activeFilter]);

  const loadProfiles = async () => {
    setLoading(true);
    try {
      // Load profiles based on filter
      // FOF = Friend of Friend recommendations only
      // Anyone = Unconfirmed matches from other wallets
      // Choices = Any wallet on the stack
      const mockProfiles: MatchProfile[] = [
        {
          id: '1',
          walletAddress: 'addr1...',
          displayName: 'CryptoExplorer',
          bio: 'Love exploring new realms and collecting coins!',
          distance: 1.5,
          sharedOAuth: ['discord', 'twitter'],
          matchScore: 85,
        },
        {
          id: '2',
          walletAddress: 'addr2...',
          displayName: 'RealmBuilder',
          bio: 'Building amazing experiences in the metaverse',
          distance: 3.2,
          sharedOAuth: ['github', 'discord'],
          matchScore: 72,
        },
      ];
      setProfiles(mockProfiles);
    } catch (error) {
      console.error('Error loading profiles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMatch = async (profile: MatchProfile, stars: number) => {
    try {
      // Match with the profile
      // Stars (1-5) determine ranking in FOF stack
      Alert.alert(
        'Match Sent!',
        `You matched with ${profile.displayName} with ${stars} star${stars > 1 ? 's' : ''}!`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error matching:', error);
    }
  };

  const handleDeny = async (profileId: string) => {
    // Remove from current view
    setProfiles(profiles.filter(p => p.id !== profileId));
  };

  const renderFilterButtons = () => (
    <View style={styles.filterContainer}>
      {[
        { key: 'fof', label: 'Friend of Friend', icon: 'people' },
        { key: 'anyone', label: 'Anyone', icon: 'globe' },
        { key: 'choices', label: 'Choices', icon: 'star' },
      ].map(filter => (
        <TouchableOpacity
          key={filter.key}
          style={[
            styles.filterButton,
            { backgroundColor: activeFilter === filter.key ? theme.colors.primary : theme.colors.surface },
          ]}
          onPress={() => setActiveFilter(filter.key as MatchFilter)}
        >
          <Ionicons
            name={filter.icon as any}
            size={16}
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

  const renderProfileCard = (profile: MatchProfile) => (
    <View
      key={profile.id}
      style={[styles.profileCard, { backgroundColor: theme.colors.surface }]}
    >
      <View style={styles.profileHeader}>
        {profile.profilePicture ? (
          <Image source={{ uri: profile.profilePicture }} style={styles.profileImage} />
        ) : (
          <View style={[styles.profileImagePlaceholder, { backgroundColor: theme.colors.primary }]}>
            <Ionicons name="person" size={40} color="#fff" />
          </View>
        )}
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: theme.colors.text }]}>
            {profile.displayName}
          </Text>
          {profile.distance && (
            <View style={styles.distanceContainer}>
              <Ionicons name="location" size={14} color={theme.colors.textSecondary} />
              <Text style={[styles.distanceText, { color: theme.colors.textSecondary }]}>
                {profile.distance} miles away
              </Text>
            </View>
          )}
          {profile.matchScore && (
            <View style={styles.matchScoreContainer}>
              <Ionicons name="heart" size={14} color="#EF4444" />
              <Text style={[styles.matchScoreText, { color: theme.colors.textSecondary }]}>
                {profile.matchScore}% match
              </Text>
            </View>
          )}
        </View>
      </View>

      {profile.bio && (
        <Text style={[styles.profileBio, { color: theme.colors.text }]}>
          {profile.bio}
        </Text>
      )}

      {/* Shared OAuth */}
      {profile.sharedOAuth && profile.sharedOAuth.length > 0 && (
        <View style={styles.oauthContainer}>
          <Text style={[styles.oauthLabel, { color: theme.colors.textSecondary }]}>
            Shared platforms:
          </Text>
          <View style={styles.oauthList}>
            {profile.sharedOAuth.map(oauth => (
              <View
                key={oauth}
                style={[styles.oauthBadge, { backgroundColor: theme.colors.background }]}
              >
                <Ionicons name={`logo-${oauth}` as any} size={14} color={theme.colors.primary} />
                <Text style={[styles.oauthText, { color: theme.colors.text }]}>{oauth}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.actionButton, styles.denyButton]}
          onPress={() => handleDeny(profile.id)}
        >
          <Ionicons name="close" size={24} color="#EF4444" />
        </TouchableOpacity>

        {/* Star Rating */}
        <View style={styles.starContainer}>
          {[1, 2, 3, 4, 5].map(star => (
            <TouchableOpacity
              key={star}
              onPress={() => handleMatch(profile, star)}
              style={styles.starButton}
            >
              <Ionicons name="star" size={24} color="#FBBF24" />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.actionButton, styles.matchButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => handleMatch(profile, 5)}
        >
          <Ionicons name="heart" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Match" userPYBalance={0} />

      {/* Tab Selector */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'friends' && { borderBottomColor: theme.colors.primary, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab('friends')}
        >
          <Ionicons
            name="people"
            size={20}
            color={activeTab === 'friends' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'friends' ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            Friends
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'dating' && { borderBottomColor: theme.colors.primary, borderBottomWidth: 2 },
          ]}
          onPress={() => setActiveTab('dating')}
        >
          <Ionicons
            name="heart"
            size={20}
            color={activeTab === 'dating' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'dating' ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            Dating
          </Text>
        </TouchableOpacity>
      </View>

      {/* Filters */}
      {renderFilterButtons()}

      {/* Settings Bar */}
      <View style={[styles.settingsBar, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity style={styles.settingItem}>
          <Ionicons name="location" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.settingText, { color: theme.colors.text }]}>
            {settings.areaRadius} miles
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.settingItem}>
          <Ionicons name="options" size={16} color={theme.colors.textSecondary} />
          <Text style={[styles.settingText, { color: theme.colors.text }]}>Filters</Text>
        </TouchableOpacity>
      </View>

      {/* Profiles */}
      <ScrollView style={styles.profilesContainer} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
              Finding matches...
            </Text>
          </View>
        ) : profiles.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.text }]}>
              No matches found
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Try adjusting your filters or check back later
            </Text>
          </View>
        ) : (
          profiles.map(renderProfileCard)
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 4,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '500',
  },
  settingsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  settingText: {
    fontSize: 14,
  },
  profilesContainer: {
    flex: 1,
    padding: 16,
  },
  profileCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  profileImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  distanceText: {
    fontSize: 14,
  },
  matchScoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  matchScoreText: {
    fontSize: 14,
  },
  profileBio: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  oauthContainer: {
    marginBottom: 12,
  },
  oauthLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  oauthList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  oauthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  oauthText: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  actionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  actionButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  denyButton: {
    backgroundColor: '#FEE2E2',
  },
  matchButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  starContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  starButton: {
    padding: 4,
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

export default MatchScreen;

