/**
 * QR Referral Generator Component
 * Anyone can add themselves easily with generating a QR in the wallet
 * Google, Discord, and Pinterest are the main options
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import QRReferralService from '../../services/QRReferralService';

interface QRReferralGeneratorProps {
  visible: boolean;
  onClose: () => void;
  walletAddress?: string;
}

const QRReferralGenerator: React.FC<QRReferralGeneratorProps> = ({
  visible,
  onClose,
  walletAddress,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [selectedProvider, setSelectedProvider] = useState<'google' | 'discord' | 'pinterest' | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const qrService = QRReferralService.getInstance();

  const handleGenerateQR = async (provider: 'google' | 'discord' | 'pinterest') => {
    if (!user?.userId) {
      Alert.alert('Error', 'You must be logged in to generate a referral QR code');
      return;
    }

    try {
      setLoading(true);
      setSelectedProvider(provider);
      
      const result = await qrService.generateQRCode(
        user.userId,
        provider,
        walletAddress
      );

      setQrCodeUrl(result.qrCodeUrl);
      Alert.alert('Success', `QR code generated for ${provider}! Share it to earn referrals.`);
    } catch (error) {
      console.error('Error generating QR code:', error);
      Alert.alert('Error', 'Failed to generate QR code');
    } finally {
      setLoading(false);
    }
  };

  const providers = [
    { id: 'google' as const, name: 'Google', icon: 'logo-google', color: '#4285F4' },
    { id: 'discord' as const, name: 'Discord', icon: 'logo-discord', color: '#5865F2' },
    { id: 'pinterest' as const, name: 'Pinterest', icon: 'logo-pinterest', color: '#E60023' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Generate QR Referral Code</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Generate a QR code for Google, Discord, or Pinterest. Anyone signing up with your QR gets you referrals.
          </Text>

          {/* Provider Selection */}
          <View style={styles.providersContainer}>
            {providers.map((provider) => (
              <TouchableOpacity
                key={provider.id}
                style={[
                  styles.providerButton,
                  { backgroundColor: provider.color },
                  selectedProvider === provider.id && styles.providerButtonSelected,
                ]}
                onPress={() => handleGenerateQR(provider.id)}
                disabled={loading}
              >
                {loading && selectedProvider === provider.id ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name={provider.icon as any} size={24} color="#FFFFFF" />
                    <Text style={styles.providerButtonText}>{provider.name}</Text>
                  </>
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* QR Code Display */}
          {qrCodeUrl && selectedProvider && (
            <View style={styles.qrContainer}>
              <Text style={[styles.qrTitle, { color: theme.colors.text }]}>
                Your {providers.find(p => p.id === selectedProvider)?.name} Referral QR
              </Text>
              <Image source={{ uri: qrCodeUrl }} style={styles.qrImage} />
              <Text style={[styles.qrNote, { color: theme.colors.textSecondary }]}>
                Share this QR code. Anyone who signs up with {providers.find(p => p.id === selectedProvider)?.name} using this QR will count as your referral.
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: theme.colors.primary }]}
            onPress={onClose}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 24,
    lineHeight: 20,
  },
  providersContainer: {
    gap: 12,
    marginBottom: 24,
  },
  providerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  providerButtonSelected: {
    opacity: 0.8,
  },
  providerButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
  },
  qrTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  qrImage: {
    width: 250,
    height: 250,
    borderRadius: 8,
    marginBottom: 12,
  },
  qrNote: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  closeButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default QRReferralGenerator;




