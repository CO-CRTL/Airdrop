/**
 * UnifiedLoyaltyPointsMinting
 * Unified list of connected parent providers with holdings
 * Single "Mint" button to mint all available points
 * Provider names are clickable to navigate to landing page coins
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import LoyaltyPointsService from '../../services/LoyaltyPointsService';
import LoyaltyPointsMintingService from '../../services/LoyaltyPointsMintingService';
import OAuthService from '../../services/OAuthService';
import OAuthProviderConfig from '../../config/OAuthProviderConfig';

interface UnifiedLoyaltyPointsMintingProps {
  userId: string;
}

interface ProviderBalance {
  providerId: string;
  providerName: string;
  totalPoints: number;
  mintedPoints: number;
  availableToMint: number;
  currency: string;
  oauthConnected: boolean;
  tokenSymbol?: string;
}

const UnifiedLoyaltyPointsMinting: React.FC<UnifiedLoyaltyPointsMintingProps> = ({
  userId,
}) => {
  const navigation = useNavigation<any>();
  const [providers, setProviders] = useState<ProviderBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [minting, setMinting] = useState(false);

  useEffect(() => {
    loadProviders();
  }, [userId]);

  const loadProviders = async () => {
    try {
      setLoading(true);
      const loyaltyService = LoyaltyPointsService.getInstance();
      const oauthService = OAuthService.getInstance();
      
      // Get all loyalty points balances
      const balances = await loyaltyService.getAllLoyaltyPoints(userId);
      
      // Get OAuth users to check connections
      const oauthUsers = await oauthService.getAllOAuthUsers(userId);
      const connectedProviderIds = new Set(oauthUsers.map(u => u.provider));
      
      // Map balances to provider info - show all connected providers
      const providerList: ProviderBalance[] = balances
        .filter(balance => balance.oauthConnected)
        .map(balance => {
          // Get token symbol from minting service
          const tokenSymbols: Record<string, string> = {
            'united-airlines': 'UAL_MILES',
            'american-airlines': 'AAL_MILES',
            'delta': 'DAL_MILES',
            'southwest': 'LUV_MILES',
            'british-airways': 'BA_MILES',
            'lufthansa': 'LH_MILES',
            'air-france-klm': 'AF_MILES',
            'emirates': 'EK_MILES',
            'singapore-airlines': 'SQ_MILES',
            'qantas': 'QF_MILES',
            'tesco': 'TESCO_POINTS',
            'sainsburys': 'SAINSBURYS_POINTS',
            'asda': 'ASDA_POINTS',
            'morrisons': 'MORRISONS_POINTS',
            'waitrose': 'WAITROSE_POINTS',
          };
          
          return {
            providerId: balance.providerId,
            providerName: balance.providerName,
            totalPoints: balance.points,
            mintedPoints: balance.mintedPoints || 0,
            availableToMint: balance.availableToMint,
            currency: balance.currency || 'points',
            oauthConnected: balance.oauthConnected,
            tokenSymbol: tokenSymbols[balance.providerId],
          };
        });
      
      setProviders(providerList);
    } catch (error) {
      console.error('Error loading providers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProviderPress = (provider: ProviderBalance) => {
    // Navigate to landing page/market section for this provider's coin
    // The token symbol can be used to find the coin
    if (provider.tokenSymbol) {
      navigation.navigate('Home', {
        screen: 'Market',
        params: {
          searchQuery: provider.tokenSymbol,
        },
      });
    } else {
      // Fallback: navigate to market section
      navigation.navigate('Home', {
        screen: 'Market',
      });
    }
  };

  const handleMintAll = async () => {
    if (providers.length === 0) {
      Alert.alert('No Points', 'No points available to mint.');
      return;
    }

    const totalPoints = providers.reduce((sum, p) => sum + p.availableToMint, 0);
    if (totalPoints === 0) {
      Alert.alert('No Points', 'All points have already been minted.');
      return;
    }

    Alert.alert(
      'Mint All Points',
      `Mint ${totalPoints.toLocaleString()} points across ${providers.length} provider(s)?\n\nThis will mint all available points (1:1 ratio).`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mint',
          onPress: async () => {
            setMinting(true);
            try {
              const mintingService = LoyaltyPointsMintingService.getInstance();
              const oauthService = OAuthService.getInstance();
              const oauthUsers = await oauthService.getAllOAuthUsers(userId);
              
              let successCount = 0;
              let failCount = 0;
              const results: string[] = [];

              for (const provider of providers) {
                if (provider.availableToMint <= 0) continue;

                // Get OAuth provider for this loyalty provider
                let oauthProvider = oauthUsers.find(u => 
                  u.provider === 'google' || u.provider === 'apple'
                )?.provider || oauthUsers[0]?.provider;

                if (!oauthProvider) {
                  failCount++;
                  results.push(`${provider.providerName}: OAuth required`);
                  continue;
                }

                try {
                  const result = await mintingService.mintLoyaltyPoints({
                    userId,
                    providerId: provider.providerId,
                    points: provider.availableToMint,
                    oauthProvider,
                  });

                  if (result.success) {
                    successCount++;
                    results.push(
                      `${provider.providerName}: ✅ ${result.tokenAmount?.toFixed(4)} ${result.tokenSymbol}`
                    );
                  } else {
                    failCount++;
                    results.push(`${provider.providerName}: ❌ ${result.error || 'Failed'}`);
                  }
                } catch (error) {
                  failCount++;
                  results.push(
                    `${provider.providerName}: ❌ ${error instanceof Error ? error.message : 'Unknown error'}`
                  );
                }
              }

              // Reload providers
              await loadProviders();

              Alert.alert(
                'Minting Complete',
                `Success: ${successCount}\nFailed: ${failCount}\n\n${results.join('\n')}`,
                [{ text: 'OK' }]
              );
            } catch (error) {
              Alert.alert('Error', error instanceof Error ? error.message : 'Failed to mint points');
            } finally {
              setMinting(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00D4AA" />
        <Text style={styles.loadingText}>Loading providers...</Text>
      </View>
    );
  }

  if (providers.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="airplane-outline" size={64} color="#D1D5DB" />
        <Text style={styles.emptyTitle}>No Connected Providers</Text>
        <Text style={styles.emptySubtitle}>
          Connect OAuth providers with loyalty points to mint them as crypto tokens
        </Text>
      </View>
    );
  }

  const totalPointsToMint = providers.reduce((sum, p) => sum + p.availableToMint, 0);
  const totalMinted = providers.reduce((sum, p) => sum + p.mintedPoints, 0);
  const totalPoints = providers.reduce((sum, p) => sum + p.totalPoints, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Summary */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total Points</Text>
          <Text style={styles.summaryValue}>{totalPoints.toLocaleString()}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Minted</Text>
          <Text style={styles.summaryValueMinted}>{totalMinted.toLocaleString()}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Available to Mint</Text>
          <Text style={styles.summaryValueAvailable}>{totalPointsToMint.toLocaleString()}</Text>
        </View>
      </View>

      {/* Providers List */}
      <View style={styles.providersList}>
        {providers.map((provider) => {
          const providerConfig = OAuthProviderConfig.find(p => p.id === provider.providerId);
          
          return (
            <TouchableOpacity
              key={provider.providerId}
              style={styles.providerCard}
              onPress={() => handleProviderPress(provider)}
            >
              <View style={styles.providerHeader}>
                <View style={[styles.providerIcon, { backgroundColor: providerConfig?.color || '#6B7280' }]}>
                  <Ionicons 
                    name={providerConfig?.icon as any || 'airplane'} 
                    size={24} 
                    color="#FFFFFF" 
                  />
                </View>
                <View style={styles.providerInfo}>
                  <Text style={styles.providerName}>{provider.providerName}</Text>
                  <Text style={styles.providerHoldings}>
                    {provider.availableToMint.toLocaleString()} {provider.currency} available
                  </Text>
                  {provider.mintedPoints > 0 && (
                    <Text style={styles.providerMinted}>
                      {provider.mintedPoints.toLocaleString()} already minted
                    </Text>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Mint Button */}
      <TouchableOpacity
        style={[styles.mintButton, (minting || totalPointsToMint === 0) && styles.mintButtonDisabled]}
        onPress={handleMintAll}
        disabled={minting || totalPointsToMint === 0}
      >
        {minting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <Ionicons name="flash" size={24} color="#FFFFFF" />
            <View style={styles.mintButtonTextContainer}>
              <Text style={styles.mintButtonText}>Mint</Text>
              <Text style={styles.mintButtonSubtext}>
                {totalPointsToMint.toLocaleString()} points (1:1 ratio)
              </Text>
            </View>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  summaryContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  summaryValueMinted: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10B981',
  },
  summaryValueAvailable: {
    fontSize: 18,
    fontWeight: '700',
    color: '#00D4AA',
  },
  providersList: {
    marginBottom: 16,
  },
  providerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  providerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  providerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  providerHoldings: {
    fontSize: 14,
    color: '#00D4AA',
    fontWeight: '500',
  },
  providerMinted: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  mintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00D4AA',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#00D4AA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  mintButtonDisabled: {
    opacity: 0.5,
    backgroundColor: '#9CA3AF',
  },
  mintButtonTextContainer: {
    marginLeft: 12,
    alignItems: 'center',
  },
  mintButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mintButtonSubtext: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.9,
    marginTop: 2,
  },
});

export default UnifiedLoyaltyPointsMinting;

