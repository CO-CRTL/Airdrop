import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CardanoNativeAsset } from '../../services/BlockfrostService';

interface ClaimingProcessProps {
  claimingMode: 'native' | 'co' | null;
  claimingStep: 'select' | 'confirm' | 'payment' | 'complete';
  selectedClaimTokens: {[key: string]: boolean};
  onTokenToggle: (tokenId: string) => void;
  onStepChange: (step: 'select' | 'confirm' | 'payment' | 'complete') => void;
  onClaimingComplete: () => void;
  userNativeAssets: CardanoNativeAsset[];
  blockfrostLoading: boolean;
  totalAdaRequired: number;
  claimingAddress: string;
  claimingLoading: boolean;
}

const ClaimingProcess: React.FC<ClaimingProcessProps> = ({
  claimingMode,
  claimingStep,
  selectedClaimTokens,
  onTokenToggle,
  onStepChange,
  onClaimingComplete,
  userNativeAssets,
  blockfrostLoading,
  totalAdaRequired,
  claimingAddress,
  claimingLoading,
}) => {
  const [serviceFee] = useState<number>(1.0);
  const [onChainFee] = useState<number>(0.17);
  const [eutxoRequirement] = useState<number>(1.0);

  const getClaimableNativeAssets = (): CardanoNativeAsset[] => {
    return userNativeAssets.filter(asset => 
      parseFloat(asset.quantity) > 0 && 
      asset.unit !== 'lovelace' &&
      (!asset.name || (!asset.name.includes('ADA') && !asset.name.includes('₳')))
    );
  };

  const formatTokenAmount = (amount: string): string => {
    const numAmount = parseFloat(amount);
    if (numAmount >= 1000000) {
      return (numAmount / 1000000).toFixed(2) + 'M';
    } else if (numAmount >= 1000) {
      return (numAmount / 1000).toFixed(2) + 'K';
    }
    return numAmount.toString();
  };

  const handleProceedToPayment = () => {
    const selectedTokens = Object.keys(selectedClaimTokens).filter(
      tokenId => selectedClaimTokens[tokenId]
    );
    
    if (selectedTokens.length === 0) {
      Alert.alert('No Tokens Selected', 'Please select at least one token to claim.');
      return;
    }

    onStepChange('payment');
  };

  const handleClaimingComplete = () => {
    onClaimingComplete();
    onStepChange('complete');
  };

  const resetClaimingProcess = () => {
    onStepChange('select');
  };

  if (claimingStep === 'select') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>
          {claimingMode === 'native' ? 'Claim Native Tokens (CNAs)' : 'Claim CO Tokens'}
        </Text>

        {claimingMode === 'native' && (
          <>
            <View style={styles.selectionContainer}>
              <Text style={styles.selectionTitle}>Select CNAs to Claim</Text>
              {blockfrostLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#3154A5" />
                  <Text style={styles.loadingText}>Loading your Cardano native assets...</Text>
                </View>
              ) : (
                <ScrollView style={styles.tokenListContainer} showsVerticalScrollIndicator={false}>
                  {getClaimableNativeAssets().length > 0 ? (
                    getClaimableNativeAssets().map((token) => (
                      <TouchableOpacity
                        key={token.unit}
                        style={styles.claimTokenRow}
                        onPress={() => onTokenToggle(token.unit)}
                      >
                        <View style={styles.claimTokenLeft}>
                          <View style={[styles.claimTokenIcon, { backgroundColor: '#3154A520' }]}>
                            {token.image && token.image.startsWith('http') ? (
                              <Image 
                                source={{ uri: token.image }} 
                                style={styles.claimTokenIconImage}
                              />
                            ) : (
                              <Ionicons name="diamond-outline" size={24} color="#3154A5" />
                            )}
                          </View>
                          <View style={styles.claimTokenInfo}>
                            <Text style={styles.claimTokenAmount}>{formatTokenAmount(token.quantity)}</Text>
                            <Text style={styles.claimTokenSymbol}>
                              {token.metadata?.ticker || token.asset_name || token.name || 'Unknown'}
                            </Text>
                          </View>
                        </View>
                        <View style={[
                          styles.claimTokenCheckbox, 
                          selectedClaimTokens[token.unit] && styles.claimTokenCheckboxSelected
                        ]}>
                          {selectedClaimTokens[token.unit] && (
                            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                          )}
                        </View>
                      </TouchableOpacity>
                    ))
                  ) : (
                    <View style={styles.emptyAssetsContainer}>
                      <Ionicons name="diamond-outline" size={48} color="#6B7280" />
                      <Text style={styles.emptyAssetsTitle}>No Native Assets Found</Text>
                      <Text style={styles.emptyAssetsDescription}>
                        You don't have any Cardano native assets to claim. Connect a wallet with native assets or earn them through Circle of Trust.
                      </Text>
                    </View>
                  )}
                </ScrollView>
              )}
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.confirmButton}
                onPress={handleProceedToPayment}
                disabled={blockfrostLoading || Object.values(selectedClaimTokens).every(selected => !selected)}
              >
                <Text style={styles.confirmButtonText}>Proceed to Payment</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    );
  }

  if (claimingStep === 'confirm') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>
          {claimingMode === 'native' ? 'Claim Native Tokens (CNAs)' : 'Claim CO Tokens'}
        </Text>

        <View style={styles.confirmContainer}>
          <Text style={styles.confirmDescription}>
            You are about to claim the selected tokens. This will require a payment of {totalAdaRequired.toFixed(2)} ADA to cover service fees and transaction costs.
          </Text>

          <View style={styles.selectedTokensContainer}>
            <Text style={styles.selectedTokensTitle}>Selected Tokens:</Text>
            {Object.entries(selectedClaimTokens)
              .filter(([_, selected]) => selected)
              .map(([tokenUnit, _]) => {
                const token = getClaimableNativeAssets().find(t => t.unit === tokenUnit);
                return token ? (
                  <View key={tokenUnit} style={styles.selectedTokenItem}>
                    <Text style={styles.selectedTokenSymbol}>
                      {token.metadata?.ticker || token.asset_name || token.name || 'Unknown'}
                    </Text>
                    <Text style={styles.selectedTokenAmount}>{formatTokenAmount(token.quantity)}</Text>
                  </View>
                ) : null;
              })}
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => onStepChange('select')}
            >
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.proceedButton}
              onPress={handleProceedToPayment}
            >
              <Text style={styles.proceedButtonText}>Proceed to Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  if (claimingStep === 'complete') {
    return (
      <View style={styles.container}>
        <View style={styles.completeContainer}>
          <View style={styles.completeIcon}>
            <Ionicons name="checkmark-circle" size={64} color="#10B981" />
          </View>
          <Text style={styles.completeTitle}>Claim Submitted!</Text>
          <Text style={styles.completeDescription}>
            Your claim has been submitted and is being processed. You will receive your tokens once the payment is confirmed on-chain.
          </Text>
          <TouchableOpacity 
            style={styles.newClaimButton}
            onPress={resetClaimingProcess}
          >
            <Text style={styles.newClaimButtonText}>Start New Claim</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 20,
  },
  selectionContainer: {
    flex: 1,
  },
  selectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 12,
  },
  tokenListContainer: {
    maxHeight: 300,
  },
  claimTokenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  claimTokenLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  claimTokenIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  claimTokenIconImage: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  claimTokenInfo: {
    flex: 1,
  },
  claimTokenAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  claimTokenSymbol: {
    fontSize: 14,
    color: '#6B7280',
  },
  claimTokenCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimTokenCheckboxSelected: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  emptyAssetsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyAssetsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyAssetsDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  confirmContainer: {
    flex: 1,
  },
  confirmDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  selectedTokensContainer: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  selectedTokensTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  selectedTokenItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  selectedTokenSymbol: {
    fontSize: 14,
    color: '#333333',
  },
  selectedTokenAmount: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3154A5',
  },
  backButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  proceedButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  proceedButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  completeContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  completeIcon: {
    marginBottom: 16,
  },
  completeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  completeDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  newClaimButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  newClaimButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default ClaimingProcess;


