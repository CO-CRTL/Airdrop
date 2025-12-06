import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import { OAUTH_PROVIDERS } from '../../config/OAuthProviderConfig';
import WalletProviderService, { ConnectedWallet } from '../../services/WalletProviderService';
import FriendNumberDisplay from './FriendNumberDisplay';
import PlatformFriendCountModal from './PlatformFriendCountModal';
import GGFriendsService, { PlatformProvider } from '../../services/GGFriendsService';

type AutoLockPreset = 'off' | '5m' | '15m' | '1h';

interface ProfileGridPanelProps {
  onSelectProvider: (providerId: string) => void;
  onAddWallet?: () => void;
  refreshTrigger?: number; // Triggers refresh when changed
  targetWalletId?: string; // If viewing someone else's wallet
  isViewingOtherWallet?: boolean; // Whether viewing someone else's wallet
}

const ProfileGridPanel: React.FC<ProfileGridPanelProps> = ({ 
  onSelectProvider, 
  onAddWallet, 
  refreshTrigger,
  targetWalletId,
  isViewingOtherWallet = false,
}) => {
  const { getAutoSignOutConfig, configureAutoSignOut, user } = useAuth();
  const [autoLock, setAutoLock] = useState<AutoLockPreset>('off');
  const [connectedWallets, setConnectedWallets] = useState<Set<string>>(new Set());
  const [showPlatformFriendModal, setShowPlatformFriendModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformProvider | undefined>();

  useEffect(() => {
    const cfg = getAutoSignOutConfig?.();
    if (cfg?.enabled) {
      if (cfg.timeoutMs <= 0) setAutoLock('off');
      else if (cfg.timeoutMs <= 5 * 60 * 1000) setAutoLock('5m');
      else if (cfg.timeoutMs <= 15 * 60 * 1000) setAutoLock('15m');
      else setAutoLock('1h');
    } else {
      setAutoLock('off');
    }
  }, [getAutoSignOutConfig]);

  // Load connected wallets
  useEffect(() => {
    const loadConnectedWallets = async () => {
      try {
        const wallets = await WalletProviderService.getConnectedWallets();
        const activeWallets = wallets.filter(w => w.isActive).map(w => w.walletId);
        setConnectedWallets(new Set(activeWallets));
      } catch (error) {
        console.error('Error loading connected wallets:', error);
      }
    };
    loadConnectedWallets();
  }, [refreshTrigger]);

  const cycleAutoLock = () => {
    const order: AutoLockPreset[] = ['off', '5m', '15m', '1h'];
    const idx = order.indexOf(autoLock);
    const next = order[(idx + 1) % order.length];
    setAutoLock(next);
    const mapping: Record<AutoLockPreset, { enabled: boolean; timeoutMs: number }> = {
      off: { enabled: false, timeoutMs: 0 },
      '5m': { enabled: true, timeoutMs: 5 * 60 * 1000 },
      '15m': { enabled: true, timeoutMs: 15 * 60 * 1000 },
      '1h': { enabled: true, timeoutMs: 60 * 60 * 1000 },
    };
    configureAutoSignOut?.(mapping[next]);
  };

  // 3x7 grid layout:
  // Row 1: Display, Watchlist, Bio (3 tiles)
  // Row 2: Brave, Ledger, + (3 tiles)
  // Then: OAuth providers (only show if connected/signed up with OAuth)
  const walletProviders = useMemo(() => WalletProviderService.getPrimaryProviders(), []);
  const [connectedOAuthProviders, setConnectedOAuthProviders] = useState<Set<string>>(new Set());
  
  // Load connected OAuth providers - only show if user signed up with OAuth
  useEffect(() => {
    const loadConnectedOAuth = async () => {
      try {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        const connectedProviders: Set<string> = new Set();
        
        // Check each provider for stored tokens/connections
        for (const provider of OAUTH_PROVIDERS) {
          try {
            // Check multiple possible storage keys
            const tokenKey = `oauth_${provider.id}_token`;
            const accessTokenKey = `oauth_${provider.id}_access_token`;
            const connectedKey = `oauth_${provider.id}_connected`;
            
            const token = await AsyncStorage.getItem(tokenKey);
            const accessToken = await AsyncStorage.getItem(accessTokenKey);
            const connected = await AsyncStorage.getItem(connectedKey);
            
            if (token || accessToken || connected === 'true') {
              connectedProviders.add(provider.id);
            }
          } catch (e) {
            // Provider not connected
          }
        }
        
        setConnectedOAuthProviders(connectedProviders);
      } catch (error) {
        console.error('Error loading connected OAuth providers:', error);
      }
    };
    
    // Only load OAuth if user is authenticated
    if (user) {
      loadConnectedOAuth();
    } else {
      setConnectedOAuthProviders(new Set());
    }
  }, [refreshTrigger, user]);
  
  // Order OAuth providers by trophy count (trophies allocated to them)
  // This gives incentive to give trophies to brands/OAuth providers (not just directly to wallet)
  // Different from login leaderboard - this is for wallet display ordering
  const [oauthTiles, setOauthTiles] = useState<Array<typeof OAUTH_PROVIDERS[0] & { trophyCount?: number }>>([]);
  
  useEffect(() => {
    const loadOAuthTilesOrderedByTrophies = async () => {
      if (!user?.userId) {
        setOauthTiles([]);
        return;
      }

      try {
        const TrophyNFTService = (await import('../../services/TrophyNFTService')).default;
        const trophyService = TrophyNFTService.getInstance();
        
        // Get all connected OAuth providers
        const connectedProviders = OAUTH_PROVIDERS.filter(p => connectedOAuthProviders.has(p.id));
        
        // Get trophy counts for each provider (trophies allocated to them)
        const providersWithTrophies = await Promise.all(
          connectedProviders.map(async (provider) => {
            // Get trophies allocated to this provider (by provider ID as userId)
            const trophiesAllocated = trophyService.getTrophiesAllocatedTo(provider.id);
            const trophyCount = trophiesAllocated.length;
            
            return {
              ...provider,
              trophyCount,
            };
          })
        );
        
        // Sort by trophy count (descending) - providers with more trophies appear first
        providersWithTrophies.sort((a, b) => (b.trophyCount || 0) - (a.trophyCount || 0));
        
        setOauthTiles(providersWithTrophies);
      } catch (error) {
        console.error('Error loading OAuth tiles ordered by trophies:', error);
        // Fallback to original order
        setOauthTiles(OAUTH_PROVIDERS.filter(p => connectedOAuthProviders.has(p.id)).map(p => ({ ...p, trophyCount: 0 })));
      }
    };

    loadOAuthTilesOrderedByTrophies();
  }, [connectedOAuthProviders, user?.userId]);

  // Calculate total items: 3 base tiles + wallet tiles + add button + OAuth tiles
  const totalItems = 3 + walletProviders.length + (onAddWallet ? 1 : 0) + oauthTiles.length;
  const remainingSlots = Math.max(0, 21 - totalItems);

  const handleOAuthTileClick = (providerId: string) => {
    if (isViewingOtherWallet && targetWalletId) {
      // When viewing someone else's wallet, show platform friend count
      setSelectedPlatform(providerId as PlatformProvider);
      setShowPlatformFriendModal(true);
    } else {
      // Normal behavior - show music/video player for YouTube/Google or open management
      if (providerId === 'youtube' || providerId === 'google') {
        onSelectProvider(providerId);
      } else {
        onSelectProvider(providerId);
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* Friend Number Display - shown when viewing someone else's wallet */}
      {isViewingOtherWallet && targetWalletId && user?.userId && (
        <View style={styles.friendNumberContainer}>
          <FriendNumberDisplay
            currentUserId={user.userId}
            targetWalletId={targetWalletId}
            onRefresh={() => {
              // Trigger refresh
              if (refreshTrigger !== undefined) {
                // This will trigger a re-render
              }
            }}
          />
        </View>
      )}

      <View style={styles.topControls}>
        <TouchableOpacity style={[styles.controlBtn, { backgroundColor: '#3154A5' }]} onPress={() => Alert.alert('Post', 'Post to all allowed platforms')}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.controlBtnText}>Post</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.controlBtn, { backgroundColor: '#10B981' }]} onPress={() => Alert.alert('Gift', 'Airdrop flow coming soon')}>
          <Ionicons name="gift" size={18} color="#fff" />
          <Text style={styles.controlBtnText}>Gift</Text>
        </TouchableOpacity>
        {!isViewingOtherWallet && (
          <TouchableOpacity style={[styles.controlBtn, { backgroundColor: '#6B7280' }]} onPress={cycleAutoLock}>
            <Ionicons name="time" size={18} color="#fff" />
            <Text style={styles.controlBtnText}>{autoLock.toUpperCase()}</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.grid}>
        {/* Display Tile */}
        <View style={[styles.tile, styles.profileTile]}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={28} color="#fff" />
          </View>
          <Text style={styles.tileTitle}>Display Picture</Text>
          <Text style={styles.tileSub}>NFT-ready avatar</Text>
        </View>

        {/* Watchlist Tile */}
        <View style={styles.tile}>
          <Ionicons name="eye" size={20} color="#3154A5" />
          <Text style={styles.tileTitle}>Watchlist</Text>
          <Text style={styles.tileSub}>Track assets</Text>
        </View>

        {/* Bio Tile */}
        <View style={styles.tile}>
          <Ionicons name="create" size={20} color="#3154A5" />
          <Text style={styles.tileTitle}>Bio</Text>
          <Text style={styles.tileSub}>Tell your story</Text>
        </View>

        {/* Wallet Tiles - Row 2: Brave, Ledger, + button */}
        {walletProviders.map((wallet) => {
          const isConnected = connectedWallets.has(wallet.id);
          return (
            <TouchableOpacity 
              key={wallet.id} 
              style={[
                styles.tile,
                isConnected && styles.connectedTile,
                wallet.isHardware && styles.hardwareTile
              ]} 
              onPress={() => onSelectProvider(`wallet_${wallet.id}`)}
            >
              <Ionicons name={wallet.icon as any} size={20} color={wallet.color} />
              <Text style={styles.tileTitle}>{wallet.name}</Text>
              <Text style={styles.tileSub}>
                {isConnected ? 'Connected' : wallet.isHardware ? 'Cold Storage' : 'Connect'}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Add Wallet Button - completes 3x2 grid */}
        {onAddWallet && (
          <TouchableOpacity style={[styles.tile, styles.addTile]} onPress={onAddWallet}>
            <Ionicons name="add-circle" size={24} color="#3154A5" />
            <Text style={styles.tileTitle}>Add Wallet</Text>
            <Text style={styles.tileSub}>More Options</Text>
          </TouchableOpacity>
        )}

        {/* OAuth Tiles - Ordered by trophy count (trophies allocated to brands) */}
        {oauthTiles.map((p) => {
          const trophyCount = p.trophyCount || 0;
          
          return (
            <TouchableOpacity 
              key={p.id} 
              style={styles.tile} 
              onPress={() => handleOAuthTileClick(p.id)}
            >
              <View style={styles.oauthTileHeader}>
                <Ionicons name={p.icon as any} size={20} color={p.color} />
                {trophyCount > 0 && (
                  <View style={styles.trophyBadge}>
                    <Ionicons name="trophy" size={12} color="#F59E0B" />
                    <Text style={styles.trophyCount}>{trophyCount}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.tileTitle}>{p.displayName}</Text>
              <Text style={styles.tileSub}>
                {isViewingOtherWallet && targetWalletId
                  ? 'View friends'
                  : trophyCount > 0
                  ? `${trophyCount} trophies`
                  : 'Settings'}
              </Text>
              {(p.id === 'youtube' || p.id === 'google') && !isViewingOtherWallet && (
                <View style={styles.musicIndicator}>
                  <Ionicons name="musical-notes" size={12} color={p.color} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        {/* Fill remaining to approach 3x7 look */}
        {Array.from({ length: remainingSlots }).map((_, idx) => (
          <View key={`pad_${idx}`} style={styles.tile}>
            <Ionicons name="grid" size={20} color="#9CA3AF" />
            <Text style={styles.tileTitle}>Slot</Text>
            <Text style={styles.tileSub}>Coming soon</Text>
          </View>
        ))}
      </View>

      {/* Platform Friend Count Modal */}
      {isViewingOtherWallet && targetWalletId && (
        <PlatformFriendCountModal
          visible={showPlatformFriendModal}
          onClose={() => {
            setShowPlatformFriendModal(false);
            setSelectedPlatform(undefined);
          }}
          targetWalletId={targetWalletId}
          selectedPlatform={selectedPlatform}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  topControls: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  controlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  controlBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    width: '31%',
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  profileTile: {
    alignItems: 'center',
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tileTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  tileSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  connectedTile: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  addTile: {
    borderStyle: 'dashed',
    borderColor: '#3154A5',
    backgroundColor: '#F0F9FF',
  },
  hardwareTile: {
    borderColor: '#6366F1',
    backgroundColor: '#EEF2FF',
  },
  oauthTileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  trophyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 2,
  },
  trophyCount: {
    fontSize: 10,
    fontWeight: '600',
    color: '#92400E',
  },
  friendNumberContainer: {
    marginBottom: 12,
  },
});

export default ProfileGridPanel;


