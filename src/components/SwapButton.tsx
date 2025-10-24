import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ComprehensiveSwapService, { SwapOption } from '../services/ComprehensiveSwapService';

interface SwapButtonProps {
  tokenSymbol: string;
  tokenName?: string;
  variant?: 'small' | 'medium' | 'large';
  onSwapComplete?: (provider: string, transaction: any) => void;
}

const SwapButton: React.FC<SwapButtonProps> = ({
  tokenSymbol,
  tokenName,
  variant = 'medium',
  onSwapComplete
}) => {
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [swapOptions, setSwapOptions] = useState<SwapOption[]>([]);
  const [loading, setLoading] = useState(false);

  const swapService = ComprehensiveSwapService;

  const handleSwapPress = async () => {
    setLoading(true);
    try {
      const options = swapService.getPrioritizedSwapOptions(
        tokenSymbol,
        Platform.OS === 'web' ? 'web' : 'mobile'
      );
      setSwapOptions(options);
      setShowSwapModal(true);
    } catch (error) {
      console.error('Error loading swap options:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProviderSelect = (option: SwapOption) => {
    setShowSwapModal(false);
    
    // Handle different provider types
    switch (option.provider.type) {
      case 'embedded':
        // Open embedded interface (DEXHunter)
        if (option.provider.id === 'dexhunter') {
          // This would open the DEXHunter embedded interface
          console.log('Opening DEXHunter embedded interface');
        }
        break;
      case 'redirect':
        // Open in browser
        if (option.provider.url) {
          // Use Linking.openURL(option.provider.url)
          console.log('Opening', option.provider.url);
        }
        break;
      case 'deep_link':
        // Open mobile app
        if (option.provider.url) {
          // Use deep linking
          console.log('Deep linking to', option.provider.url);
        }
        break;
      case 'oauth':
        // Handle OAuth flow
        console.log('Initiating OAuth for', option.provider.name);
        break;
    }

    onSwapComplete?.(option.provider.id, { token: tokenSymbol, provider: option.provider.name });
  };

  const getButtonStyle = () => {
    switch (variant) {
      case 'small':
        return styles.smallButton;
      case 'large':
        return styles.largeButton;
      default:
        return styles.mediumButton;
    }
  };

  const getButtonTextStyle = () => {
    switch (variant) {
      case 'small':
        return styles.smallButtonText;
      case 'large':
        return styles.largeButtonText;
      default:
        return styles.mediumButtonText;
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low': return '#10B981';
      case 'medium': return '#F59E0B';
      case 'high': return '#EF4444';
      default: return '#6B7280';
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.swapButton, getButtonStyle()]}
        onPress={handleSwapPress}
        disabled={loading}
      >
        <Ionicons name="swap-horizontal" size={variant === 'small' ? 14 : 16} color="#3154A5" />
        <Text style={[styles.swapButtonText, getButtonTextStyle()]}>
          {loading ? 'Loading...' : 'Swap'}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={showSwapModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSwapModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Ionicons name="swap-horizontal" size={24} color="#3154A5" />
                <Text style={styles.modalTitle}>
                  Swap {tokenSymbol}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowSwapModal(false)}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView style={styles.modalContent}>
              <Text style={styles.modalSubtitle}>
                Choose your preferred exchange for {tokenName || tokenSymbol}
              </Text>

              {swapOptions.map((option, index) => (
                <TouchableOpacity
                  key={`${option.provider.id}-${index}`}
                  style={styles.optionCard}
                  onPress={() => handleProviderSelect(option)}
                >
                  <View style={styles.optionHeader}>
                    <View style={styles.providerIcon}>
                      <Ionicons name={option.provider.icon as any} size={24} color="#3154A5" />
                    </View>
                    <View style={styles.optionInfo}>
                      <Text style={styles.providerName}>{option.provider.name}</Text>
                      <Text style={styles.providerDescription}>{option.provider.description}</Text>
                    </View>
                    <View style={styles.optionBadge}>
                      <Text style={styles.feeText}>{option.estimatedFees}</Text>
                    </View>
                  </View>

                  <View style={styles.optionDetails}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Time:</Text>
                      <Text style={styles.detailValue}>{option.timeEstimate}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Risk:</Text>
                      <Text style={[styles.detailValue, { color: getRiskColor(option.riskLevel) }]}>
                        {option.riskLevel.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Type:</Text>
                      <Text style={styles.detailValue}>{option.provider.type.toUpperCase()}</Text>
                    </View>
                  </View>

                  <View style={styles.featuresContainer}>
                    {option.provider.features.slice(0, 3).map((feature, idx) => (
                      <View key={idx} style={styles.featureTag}>
                        <Text style={styles.featureText}>{feature}</Text>
                      </View>
                    ))}
                  </View>

                  {!option.provider.available && (
                    <View style={styles.unavailableOverlay}>
                      <Text style={styles.unavailableText}>
                        {Platform.OS === 'ios' ? 'iOS Not Available' : 'Mobile Not Available'}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}

              {swapOptions.length === 0 && (
                <View style={styles.noOptionsContainer}>
                  <Ionicons name="swap-horizontal-outline" size={48} color="#6B7280" />
                  <Text style={styles.noOptionsText}>
                    No swap options available for {tokenSymbol}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  swapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  mediumButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  largeButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  swapButtonText: {
    marginLeft: 6,
    fontWeight: '600',
    color: '#3154A5',
  },
  smallButtonText: {
    fontSize: 12,
  },
  mediumButtonText: {
    fontSize: 14,
  },
  largeButtonText: {
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  optionCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    position: 'relative',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  providerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  optionInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  providerDescription: {
    fontSize: 12,
    color: '#6B7280',
  },
  optionBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  feeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  optionDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  featureTag: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  featureText: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
  unavailableOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  unavailableText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '600',
  },
  noOptionsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noOptionsText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
    textAlign: 'center',
  },
});

export default SwapButton;

