import React from 'react';
import { Modal, View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Alert, Linking, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BadgeMintRedirectService from '../../services/BadgeMintRedirectService';
import { Badge } from '../../services/BadgesService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface BadgeMintModalProps {
  visible: boolean;
  onClose: () => void;
  badge: Badge | null;
}

const BadgeMintModal: React.FC<BadgeMintModalProps> = ({ visible, onClose, badge }) => {
  const { user } = useAuth();
  const [minting, setMinting] = React.useState(false);
  const [selectedChain, setSelectedChain] = React.useState<'cardano' | 'ergo' | null>(null);
  const [mintResult, setMintResult] = React.useState<{ success: boolean; txHash?: string; error?: string } | null>(null);

  const walletAddress = user?.walletAddress;

  const handleMint = async (chain: 'cardano' | 'ergo') => {
    if (!badge || !walletAddress) {
      Alert.alert('Error', 'Wallet address required for minting');
      return;
    }

    setMinting(true);
    setSelectedChain(chain);
    setMintResult(null);

    try {
      let result;
      if (chain === 'cardano') {
        result = await BadgeMintRedirectService.mintOnCardano({
          badge,
          recipientAddress: walletAddress,
        });
      } else {
        result = await BadgeMintRedirectService.mintOnErgo({
          badge,
          recipientAddress: walletAddress,
        });
      }

      setMintResult(result);

      if (result.success) {
        Alert.alert(
          'Success!',
          `Badge minted successfully!\nTransaction: ${result.transactionHash?.slice(0, 16)}...`,
          [{ text: 'OK', onPress: onClose }]
        );
      } else {
        Alert.alert('Minting Failed', result.error || 'Unknown error');
      }
    } catch (error) {
      setMintResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      Alert.alert('Error', 'Failed to mint badge');
    } finally {
      setMinting(false);
    }
  };

  const handleRedirectMint = (platform: 'nmkr' | 'snekx') => {
    if (!badge) return;
    
    const platformName = badge.meta?.platform || badge.kind;
    const url = platform === 'nmkr'
      ? BadgeMintRedirectService.buildNmkrUrl({
          title: badge.meta?.title || badge.id,
          description: badge.meta?.description,
          image: badge.meta?.imageUrl,
          platform: platformName,
        })
      : BadgeMintRedirectService.buildSnekxUrl({
          title: badge.meta?.title || badge.id,
          image: badge.meta?.imageUrl,
          platform: platformName,
        });

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank');
    } else {
      Linking.openURL(url);
    }
  };

  if (!badge) return null;

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Mint Badge</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#111827" />
            </TouchableOpacity>
          </View>

          <View style={styles.badgePreview}>
            <Text style={styles.badgeTitle}>{badge.meta?.title || badge.id}</Text>
            {badge.meta?.description && (
              <Text style={styles.badgeDesc}>{badge.meta.description}</Text>
            )}
            {badge.meta?.verifiedBy && badge.meta.verifiedBy.length > 0 && (
              <View style={styles.verifiedRow}>
                <Text style={styles.verifiedLabel}>Verified by:</Text>
                {badge.meta.verifiedBy.map(p => (
                  <View key={p} style={styles.verifiedBadge}>
                    <Text style={styles.verifiedText}>{p.toUpperCase()}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Disclaimer */}
          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerText}>
              ⚠️ You are responsible for compliance with platform terms. Do not use official logos.
            </Text>
          </View>

          {/* Direct Minting Options */}
          <View style={styles.mintSection}>
            <Text style={styles.sectionTitle}>Direct On-Chain Minting</Text>
            
            {/* Cardano via NMKR API */}
            <TouchableOpacity
              style={[styles.mintButton, styles.cardanoButton]}
              onPress={() => handleMint('cardano')}
              disabled={minting || !walletAddress}
            >
              {minting && selectedChain === 'cardano' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="logo-bitcoin" size={20} color="#fff" />
                  <Text style={styles.mintButtonText}>Mint on Cardano (NMKR)</Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={styles.mintSubtext}>Generates fees for treasury, locks ADA</Text>

            {/* ERGO (0 fees) */}
            <TouchableOpacity
              style={[styles.mintButton, styles.ergoButton]}
              onPress={() => handleMint('ergo')}
              disabled={minting || !walletAddress}
            >
              {minting && selectedChain === 'ergo' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="diamond-outline" size={20} color="#fff" />
                  <Text style={styles.mintButtonText}>Mint on ERGO (0 fees)</Text>
                </>
              )}
            </TouchableOpacity>
            <Text style={styles.mintSubtext}>0 fees, separate policy ID</Text>
          </View>

          {/* Redirect Options */}
          <View style={styles.mintSection}>
            <Text style={styles.sectionTitle}>Or Mint via Platform</Text>
            <TouchableOpacity
              style={[styles.mintButton, styles.redirectButton]}
              onPress={() => handleRedirectMint('nmkr')}
            >
              <Text style={styles.mintButtonText}>Open NMKR Studio</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.mintButton, styles.redirectButton]}
              onPress={() => handleRedirectMint('snekx')}
            >
              <Text style={styles.mintButtonText}>Open SNEKX</Text>
            </TouchableOpacity>
          </View>

          {mintResult && mintResult.success && mintResult.txHash && (
            <View style={styles.resultBox}>
              <Text style={styles.resultText}>✅ Transaction: {mintResult.txHash.slice(0, 20)}...</Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  container: { backgroundColor: '#fff', borderRadius: 16, width: '90%', maxWidth: 400, padding: 20, maxHeight: '85%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  badgePreview: { marginBottom: 16, padding: 12, backgroundColor: '#F9FAFB', borderRadius: 8 },
  badgeTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4 },
  badgeDesc: { fontSize: 14, color: '#6B7280', marginBottom: 8 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  verifiedLabel: { fontSize: 12, color: '#6B7280' },
  verifiedBadge: { backgroundColor: '#E0E7FF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  verifiedText: { fontSize: 11, fontWeight: '600', color: '#3730A3' },
  disclaimer: { marginBottom: 16, padding: 12, backgroundColor: '#FEF3C7', borderRadius: 8 },
  disclaimerText: { fontSize: 11, color: '#92400E' },
  mintSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12 },
  mintButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 8, marginBottom: 8 },
  cardanoButton: { backgroundColor: '#0033AD' },
  ergoButton: { backgroundColor: '#FF6B35' },
  redirectButton: { backgroundColor: '#E5E7EB' },
  mintButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  mintSubtext: { fontSize: 11, color: '#6B7280', marginBottom: 12, textAlign: 'center' },
  resultBox: { marginTop: 12, padding: 12, backgroundColor: '#D1FAE5', borderRadius: 8 },
  resultText: { fontSize: 12, color: '#065F46', fontWeight: '600' },
});

export default BadgeMintModal;

