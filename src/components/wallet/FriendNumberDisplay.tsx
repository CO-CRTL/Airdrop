import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import GGFriendsService from '../../services/GGFriendsService';
import FriendsService from '../../services/FriendsService';
import OAuthService from '../../services/OAuthService';
import CloudSaveService from '../../services/CloudSaveService';

interface FriendNumberDisplayProps {
  currentUserId: string;
  targetWalletId: string; // Wallet address or user ID being viewed
  onRefresh?: () => void;
}

const FriendNumberDisplay: React.FC<FriendNumberDisplayProps> = ({
  currentUserId,
  targetWalletId,
  onRefresh,
}) => {
  const { theme } = useTheme();
  const [friendNumber, setFriendNumber] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [isFriend, setIsFriend] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isGot, setIsGot] = useState(false);
  const [isGiven, setIsGiven] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);

  useEffect(() => {
    loadFriendNumber();
  }, [currentUserId, targetWalletId]);

  const loadFriendNumber = async () => {
    if (!currentUserId || !targetWalletId) return;
    
    setLoading(true);
    try {
      const number = await GGFriendsService.getFriendNumber(currentUserId, targetWalletId);
      setFriendNumber(number);
      
      // Check connection status
      const stats = await GGFriendsService.getGGFriendStats(currentUserId);
      const connection = stats.lists.friends.find(f => f.id === targetWalletId || f.walletAddress === targetWalletId) ||
                        stats.lists.got.find(f => f.id === targetWalletId || f.walletAddress === targetWalletId) ||
                        stats.lists.given.find(f => f.id === targetWalletId || f.walletAddress === targetWalletId);
      
      if (connection) {
        setIsGot(connection.got);
        setIsGiven(connection.given);
        setIsFriend(connection.isFriend); // Got && Given
        setDisplayName(connection.displayName || null);
      }
      
      // Check if hidden
      const hidden = await GGFriendsService.isWalletHidden(currentUserId, targetWalletId);
      setIsHidden(hidden);
    } catch (error) {
      console.error('Error loading friend number:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFriendClick = async () => {
    setLoading(true);
    try {
      // Preserve current friend number before refresh
      const currentFriendNumber = friendNumber;
      
      // Refresh OAuth connections first (this updates platforms without losing friend position)
      const refreshResult = await GGFriendsService.refreshOAuthConnections(currentUserId, targetWalletId);
      
      if (refreshResult.success) {
        // If already friends, just refresh was successful
        if (isFriend && currentFriendNumber) {
          // Reload to get updated OAuth connections
          await loadFriendNumber();
          onRefresh?.();
          return;
        }
      }
      
      // If not friends yet, add as friend
      if (!isFriend) {
        // Try to get user info from wallet address to add to FriendsService
        // First, establish GG friend connection
        const result = await GGFriendsService.friendUser(currentUserId, targetWalletId);
        
        if (result.success && result.friendNumber) {
          // Also add to FriendsService if we have platform info
          // This integrates with the existing friend system
          try {
            // Get OAuth connections for this wallet to add platform info
            const oauthService = OAuthService.getInstance();
            // Note: In production, you'd fetch user profile data here
            // For now, we'll just use the GG friend connection
            
            // Reload friend number
            await loadFriendNumber();
            onRefresh?.();
          } catch (err) {
            console.warn('Could not add to FriendsService, but GG friend connection established:', err);
            // Still reload friend number even if FriendsService add fails
            await loadFriendNumber();
            onRefresh?.();
          }
        }
      } else {
        // Already friends - just refresh OAuth
        await loadFriendNumber();
        onRefresh?.();
      }
    } catch (error) {
      console.error('Error friending user:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isFriend && !friendNumber) {
    return (
      <TouchableOpacity
        style={[styles.container, { backgroundColor: theme.colors.surface }]}
        onPress={handleFriendClick}
        disabled={loading}
      >
        <Ionicons name="person-add" size={16} color={theme.colors.primary} />
        <Text style={[styles.friendText, { color: theme.colors.primary }]}>
          {loading ? 'Adding...' : 'Friend'}
        </Text>
      </TouchableOpacity>
    );
  }

  const handleHide = async () => {
    Alert.alert(
      'Hide Wallet',
      'This will hide what this wallet sends you. Cloud save must be enabled. This also blocks them on APIs.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Hide',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const result = await GGFriendsService.hideWallet(
                currentUserId,
                targetWalletId,
                displayName || undefined
              );
              if (result.success) {
                setIsHidden(true);
                onRefresh?.();
              } else {
                Alert.alert('Error', result.error || 'Failed to hide wallet');
              }
            } catch (error) {
              console.error('Error hiding wallet:', error);
              Alert.alert('Error', 'Failed to hide wallet');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleUnhide = async () => {
    setLoading(true);
    try {
      const result = await GGFriendsService.unhideWallet(currentUserId, targetWalletId);
      if (result.success) {
        setIsHidden(false);
        onRefresh?.();
      }
    } catch (error) {
      console.error('Error unhiding wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  // Show GG indicator when both Got && Given
  const showGG = isGot && isGiven;

  if (friendNumber || isGot || isGiven) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.friendInfo}>
          {showGG && (
            <View style={styles.ggBadge}>
              <Text style={styles.ggText}>GG</Text>
            </View>
          )}
          {friendNumber && (
            <>
              <Ionicons name="people" size={16} color={theme.colors.primary} />
              <Text style={[styles.friendNumberText, { color: theme.colors.text }]}>
                Friend #{friendNumber}
              </Text>
            </>
          )}
          {!friendNumber && isGot && (
            <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
              Got
            </Text>
          )}
          {!friendNumber && isGiven && (
            <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
              Given
            </Text>
          )}
        </View>
        <View style={styles.actions}>
          {!isHidden && (
            <TouchableOpacity
              style={styles.hideButton}
              onPress={handleHide}
              disabled={loading}
            >
              <Ionicons 
                name="eye-off" 
                size={14} 
                color={theme.colors.textSecondary} 
              />
            </TouchableOpacity>
          )}
          {isHidden && (
            <TouchableOpacity
              style={styles.unhideButton}
              onPress={handleUnhide}
              disabled={loading}
            >
              <Ionicons 
                name="eye" 
                size={14} 
                color={theme.colors.textSecondary} 
              />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={handleFriendClick}
            disabled={loading}
          >
            <Ionicons 
              name="refresh" 
              size={14} 
              color={theme.colors.textSecondary} 
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  friendText: {
    fontSize: 14,
    fontWeight: '600',
  },
  friendNumberText: {
    fontSize: 14,
    fontWeight: '600',
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  ggBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 4,
  },
  ggText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hideButton: {
    padding: 4,
  },
  unhideButton: {
    padding: 4,
  },
  refreshButton: {
    padding: 4,
  },
});

export default FriendNumberDisplay;

