/**
 * OnChainNFTShop - In-house CNFT and ENFT shop component
 * 
 * Features:
 * - 0 fees (only on-chain transaction costs)
 * - Direct peer-to-peer trading
 * - Star/Favorite with most recent starred first
 * - Support for other stores (still advertised)
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnChainNFTShopService, { OnChainNFTListing, ListingSearchFilters } from '../../services/OnChainNFTShopService';
import { useAuth } from '../../context/UnifiedAuthContext';

const OnChainNFTShop: React.FC = () => {
  const { user } = useAuth();
  const [listings, setListings] = useState<OnChainNFTListing[]>([]);
  const [starredListings, setStarredListings] = useState<OnChainNFTListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'starred' | 'cardano' | 'ergo'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'price' | 'date' | 'favorites' | 'recent_starred'>('recent_starred');
  const [showOtherStores, setShowOtherStores] = useState(true);

  useEffect(() => {
    loadListings();
    if (user?.userId) {
      loadStarredListings();
    }
  }, [activeTab, sortBy, user?.userId]);

  const loadListings = async () => {
    setLoading(true);
    try {
      const filters: ListingSearchFilters = {
        chain: activeTab === 'cardano' ? 'cardano' : activeTab === 'ergo' ? 'ergo' : 'both',
        sortBy,
        sortOrder: 'desc',
        limit: 50
      };

      const results = await OnChainNFTShopService.searchListings(filters);
      setListings(results);
    } catch (error) {
      console.error('Error loading listings:', error);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStarredListings = async () => {
    if (!user?.userId) return;
    
    try {
      const starred = await OnChainNFTShopService.getUserStarredListings(user.userId);
      setStarredListings(starred);
    } catch (error) {
      console.error('Error loading starred listings:', error);
    }
  };

  const handleStarListing = async (listingId: string) => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to star listings');
      return;
    }

    const result = await OnChainNFTShopService.starListing(user.userId, listingId);
    if (result.success) {
      loadListings();
      loadStarredListings();
    } else {
      Alert.alert('Error', result.error || 'Failed to star listing');
    }
  };

  const handlePurchase = async (listing: OnChainNFTListing) => {
    Alert.alert(
      'Purchase NFT',
      `Purchase ${listing.nftName} for ${listing.price} ${listing.priceCurrency}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purchase',
          onPress: async () => {
            // In production, this would open wallet connection and execute purchase
            Alert.alert('Info', 'Purchase functionality requires wallet connection');
          }
        }
      ]
    );
  };

  const isStarred = (listingId: string): boolean => {
    return starredListings.some(l => l.id === listingId);
  };

  const displayListings = activeTab === 'starred' ? starredListings : listings;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Ionicons name="storefront" size={32} color="#3154A5" />
          <View style={styles.headerText}>
            <Text style={styles.title}>In-House NFT Shop</Text>
            <Text style={styles.subtitle}>0 Fees • On-Chain Listings</Text>
          </View>
        </View>

        {/* Other Stores Toggle */}
        <TouchableOpacity
          style={styles.otherStoresToggle}
          onPress={() => setShowOtherStores(!showOtherStores)}
        >
          <Ionicons 
            name={showOtherStores ? "checkmark-circle" : "checkmark-circle-outline"} 
            size={20} 
            color={showOtherStores ? "#3154A5" : "#6b7280"} 
          />
          <Text style={styles.otherStoresText}>Show Other Stores</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'all' && styles.activeTab]}
          onPress={() => setActiveTab('all')}
        >
          <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'starred' && styles.activeTab]}
          onPress={() => setActiveTab('starred')}
        >
          <Ionicons name="star" size={16} color={activeTab === 'starred' ? '#3154A5' : '#6b7280'} />
          <Text style={[styles.tabText, activeTab === 'starred' && styles.activeTabText]}>Starred</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'cardano' && styles.activeTab]}
          onPress={() => setActiveTab('cardano')}
        >
          <Text style={[styles.tabText, activeTab === 'cardano' && styles.activeTabText]}>CNFT</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'ergo' && styles.activeTab]}
          onPress={() => setActiveTab('ergo')}
        >
          <Text style={[styles.tabText, activeTab === 'ergo' && styles.activeTabText]}>ENFT</Text>
        </TouchableOpacity>
      </View>

      {/* Sort Options */}
      <View style={styles.sortContainer}>
        <Text style={styles.sortLabel}>Sort by:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sortButtons}>
          {(['price', 'date', 'favorites', 'recent_starred'] as const).map((sort) => (
            <TouchableOpacity
              key={sort}
              style={[styles.sortButton, sortBy === sort && styles.sortButtonActive]}
              onPress={() => setSortBy(sort)}
            >
              <Text style={[styles.sortButtonText, sortBy === sort && styles.sortButtonTextActive]}>
                {sort === 'recent_starred' ? 'Recent Starred' : sort.charAt(0).toUpperCase() + sort.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Listings */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
        </View>
      ) : displayListings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={48} color="#D1D5DB" />
          <Text style={styles.emptyText}>
            {activeTab === 'starred' ? 'No starred listings' : 'No listings available'}
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.listingsContainer}>
          {displayListings.map((listing) => (
            <View key={listing.id} style={styles.listingCard}>
              <View style={styles.listingHeader}>
                <View style={styles.listingInfo}>
                  <Text style={styles.listingName}>{listing.nftName}</Text>
                  <Text style={styles.listingChain}>
                    {listing.chain === 'cardano' ? 'CNFT' : 'ENFT'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.starButton}
                  onPress={() => handleStarListing(listing.id)}
                >
                  <Ionicons
                    name={isStarred(listing.id) ? "star" : "star-outline"}
                    size={24}
                    color={isStarred(listing.id) ? "#F59E0B" : "#6b7280"}
                  />
                </TouchableOpacity>
              </View>

              {listing.nftImage && (
                <View style={styles.imageContainer}>
                  <Text style={styles.imagePlaceholder}>NFT Image</Text>
                </View>
              )}

              <View style={styles.listingDetails}>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{listing.price}</Text>
                  <Text style={styles.currency}>{listing.priceCurrency}</Text>
                </View>
                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="heart" size={14} color="#6b7280" />
                    <Text style={styles.metaText}>{listing.favoriteCount}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="eye" size={14} color="#6b7280" />
                    <Text style={styles.metaText}>{listing.viewCount}</Text>
                  </View>
                  <Text style={styles.sellerText}>
                    {listing.sellerAddress.slice(0, 8)}...{listing.sellerAddress.slice(-6)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.purchaseButton}
                onPress={() => handlePurchase(listing)}
              >
                <Text style={styles.purchaseButtonText}>Purchase (0 Fees)</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Other Stores Section */}
      {showOtherStores && (
        <View style={styles.otherStoresSection}>
          <Text style={styles.otherStoresTitle}>Also Available On:</Text>
          <Text style={styles.otherStoresDescription}>
            JPG.Store, CNFT.io, ErgoAuctions, and other marketplaces
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerText: {
    marginLeft: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  otherStoresToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  otherStoresText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6b7280',
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#3154A5',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  sortLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginRight: 12,
  },
  sortButtons: {
    flex: 1,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
    marginRight: 8,
  },
  sortButtonActive: {
    backgroundColor: '#3154A5',
  },
  sortButtonText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  sortButtonTextActive: {
    color: '#fff',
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
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  listingsContainer: {
    flex: 1,
  },
  listingCard: {
    backgroundColor: '#f9fafb',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  listingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listingInfo: {
    flex: 1,
  },
  listingName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  listingChain: {
    fontSize: 12,
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  starButton: {
    padding: 4,
  },
  imageContainer: {
    width: '100%',
    height: 200,
    backgroundColor: '#e5e7eb',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  imagePlaceholder: {
    color: '#9ca3af',
    fontSize: 14,
  },
  listingDetails: {
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  price: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  currency: {
    fontSize: 16,
    color: '#6b7280',
    marginLeft: 4,
  },
  metaRow: {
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
    fontSize: 12,
    color: '#6b7280',
  },
  sellerText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 'auto',
  },
  purchaseButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  purchaseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  otherStoresSection: {
    padding: 16,
    backgroundColor: '#f3f4f6',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  otherStoresTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  otherStoresDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
});

export default OnChainNFTShop;

