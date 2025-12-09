import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import GGFriendsService, { GGFriendConnection } from '../../services/GGFriendsService';
import CloudSaveService from '../../services/CloudSaveService';

const HiddenWalletsSection: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [hiddenWallets, setHiddenWallets] = useState<GGFriendConnection[]>([]);
  const [loading, setLoading] = useState(false);
  const [cloudSaveEnabled, setCloudSaveEnabled] = useState(false);

  useEffect(() => {
    if (user?.userId) {
      checkCloudSave();
      loadHiddenWallets();
    }
  }, [user?.userId]);

  const checkCloudSave = async () => {
    if (!user?.userId) return;
    try {
      const cloudSaveService = CloudSaveService.getInstance();
      const enabled = await cloudSaveService.isCloudSaveEnabled(user.userId);
      setCloudSaveEnabled(enabled);
    } catch (error) {
      console.error('Error checking cloud save:', error);
      setCloudSaveEnabled(false);
    }
  };

  const loadHiddenWallets = async () => {
    if (!user?.userId) return;
    setLoading(true);
    try {
      const hidden = await GGFriendsService.getHiddenWallets(user.userId);
      setHiddenWallets(hidden);
    } catch (error) {
      console.error('Error loading hidden wallets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnhide = async (targetId: string) => {
    if (!user?.userId) return;
    
    Alert.alert(
      'Unhide Wallet',
      'This will show what this wallet sends you again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unhide',
          onPress: async () => {
            try {
              const result = await GGFriendsService.unhideWallet(user.userId, targetId);
              if (result.success) {
                await loadHiddenWallets();
              } else {
                Alert.alert('Error', 'Failed to unhide wallet');
              }
            } catch (error) {
              console.error('Error unhiding wallet:', error);
              Alert.alert('Error', 'Failed to unhide wallet');
            }
          },
        },
      ]
    );
  };

  // Only show if cloud save is enabled
  if (!cloudSaveEnabled) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <Ionicons name="eye-off" size={20} color={theme.colors.text} />
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Hidden Wallets
        </Text>
      </View>
      <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
        Wallets you've hidden. Their content is blocked on APIs too.
      </Text>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
            Loading...
          </Text>
        </View>
      ) : hiddenWallets.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="checkmark-circle" size={48} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No hidden wallets
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.walletsList}>
          {hiddenWallets.map((wallet) => (
            <View
              key={wallet.targetId}
              style={[styles.walletItem, { backgroundColor: theme.colors.background }]}
            >
              <View style={styles.walletInfo}>
                <Ionicons name="wallet" size={20} color={theme.colors.primary} />
                <View style={styles.walletDetails}>
                  {wallet.displayName && (
                    <Text style={[styles.walletName, { color: theme.colors.text }]}>
                      {wallet.displayName}
                    </Text>
                  )}
                  <Text style={[styles.walletAddress, { color: theme.colors.textSecondary }]}>
                    {wallet.walletAddress || wallet.targetId.replace('wallet:', '')}
                  </Text>
                  {wallet.hiddenAt && (
                    <Text style={[styles.hiddenDate, { color: theme.colors.textSecondary }]}>
                      Hidden {new Date(wallet.hiddenAt).toLocaleDateString()}
                    </Text>
                  )}
                </View>
              </View>
              <TouchableOpacity
                style={[styles.unhideButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => handleUnhide(wallet.targetId)}
              >
                <Ionicons name="eye" size={16} color="#FFFFFF" />
                <Text style={styles.unhideButtonText}>Unhide</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    marginBottom: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
  },
  walletsList: {
    maxHeight: 300,
  },
  walletItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  walletDetails: {
    flex: 1,
  },
  walletName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  walletAddress: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  hiddenDate: {
    fontSize: 11,
    marginTop: 4,
  },
  unhideButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  unhideButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default HiddenWalletsSection;






