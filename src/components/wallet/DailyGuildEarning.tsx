import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import GuildService from '../../services/GuildService';
import OAuthService from '../../services/OAuthService';

interface DailyGuildEarningProps {
  userId: string;
  hasActiveTransaction?: boolean;
  onGuildEarned?: (amount: number) => void;
}

interface GuildStatus {
  hasClaimedGuild: boolean;
  lastClaimed?: Date;
  totalGuildEarned: number;
  availableProviders: string[];
}

const DailyGuildEarning: React.FC<DailyGuildEarningProps> = ({
  userId,
  hasActiveTransaction = false,
  onGuildEarned,
}) => {
  const { theme } = useTheme();
  const [guildStatus, setGuildStatus] = useState<GuildStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const guildService = GuildService.getInstance();
  const oauthService = OAuthService.getInstance();

  useEffect(() => {
    loadGuildStatus();
  }, [userId, hasActiveTransaction]);

  const loadGuildStatus = async () => {
    try {
      setIsLoading(true);
      const status = await guildService.getGuildStatus();
      const availableProviders = await getAvailableOAuthProviders();
      
      setGuildStatus({
        ...status,
        availableProviders,
      });
    } catch (error) {
      console.error('Error loading guild status:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getAvailableOAuthProviders = async (): Promise<string[]> => {
    try {
      const currentUser = await oauthService.getCurrentOAuthUser();
      return currentUser ? [currentUser.provider] : [];
    } catch (error) {
      console.error('Error getting OAuth providers:', error);
      return [];
    }
  };

  const canClaimGuild = (): boolean => {
    if (!guildStatus) return false;
    
    // Can claim if Active transaction completed, not claimed today, and has available OAuth providers
    if (!hasActiveTransaction) return false;
    
    const today = new Date();
    const lastClaimed = guildStatus.lastClaimed;
    
    if (lastClaimed) {
      const isSameDay = 
        lastClaimed.getDate() === today.getDate() &&
        lastClaimed.getMonth() === today.getMonth() &&
        lastClaimed.getFullYear() === today.getFullYear();
      
      if (isSameDay) return false;
    }
    
    return guildStatus.availableProviders.length > 0;
  };

  const handleClaimGuild = async () => {
    if (!canClaimGuild() || !guildStatus) {
      const message = !hasActiveTransaction 
        ? 'Complete an Active (on-chain) transaction first to unlock Guild rewards'
        : 'You have already claimed your daily guild reward or no OAuth providers are connected.';
      
      Alert.alert(
        'Guild Reward Unavailable',
        message,
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      setIsClaiming(true);
      
      // Use the first available provider
      const provider = guildStatus.availableProviders[0];
      
      // Calculate buffs and benefits (simplified for now)
      const buffs = 1.0; // Base multiplier
      const benefits = 1.0; // Base multiplier
      
      const result = await guildService.claimGuildReward(provider, hasActiveTransaction, buffs, benefits);
      
      if (result.success && result.reward) {
        Alert.alert(
          'Guild Reward Claimed!',
          `You earned ${result.reward} Py from your ${provider} connection! This will be multiplied by your BUFFS and BENEFITS.`,
          [{ text: 'OK' }]
        );
        
        // Refresh status
        await loadGuildStatus();
        
        // Notify parent component
        onGuildEarned?.(result.reward);
      } else {
        Alert.alert(
          'Claim Failed',
          result.error || 'Failed to claim guild reward. Please try again.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error claiming guild reward:', error);
      Alert.alert(
        'Error',
        'Failed to claim guild reward. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsClaiming(false);
    }
  };

  const getTimeUntilNextClaim = (): string => {
    if (!guildStatus?.lastClaimed) return 'Available after Active transaction';
    
    const now = new Date();
    const lastClaimed = guildStatus.lastClaimed;
    const nextClaim = new Date(lastClaimed);
    nextClaim.setDate(nextClaim.getDate() + 1);
    nextClaim.setHours(0, 0, 0, 0); // Reset to midnight
    
    const timeDiff = nextClaim.getTime() - now.getTime();
    
    if (timeDiff <= 0) return 'Available after Active transaction';
    
    const hours = Math.floor(timeDiff / (1000 * 60 * 60));
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m until next claim`;
    } else {
      return `${minutes}m until next claim`;
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Loading guild status...
        </Text>
      </View>
    );
  }

  if (!guildStatus) {
    return null;
  }

  const canClaim = canClaimGuild();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons 
            name="shield-checkmark" 
            size={24} 
            color={theme.colors.primary} 
          />
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Daily Guild Reward
          </Text>
        </View>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Connect OAuth 2.0 daily for +100 Py (multiplied by BUFFS & BENEFITS)
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Total Earned
            </Text>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {guildStatus.totalGuildEarned} Py
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Next Available
            </Text>
            <Text style={[styles.statValue, { color: canClaim ? theme.colors.success : theme.colors.textSecondary }]}>
              {getTimeUntilNextClaim()}
            </Text>
          </View>
        </View>

        <View style={styles.providersContainer}>
          <Text style={[styles.providersLabel, { color: theme.colors.textSecondary }]}>
            Connected Providers:
          </Text>
          <View style={styles.providersList}>
            {guildStatus.availableProviders.map((provider) => (
              <View key={provider} style={styles.providerChip}>
                <Text style={[styles.providerText, { color: theme.colors.primary }]}>
                  {provider.charAt(0).toUpperCase() + provider.slice(1)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.claimButton,
            {
              backgroundColor: canClaim ? theme.colors.primary : theme.colors.disabled,
            },
          ]}
          onPress={handleClaimGuild}
          disabled={!canClaim || isClaiming}
        >
          {isClaiming ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Ionicons 
                name="gift" 
                size={20} 
                color="white" 
                style={styles.buttonIcon}
              />
              <Text style={styles.buttonText}>
                {!hasActiveTransaction 
                  ? 'Complete Active Transaction First'
                  : canClaim 
                    ? 'Claim Guild Reward' 
                    : 'Already Claimed Today'
                }
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={[styles.infoBox, { backgroundColor: theme.colors.background }]}>
        <Ionicons name="information-circle" size={16} color={theme.colors.textSecondary} />
        <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
          Guild rewards are included in BASE calculation and multiplied by BUFFS and BENEFITS. 
          Requires Active (on-chain) transaction. One OAuth provider per day.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  header: {
    marginBottom: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  subtitle: {
    fontSize: 14,
    marginLeft: 32,
  },
  content: {
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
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
  providersContainer: {
    marginBottom: 16,
  },
  providersLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  providersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  providerChip: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  providerText: {
    fontSize: 12,
    fontWeight: '500',
  },
  claimButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    marginLeft: 8,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
});

export default DailyGuildEarning;
