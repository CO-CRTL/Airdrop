/**
 * Mint/Loadout Page
 * Combined page with two sections:
 * - Mint: All minting options with search, popular feed, and dispenser link
 * - Loadout: Loadout management with on-chain minting
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { useNavigation } from '@react-navigation/native';
import NFTMintPanel from '../dispenser/NFTMintPanel';
import BarcodeMintPanel from '../dispenser/BarcodeMintPanel';
import CredentialMintPanel from '../credential/CredentialMintPanel';
import CreativeLoadoutService, { Loadout } from '../../services/CreativeLoadoutService';
import CustomWidgetBuilder from '../creative/CustomWidgetBuilder';

interface MintLoadoutPageProps {
  walletAddress?: string;
}

type Section = 'mint' | 'loadout';

const MintLoadoutPage: React.FC<MintLoadoutPageProps> = ({ walletAddress }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();
  const [activeSection, setActiveSection] = useState<Section>('mint');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadouts, setLoadouts] = useState<Loadout[]>([]);
  const [showLoadoutCreator, setShowLoadoutCreator] = useState(false);
  const [popularMints, setPopularMints] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadoutService = CreativeLoadoutService;

  useEffect(() => {
    if (user?.userId) {
      loadLoadouts();
      loadPopularMints();
    }
  }, [user?.userId]);

  const loadLoadouts = async () => {
    if (!user?.userId) return;
    try {
      const userLoadouts = await loadoutService.getUserLoadouts(user.userId);
      setLoadouts(userLoadouts);
    } catch (error) {
      console.error('Error loading loadouts:', error);
    }
  };

  const loadPopularMints = async () => {
    // TODO: Load popular minting feed
    setPopularMints([]);
  };

  const handleCreateLoadout = () => {
    // Open fresh Creative page with loadout flow
    setShowLoadoutCreator(true);
  };

  const handleMintButton = () => {
    // Navigate to dispenser page
    navigation.navigate('Wallet' as any, { initialTab: 'dispense' });
  };

  const renderMintSection = () => (
    <ScrollView style={styles.sectionContent}>
      {/* Mint Button at Top */}
      <TouchableOpacity
        style={[styles.mintButton, { backgroundColor: theme.colors.primary }]}
        onPress={handleMintButton}
      >
        <Ionicons name="cube" size={24} color="#FFFFFF" />
        <Text style={styles.mintButtonText}>Mint</Text>
      </TouchableOpacity>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search all components to mint..."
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

      {/* Popular Minting Feed */}
      {popularMints.length > 0 && (
        <View style={styles.popularSection}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Popular Minting Feed
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {popularMints.map((mint, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.popularMintCard, { backgroundColor: theme.colors.surface }]}
              >
                <Text style={[styles.popularMintTitle, { color: theme.colors.text }]}>
                  {mint.name}
                </Text>
                <Text style={[styles.popularMintCount, { color: theme.colors.textSecondary }]}>
                  {mint.count} mints
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Current Mint Panels */}
      {walletAddress && (
        <>
          <CredentialMintPanel walletAddress={walletAddress} />
          <View style={{ height: 16 }} />
          <NFTMintPanel walletAddress={walletAddress} />
          <View style={{ height: 16 }} />
          <BarcodeMintPanel walletAddress={walletAddress} />
        </>
      )}

      {/* Search Results */}
      {searchQuery.length > 0 && (
        <View style={styles.searchResults}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Search Results
          </Text>
          {/* TODO: Implement search results */}
        </View>
      )}
    </ScrollView>
  );

  const renderLoadoutSection = () => (
    <ScrollView style={styles.sectionContent}>
      {/* + Loadout Button at Top */}
      <TouchableOpacity
        style={[styles.loadoutButton, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreateLoadout}
      >
        <Ionicons name="add" size={24} color="#FFFFFF" />
        <Text style={styles.loadoutButtonText}>+ Loadout</Text>
      </TouchableOpacity>

      {/* Loadout List */}
      <View style={styles.loadoutList}>
        {loadouts.map((loadout) => (
          <TouchableOpacity
            key={loadout.id}
            style={[styles.loadoutCard, { backgroundColor: theme.colors.surface }]}
          >
            <View style={styles.loadoutCardHeader}>
              <Text style={[styles.loadoutName, { color: theme.colors.text }]}>
                {loadout.name}
              </Text>
              {loadout.isOnChain ? (
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              ) : (
                <TouchableOpacity
                  style={styles.mintLoadoutButton}
                  onPress={() => {
                    // Open Creative page to mint this loadout
                    setShowLoadoutCreator(true);
                  }}
                >
                  <Text style={styles.mintLoadoutText}>Mint</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={[styles.loadoutDescription, { color: theme.colors.textSecondary }]}>
              {loadout.description || 'No description'}
            </Text>
            <Text style={[styles.loadoutInfo, { color: theme.colors.textSecondary }]}>
              {loadout.tools.length} tools • {loadout.isOnChain ? 'On-chain' : 'Not minted'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* OAuth Tokens Section */}
      <View style={styles.oauthSection}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          OAuth Tokens (Minted Outside Wallet Display)
        </Text>
        {/* TODO: Load and display OAuth tokens minted outside wallet display */}
      </View>
    </ScrollView>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Section Tabs */}
      <View style={[styles.sectionTabs, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[
            styles.sectionTab,
            activeSection === 'mint' && styles.activeSectionTab,
            activeSection === 'mint' && { borderBottomColor: theme.colors.primary },
          ]}
          onPress={() => setActiveSection('mint')}
        >
          <Ionicons
            name="cube-outline"
            size={20}
            color={activeSection === 'mint' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.sectionTabText,
              {
                color: activeSection === 'mint' ? theme.colors.primary : theme.colors.textSecondary,
              },
            ]}
          >
            Mint
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.sectionTab,
            activeSection === 'loadout' && styles.activeSectionTab,
            activeSection === 'loadout' && { borderBottomColor: theme.colors.primary },
          ]}
          onPress={() => setActiveSection('loadout')}
        >
          <Ionicons
            name="grid-outline"
            size={20}
            color={activeSection === 'loadout' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.sectionTabText,
              {
                color:
                  activeSection === 'loadout' ? theme.colors.primary : theme.colors.textSecondary,
              },
            ]}
          >
            Loadout
          </Text>
        </TouchableOpacity>
      </View>

      {/* Section Content */}
      {activeSection === 'mint' ? renderMintSection() : renderLoadoutSection()}

      {/* Loadout Creator Modal */}
      <Modal
        visible={showLoadoutCreator}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowLoadoutCreator(false)}
      >
        <CustomWidgetBuilder onClose={() => setShowLoadoutCreator(false)} />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionTabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    gap: 8,
  },
  activeSectionTab: {
    borderBottomWidth: 2,
  },
  sectionTabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  sectionContent: {
    flex: 1,
    padding: 16,
  },
  mintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  mintButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  popularSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  popularMintCard: {
    padding: 12,
    borderRadius: 8,
    marginRight: 12,
    minWidth: 120,
  },
  popularMintTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  popularMintCount: {
    fontSize: 12,
  },
  searchResults: {
    marginTop: 16,
  },
  loadoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  loadoutButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  loadoutList: {
    gap: 12,
  },
  loadoutCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  loadoutCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  loadoutName: {
    fontSize: 16,
    fontWeight: '600',
  },
  mintLoadoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#3154A5',
    borderRadius: 6,
  },
  mintLoadoutText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  loadoutDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  loadoutInfo: {
    fontSize: 12,
  },
  oauthSection: {
    marginTop: 24,
  },
});

export default MintLoadoutPage;

