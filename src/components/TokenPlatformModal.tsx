import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TokenRoutingService, { TokenRoute, TokenPlatform } from '../services/TokenRoutingService';

interface TokenPlatformModalProps {
  visible: boolean;
  onClose: () => void;
  tokenSymbol: string;
}

const TokenPlatformModal: React.FC<TokenPlatformModalProps> = ({
  visible,
  onClose,
  tokenSymbol
}) => {
  const [tokenRoute, setTokenRoute] = useState<TokenRoute | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlatform, setSelectedPlatform] = useState<TokenPlatform | null>(null);
  const [showWarnings, setShowWarnings] = useState(false);
  const routingService = TokenRoutingService.getInstance();

  useEffect(() => {
    if (visible && tokenSymbol) {
      loadTokenRoute();
    }
  }, [visible, tokenSymbol]);

  const loadTokenRoute = async () => {
    try {
      setLoading(true);
      setError(null);
      const route = await routingService.getTokenRoute(tokenSymbol);
      setTokenRoute(route);
      setSelectedPlatform(route.recommendedPlatform);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load token information');
    } finally {
      setLoading(false);
    }
  };

  const handlePlatformSelect = (platform: TokenPlatform) => {
    setSelectedPlatform(platform);
    setShowWarnings(true);
  };

  const handleProceed = async () => {
    if (!selectedPlatform) return;

    try {
      // Show final warning
      Alert.alert(
        'Out-of-Platform Warning',
        'You are about to be redirected to an external platform. We have no control over external platforms and cannot provide support for transactions made there. Do you want to continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            style: 'destructive',
            onPress: () => openExternalPlatform()
          }
        ]
      );
    } catch (err) {
      Alert.alert('Error', 'Failed to open external platform');
    }
  };

  const openExternalPlatform = async () => {
    if (!selectedPlatform) return;

    try {
      const canOpen = await Linking.canOpenURL(selectedPlatform.url);
      if (canOpen) {
        await Linking.openURL(selectedPlatform.url);
        onClose();
      } else {
        Alert.alert('Error', 'Cannot open external platform');
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to open external platform');
    }
  };

  const handleClose = () => {
    setTokenRoute(null);
    setSelectedPlatform(null);
    setShowWarnings(false);
    setError(null);
    onClose();
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'coinbase':
        return 'logo-bitcoin';
      case 'wanchain':
        return 'link';
      case 'dexhunter':
        return 'swap-horizontal';
      default:
        return 'help-circle';
    }
  };

  const getPlatformColor = (platform: string) => {
    switch (platform) {
      case 'coinbase':
        return '#0052FF';
      case 'wanchain':
        return '#1366D1';
      case 'dexhunter':
        return '#10B981';
      default:
        return '#6B7280';
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low':
        return '#10B981';
      case 'medium':
        return '#F59E0B';
      case 'high':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const renderPlatformCard = (platform: TokenPlatform) => {
    const isSelected = selectedPlatform?.platform === platform.platform;
    const platformColor = getPlatformColor(platform.platform);
    const riskColor = getRiskColor(platform.riskLevel);

    return (
      <TouchableOpacity
        key={platform.platform}
        style={[
          styles.platformCard,
          isSelected && styles.selectedPlatformCard,
          { borderColor: isSelected ? platformColor : '#374151' }
        ]}
        onPress={() => handlePlatformSelect(platform)}
      >
        <View style={styles.platformHeader}>
          <View style={styles.platformInfo}>
            <Ionicons 
              name={getPlatformIcon(platform.platform)} 
              size={24} 
              color={platformColor} 
            />
            <View style={styles.platformDetails}>
              <Text style={styles.platformName}>{platform.name}</Text>
              <Text style={styles.platformDescription}>{platform.description}</Text>
            </View>
          </View>
          <View style={styles.platformBadges}>
            <View style={[styles.riskBadge, { backgroundColor: riskColor }]}>
              <Text style={styles.riskText}>{platform.riskLevel.toUpperCase()}</Text>
            </View>
            {platform.supported && (
              <View style={styles.supportedBadge}>
                <Text style={styles.supportedText}>SUPPORTED</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.platformWarnings}>
          {platform.warnings.map((warning, index) => (
            <Text key={index} style={styles.warningText}>
              • {warning}
            </Text>
          ))}
        </View>
      </TouchableOpacity>
    );
  };

  const renderWarnings = () => {
    if (!tokenRoute) return null;

    return (
      <View style={styles.warningsContainer}>
        <Text style={styles.warningsTitle}>⚠️ Important Warnings</Text>
        {tokenRoute.warnings.map((warning, index) => (
          <Text key={index} style={styles.warningText}>
            {warning}
          </Text>
        ))}
      </View>
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading token information...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={24} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }

    if (!tokenRoute) return null;

    return (
      <View style={styles.content}>
        <View style={styles.tokenHeader}>
          <Text style={styles.tokenSymbol}>{tokenRoute.tokenSymbol}</Text>
          <Text style={styles.tokenName}>{tokenRoute.tokenName}</Text>
        </View>

        {renderWarnings()}

        <View style={styles.platformsContainer}>
          <Text style={styles.platformsTitle}>Available Platforms:</Text>
          {tokenRoute.platforms.map(renderPlatformCard)}
        </View>

        {selectedPlatform && (
          <View style={styles.selectedPlatformInfo}>
            <Text style={styles.selectedTitle}>Selected Platform:</Text>
            <Text style={styles.selectedPlatformName}>{selectedPlatform.name}</Text>
            <Text style={styles.selectedDescription}>{selectedPlatform.description}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Token Platform Selection</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView}>
          {renderContent()}
        </ScrollView>

        {selectedPlatform && (
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.proceedButton}
              onPress={handleProceed}
              disabled={loading}
            >
              <Ionicons name="external-link" size={20} color="#FFFFFF" />
              <Text style={styles.proceedButtonText}>
                Continue to {selectedPlatform.name}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    color: '#9CA3AF',
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 8,
    margin: 20,
  },
  errorText: {
    color: '#EF4444',
    marginLeft: 8,
    flex: 1,
  },
  tokenHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  tokenSymbol: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
  },
  tokenName: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 4,
  },
  warningsContainer: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
  },
  warningsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400E',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#92400E',
    marginBottom: 4,
    lineHeight: 18,
  },
  platformsContainer: {
    marginBottom: 20,
  },
  platformsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  platformCard: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#374151',
  },
  selectedPlatformCard: {
    borderWidth: 2,
  },
  platformHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  platformInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  platformDetails: {
    marginLeft: 12,
    flex: 1,
  },
  platformName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  platformDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 2,
  },
  platformBadges: {
    alignItems: 'flex-end',
  },
  riskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 4,
  },
  riskText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  supportedBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  supportedText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  platformWarnings: {
    marginTop: 8,
  },
  selectedPlatformInfo: {
    backgroundColor: '#1F2937',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  selectedTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
    marginBottom: 8,
  },
  selectedPlatformName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  selectedDescription: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  proceedButton: {
    backgroundColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  proceedButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default TokenPlatformModal;
