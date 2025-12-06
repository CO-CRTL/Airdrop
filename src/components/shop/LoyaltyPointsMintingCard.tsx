/**
 * LoyaltyPointsMintingCard
 * Allows users to mint proof/claim data to publicly show loyalty points balance
 * Note: We cannot mint the actual points themselves - we mint verifiable proof/claim data
 * Requires OAuth verification to prove identity ownership
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LoyaltyPointsService from '../../services/LoyaltyPointsService';
import LoyaltyPointsMintingService from '../../services/LoyaltyPointsMintingService';
import OAuthService from '../../services/OAuthService';

interface LoyaltyPointsMintingCardProps {
  userId: string;
  providerId: string;
  providerName: string;
}

const LoyaltyPointsMintingCard: React.FC<LoyaltyPointsMintingCardProps> = ({
  userId,
  providerId,
  providerName,
}) => {
  const [balance, setBalance] = useState<number>(0);
  const [mintable, setMintable] = useState<{ available: number; canMint: boolean; oauthRequired?: string } | null>(null);
  const [minting, setMinting] = useState(false);

  useEffect(() => {
    loadBalance();
    loadMintable();
  }, [userId, providerId]);

  const loadBalance = async () => {
    try {
      const loyaltyService = LoyaltyPointsService.getInstance();
      const pointsBalance = await loyaltyService.getLoyaltyPointsBalance(userId, providerId);
      setBalance(pointsBalance?.points || 0);
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const loadMintable = async () => {
    try {
      const mintingService = LoyaltyPointsMintingService.getInstance();
      const mintableInfo = await mintingService.getMintablePoints(userId, providerId);
      setMintable(mintableInfo);
    } catch (error) {
      console.error('Error loading mintable points:', error);
    }
  };

  const handleMint = async () => {
    if (!mintable?.canMint) {
      Alert.alert(
        'Cannot Mint Proof',
        mintable?.oauthRequired
          ? `Please connect ${mintable.oauthRequired} OAuth first to prove identity ownership.`
          : 'No points available to create proof for.'
      );
      return;
    }

    if (balance <= 0) {
      Alert.alert('No Points', 'You need to have points to create a proof.');
      return;
    }

    // Get OAuth provider
    const oauthService = OAuthService.getInstance();
    const oauthUsers = await oauthService.getAllOAuthUsers(userId);
    const oauthProvider = mintable.oauthRequired || oauthUsers[0]?.provider;

    if (!oauthProvider) {
      Alert.alert('OAuth Required', 'Please connect an OAuth provider first.');
      return;
    }

    setMinting(true);

    try {
      const mintingService = LoyaltyPointsMintingService.getInstance();
      const result = await mintingService.mintLoyaltyPoints({
        userId,
        providerId,
        oauthProvider,
      });

      if (result.success) {
        Alert.alert(
          'Proof Minted Successfully!',
          `Created verifiable proof for ${result.balanceSnapshot?.toLocaleString()} ${providerName} points.\n\nTransaction: ${result.txHash?.slice(0, 16)}...\n\nNote: This proof shows your points balance at the time of minting. The actual points remain with ${providerName}.`
        );
        await loadBalance();
        await loadMintable();
      } else {
        Alert.alert('Minting Failed', result.error || 'Unknown error occurred.');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to mint proof');
    } finally {
      setMinting(false);
    }
  };

  if (!mintable) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#00D4AA" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="airplane" size={24} color="#00D4AA" />
        <Text style={styles.title}>{providerName} Points</Text>
      </View>

      <View style={styles.balanceContainer}>
        <Text style={styles.balanceLabel}>Available Points</Text>
        <Text style={styles.balanceValue}>{balance.toLocaleString()}</Text>
      </View>

      {!mintable.canMint && (
        <View style={styles.warningContainer}>
          <Ionicons name="warning" size={20} color="#FF8C00" />
          <Text style={styles.warningText}>
            {mintable.oauthRequired
              ? `Connect ${mintable.oauthRequired} OAuth to mint proof`
              : 'No points available to create proof for'}
          </Text>
        </View>
      )}

      {mintable.canMint && (
        <View style={styles.mintContainer}>
          <View style={styles.infoContainer}>
            <Ionicons name="information-circle" size={20} color="#00D4AA" />
            <Text style={styles.infoText}>
              Mint proof/claim data to publicly verify your {balance.toLocaleString()} points balance
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.mintButton, minting && styles.mintButtonDisabled]}
            onPress={handleMint}
            disabled={minting}
          >
              {minting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
                  <Text style={styles.mintButtonText}>Mint</Text>
                </>
              )}
          </TouchableOpacity>
          <Text style={styles.mintHint}>
            This creates a verifiable on-chain proof of your points balance. The actual points remain with {providerName}.
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    color: '#1A1A1A',
  },
  balanceContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00D4AA',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 14,
    color: '#FF8C00',
    marginLeft: 8,
    flex: 1,
  },
  mintContainer: {
    marginTop: 8,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 13,
    color: '#2E7D32',
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
  mintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00D4AA',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  mintButtonDisabled: {
    opacity: 0.6,
  },
  mintButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 6,
  },
  mintHint: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
});

export default LoyaltyPointsMintingCard;

