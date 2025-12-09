/**
 * WalletNFTView - Display wallet NFTs with on-sale toggle
 * 
 * Features:
 * - View all NFTs in wallet
 * - Toggle to show only NFTs on sale
 * - Star/Favorite functionality
 * - Most recent starred first
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnChainNFTShopService, { OnChainNFTListing } from '../../services/OnChainNFTShopService';
import { useAuth } from '../../context/UnifiedAuthContext';
import TapToolsService from '../../services/TapToolsService';
import CryptoVoucherService, { CryptoVoucher } from '../../services/CryptoVoucherService';
import AddNFTModal from './AddNFTModal';

interface WalletNFTViewProps {
  walletAddress: string;
}

interface WalletNFT {
  assetId: string;
  policyId: string;
  name: string;
  image?: string;
  quantity: number;
  chain: 'cardano' | 'ergo';
  isOnSale?: boolean;
  listing?: OnChainNFTListing;
  isVoucher?: boolean;
  voucher?: CryptoVoucher;
  verified?: boolean; // Verification status for vouchers
}

const WalletNFTView: React.FC<WalletNFTViewProps> = ({ walletAddress }) => {
  const { user } = useAuth();
  const [nfts, setNfts] = useState<WalletNFT[]>([]);
  const [listings, setListings] = useState<Map<string, OnChainNFTListing>>(new Map());
  const [starredNFTs, setStarredNFTs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [showOnSaleOnly, setShowOnSaleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'recent_starred'>('name');
  const [showAddModal, setShowAddModal] = useState(false);
  const [vouchers, setVouchers] = useState<CryptoVoucher[]>([]);

  useEffect(() => {
    loadWalletNFTs();
    loadListings();
    loadVouchers();
    if (user?.userId) {
      loadStarredNFTs();
    }
  }, [walletAddress, user?.userId]);
  
  const loadVouchers = async () => {
    try {
      const voucherService = CryptoVoucherService.getInstance();
      const userVouchers = await voucherService.getUserVouchers(walletAddress);
      setVouchers(userVouchers);
      
      // Add vouchers as NFTs
      const voucherNFTs: WalletNFT[] = userVouchers.map(voucher => {
        // Verify voucher is held by wallet
        voucherService.verifyVoucherHeldByWallet(voucher.id, walletAddress).then(verification => {
          if (verification.verified) {
            setNfts(prev => prev.map(nft => 
              nft.isVoucher && nft.voucher?.id === voucher.id
                ? { ...nft, verified: true }
                : nft
            ));
          }
        });
        
        return {
          assetId: voucher.policyId + voucher.assetName,
          policyId: voucher.policyId,
          name: `Voucher: ${voucher.amount} ${voucher.currency}`,
          image: voucher.qrCodeUrl,
          quantity: 1,
          chain: voucher.chain,
          isVoucher: true,
          voucher,
          verified: false, // Will be updated by verification
        };
      });
      
      setNfts(prev => {
        // Remove old vouchers and add new ones
        const nonVouchers = prev.filter(nft => !nft.isVoucher);
        return [...nonVouchers, ...voucherNFTs];
      });
    } catch (error) {
      console.error('Error loading vouchers:', error);
    }
  };

  const loadWalletNFTs = async () => {
    setLoading(true);
    try {
      // Query wallet NFTs via TapTools
      const tapToolsService = TapToolsService;
      const assets = await tapToolsService.getAddressAssets(walletAddress);
      
      // Filter for NFTs (quantity === 1)
      const nftAssets = assets
        .filter(asset => asset.quantity === 1 && asset.policyId)
        .map(asset => ({
          assetId: asset.unit || asset.assetId || '',
          policyId: asset.policyId || '',
          name: asset.name || asset.ticker || 'Unnamed NFT',
          image: asset.image,
          quantity: asset.quantity,
          chain: 'cardano' as const, // TapTools is Cardano-focused
          isOnSale: false
        }));

      setNfts(nftAssets);
    } catch (error) {
      console.error('Error loading wallet NFTs:', error);
      setNfts([]);
    } finally {
      setLoading(false);
    }
  };

  const loadListings = async () => {
    try {
      const walletListings = await OnChainNFTShopService.getWalletListings(walletAddress, false);
      const listingsMap = new Map<string, OnChainNFTListing>();
      
      walletListings.forEach(listing => {
        listingsMap.set(listing.assetId, listing);
      });

      setListings(listingsMap);

      // Update NFTs with listing info
      setNfts(prev => prev.map(nft => ({
        ...nft,
        isOnSale: listingsMap.has(nft.assetId),
        listing: listingsMap.get(nft.assetId)
      })));
    } catch (error) {
      console.error('Error loading listings:', error);
    }
  };

  const loadStarredNFTs = async () => {
    if (!user?.userId) return;
    
    try {
      const starred = await OnChainNFTShopService.getUserStarredListings(user.userId);
      const starredSet = new Set(starred.map(l => l.assetId));
      setStarredNFTs(starredSet);
    } catch (error) {
      console.error('Error loading starred NFTs:', error);
    }
  };

  const handleStarNFT = async (assetId: string) => {
    if (!user?.userId) {
      return;
    }

    const listing = listings.get(assetId);
    if (!listing) {
      // If not listed, can't star (only listed NFTs can be starred)
      return;
    }

    const result = await OnChainNFTShopService.starListing(user.userId, listing.id);
    if (result.success) {
      loadStarredNFTs();
      loadListings();
    }
  };

  const handleListNFT = (nft: WalletNFT) => {
    // Navigate to listing creation screen
    // This would open a modal or screen to create listing
    console.log('List NFT:', nft);
  };
  
  const handleRedeemVoucher = async (nft: WalletNFT) => {
    if (!nft.isVoucher || !nft.voucher || !user?.userId) {
      return;
    }
    
    Alert.alert(
      'Redeem Voucher',
      `Redeem ${nft.voucher.amount} ${nft.voucher.currency}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Redeem',
          onPress: async () => {
            try {
              const voucherService = CryptoVoucherService.getInstance();
              const result = await voucherService.redeemVoucher({
                voucherId: nft.voucher!.id,
                userId: user.userId,
                walletAddress,
                verificationMethod: 'oauth', // Would allow user to choose
                verificationProvider: 'google', // Would allow user to choose
              });
              
              if (result.success) {
                Alert.alert('Success', `Voucher redeemed! Proof minted: ${result.proofTxHash?.slice(0, 10)}...`);
                loadVouchers();
                loadWalletNFTs();
              } else {
                Alert.alert('Error', result.error || 'Failed to redeem voucher');
              }
            } catch (error) {
              Alert.alert('Error', error instanceof Error ? error.message : 'Failed to redeem voucher');
            }
          },
        },
      ]
    );
  };
  
  const handleNFTAdded = (nftId: string) => {
    loadWalletNFTs();
    loadVouchers();
  };

  const filteredNFTs = nfts.filter(nft => {
    if (showOnSaleOnly) {
      return nft.isOnSale;
    }
    return true;
  });

  const sortedNFTs = [...filteredNFTs].sort((a, b) => {
    if (sortBy === 'recent_starred') {
      const aListing = a.listing;
      const bListing = b.listing;
      const aStarTime = aListing?.lastStarredAt?.getTime() || 0;
      const bStarTime = bListing?.lastStarredAt?.getTime() || 0;
      return bStarTime - aStarTime; // Most recent first
    }
    return a.name.localeCompare(b.name);
  });

  const isStarred = (assetId: string): boolean => {
    return starredNFTs.has(assetId);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Ionicons name="images" size={24} color="#3154A5" />
          <Text style={styles.title}>Wallet NFTs</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddModal(true)}
          >
            <Ionicons name="add" size={20} color="#3154A5" />
          </TouchableOpacity>
        </View>

        {/* Toggle: Show On Sale Only */}
        <View style={styles.toggleContainer}>
          <Text style={styles.toggleLabel}>Show On Sale Only</Text>
          <Switch
            value={showOnSaleOnly}
            onValueChange={setShowOnSaleOnly}
            trackColor={{ false: '#e5e7eb', true: '#3154A5' }}
            thumbColor="#fff"
          />
        </View>

        {/* Sort Options */}
        <View style={styles.sortContainer}>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'name' && styles.sortButtonActive]}
            onPress={() => setSortBy('name')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'name' && styles.sortButtonTextActive]}>
              Name
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'recent_starred' && styles.sortButtonActive]}
            onPress={() => setSortBy('recent_starred')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'recent_starred' && styles.sortButtonTextActive]}>
              Recent Starred
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
        </View>
      ) : sortedNFTs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cube-outline" size={48} color="#D1D5DB" />
          <Text style={styles.emptyText}>
            {showOnSaleOnly ? 'No NFTs on sale' : 'No NFTs in wallet'}
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.nftsContainer}>
          {sortedNFTs.map((nft) => (
            <View key={nft.assetId} style={styles.nftCard}>
              <View style={styles.nftHeader}>
                <View style={styles.nftInfo}>
                  <Text style={styles.nftName} numberOfLines={1}>{nft.name}</Text>
                  <Text style={styles.nftChain}>
                    {nft.chain === 'cardano' ? 'CNFT' : 'ENFT'}
                  </Text>
                </View>
                {nft.isOnSale && nft.listing && (
                  <TouchableOpacity
                    style={styles.starButton}
                    onLongPress={() => handleStarNFT(nft.assetId)}
                    delayLongPress={500}
                  >
                    <Ionicons
                      name={isStarred(nft.assetId) ? "star" : "star-outline"}
                      size={20}
                      color={isStarred(nft.assetId) ? "#F59E0B" : "#6b7280"}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {nft.image ? (
                <View style={styles.imageContainer}>
                  <Text style={styles.imagePlaceholder}>NFT Image</Text>
                </View>
              ) : (
                <View style={styles.imageContainer}>
                  <Ionicons name="image-outline" size={32} color="#9ca3af" />
                </View>
              )}

              {nft.isVoucher ? (
                <View style={styles.voucherInfo}>
                  <View style={styles.voucherAmountRow}>
                    <Text style={styles.voucherAmount}>{nft.voucher?.amount}</Text>
                    <Text style={styles.voucherCurrency}>{nft.voucher?.currency}</Text>
                  </View>
                  <View style={styles.voucherMeta}>
                    {nft.verified && (
                      <View style={styles.verifiedBadge}>
                        <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                        <Text style={styles.verifiedText}>Verified</Text>
                      </View>
                    )}
                    {nft.voucher?.status === 'active' && (
                      <TouchableOpacity
                        style={styles.redeemButton}
                        onPress={() => handleRedeemVoucher(nft)}
                      >
                        <Ionicons name="gift" size={16} color="#FFFFFF" />
                        <Text style={styles.redeemButtonText}>Redeem</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ) : nft.isOnSale && nft.listing ? (
                <View style={styles.saleInfo}>
                  <View style={styles.priceRow}>
                    <Text style={styles.price}>{nft.listing.price}</Text>
                    <Text style={styles.currency}>{nft.listing.priceCurrency}</Text>
                  </View>
                  <View style={styles.saleMeta}>
                    <Ionicons name="heart" size={12} color="#6b7280" />
                    <Text style={styles.saleMetaText}>{nft.listing.favoriteCount}</Text>
                    <Text style={styles.onSaleBadge}>ON SALE</Text>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.listButton}
                  onPress={() => handleListNFT(nft)}
                >
                  <Ionicons name="add-circle-outline" size={16} color="#3154A5" />
                  <Text style={styles.listButtonText}>List for Sale</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </ScrollView>
      )}
      
      <AddNFTModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        walletAddress={walletAddress}
        onNFTAdded={handleNFTAdded}
      />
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
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  toggleLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  sortContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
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
  nftsContainer: {
    flex: 1,
  },
  nftCard: {
    backgroundColor: '#f9fafb',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  nftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  nftInfo: {
    flex: 1,
  },
  nftName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  nftChain: {
    fontSize: 12,
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  starButton: {
    padding: 4,
  },
  imageContainer: {
    width: '100%',
    height: 150,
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
  saleInfo: {
    marginTop: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  price: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  currency: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 4,
  },
  saleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  saleMetaText: {
    fontSize: 12,
    color: '#6b7280',
  },
  onSaleBadge: {
    marginLeft: 'auto',
    fontSize: 10,
    fontWeight: '600',
    color: '#10b981',
    textTransform: 'uppercase',
  },
  listButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#e0e7ff',
    gap: 6,
  },
  listButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  addButton: {
    padding: 4,
  },
  voucherInfo: {
    marginTop: 8,
  },
  voucherAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  voucherAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  voucherCurrency: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 4,
  },
  voucherMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#ECFDF5',
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  redeemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#3154A5',
  },
  redeemButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default WalletNFTView;

