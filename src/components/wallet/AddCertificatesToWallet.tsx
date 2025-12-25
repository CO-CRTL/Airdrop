/**
 * Add Certificates to Wallet Component
 * Allows adding all certificates to the wallet
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import CertificateNFTService from '../../services/CertificateNFTService';
import WalletOptInVotingService from '../../services/WalletOptInVotingService';
import LeaderCertificateMintingService from '../../services/LeaderCertificateMintingService';

interface AddCertificatesToWalletProps {
  visible: boolean;
  onClose: () => void;
  walletAddress: string;
}

const AddCertificatesToWallet: React.FC<AddCertificatesToWalletProps> = ({
  visible,
  onClose,
  walletAddress,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [availableCertificates, setAvailableCertificates] = useState<any[]>([]);
  const [walletCertificates, setWalletCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && walletAddress) {
      loadCertificates();
    }
  }, [visible, walletAddress]);

  const loadCertificates = async () => {
    setLoading(true);
    try {
      const certService = CertificateNFTService.getInstance();
      const votingService = WalletOptInVotingService.getInstance();
      const leaderService = LeaderCertificateMintingService.getInstance();

      // Get all available certificates
      const allCerts = certService.getCertificatesByWallet(walletAddress);
      
      // Get DRep certificates
      const drepCert = votingService.getDRepCertificateByWallet(walletAddress);
      
      // Get Leader certificates
      const leaderCert = await leaderService.getLeaderCertificate(walletAddress);

      // Combine all certificates
      const allAvailable = [
        ...allCerts.map(cert => ({
          id: cert.nftId,
          type: 'certificate',
          name: cert.certificateData.certificateNumber,
          issuer: cert.certificateData.issuer,
          credentialType: cert.certificateData.credentialType,
          issueDate: cert.certificateData.issueDate,
          expiryDate: cert.certificateData.expiryDate,
          nftId: cert.nftId,
          alreadyInWallet: true,
        })),
        ...(drepCert ? [{
          id: drepCert.certificateId,
          type: 'drep',
          name: 'DRep Certificate',
          issuer: 'Cardano Governance',
          credentialType: 'certification',
          issueDate: drepCert.createdAt,
          expiryDate: drepCert.expiresAt,
          nftId: drepCert.certificateId,
          alreadyInWallet: true,
        }] : []),
        ...(leaderCert ? [{
          id: leaderCert.certificateId,
          type: 'leader',
          name: 'Leader Certificate',
          issuer: 'Cardano Community',
          credentialType: 'certification',
          issueDate: leaderCert.createdAt,
          nftId: leaderCert.certificateId,
          alreadyInWallet: true,
        }] : []),
      ];

      setAvailableCertificates(allAvailable);
      setWalletCertificates(allAvailable.filter(c => c.alreadyInWallet));
    } catch (error) {
      console.error('Error loading certificates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCertificate = async (certificate: any) => {
    try {
      // In production, would add certificate to wallet via on-chain transaction
      Alert.alert(
        'Certificate Added',
        `${certificate.name} has been added to your wallet.`
      );
      await loadCertificates();
    } catch (error) {
      Alert.alert('Error', 'Failed to add certificate to wallet');
    }
  };

  const getCertificateIcon = (type: string) => {
    switch (type) {
      case 'degree':
        return 'school';
      case 'license':
        return 'document-text';
      case 'certification':
        return 'ribbon';
      case 'drep':
        return 'people';
      case 'leader':
        return 'trophy';
      default:
        return 'document';
    }
  };

  const getCertificateColor = (type: string) => {
    switch (type) {
      case 'degree':
        return '#10B981';
      case 'license':
        return '#8B5CF6';
      case 'certification':
        return '#3B82F6';
      case 'drep':
        return '#F59E0B';
      case 'leader':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Add Certificates to Wallet
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                  Loading certificates...
                </Text>
              </View>
            ) : availableCertificates.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-outline" size={64} color={theme.colors.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.colors.text }]}>
                  No certificates available
                </Text>
                <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
                  Certificates will appear here when available
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    In Wallet ({walletCertificates.length})
                  </Text>
                  {walletCertificates.map(cert => (
                    <View
                      key={cert.id}
                      style={[styles.certificateCard, { backgroundColor: theme.colors.surface }]}
                    >
                      <View style={styles.certificateHeader}>
                        <View
                          style={[
                            styles.certificateIcon,
                            { backgroundColor: getCertificateColor(cert.credentialType || cert.type) + '20' },
                          ]}
                        >
                          <Ionicons
                            name={getCertificateIcon(cert.credentialType || cert.type) as any}
                            size={24}
                            color={getCertificateColor(cert.credentialType || cert.type)}
                          />
                        </View>
                        <View style={styles.certificateInfo}>
                          <Text style={[styles.certificateName, { color: theme.colors.text }]}>
                            {cert.name}
                          </Text>
                          <Text style={[styles.certificateIssuer, { color: theme.colors.textSecondary }]}>
                            {cert.issuer}
                          </Text>
                          {cert.expiryDate && (
                            <Text style={[styles.certificateExpiry, { color: theme.colors.textSecondary }]}>
                              Expires: {new Date(cert.expiryDate).toLocaleDateString()}
                            </Text>
                          )}
                        </View>
                        <View style={styles.addedBadge}>
                          <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                        </View>
                      </View>
                    </View>
                  ))}
                </View>

                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Available to Add ({availableCertificates.length - walletCertificates.length})
                  </Text>
                  {availableCertificates
                    .filter(cert => !cert.alreadyInWallet)
                    .map(cert => (
                      <TouchableOpacity
                        key={cert.id}
                        style={[styles.certificateCard, { backgroundColor: theme.colors.surface }]}
                        onPress={() => handleAddCertificate(cert)}
                      >
                        <View style={styles.certificateHeader}>
                          <View
                            style={[
                              styles.certificateIcon,
                              { backgroundColor: getCertificateColor(cert.credentialType || cert.type) + '20' },
                            ]}
                          >
                            <Ionicons
                              name={getCertificateIcon(cert.credentialType || cert.type) as any}
                              size={24}
                              color={getCertificateColor(cert.credentialType || cert.type)}
                            />
                          </View>
                          <View style={styles.certificateInfo}>
                            <Text style={[styles.certificateName, { color: theme.colors.text }]}>
                              {cert.name}
                            </Text>
                            <Text style={[styles.certificateIssuer, { color: theme.colors.textSecondary }]}>
                              {cert.issuer}
                            </Text>
                          </View>
                          <TouchableOpacity
                            style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
                            onPress={() => handleAddCertificate(cert)}
                          >
                            <Ionicons name="add" size={20} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </TouchableOpacity>
                    ))}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  scrollView: {
    padding: 20,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  certificateCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  certificateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  certificateIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  certificateInfo: {
    flex: 1,
  },
  certificateName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  certificateIssuer: {
    fontSize: 14,
    marginBottom: 4,
  },
  certificateExpiry: {
    fontSize: 12,
  },
  addedBadge: {
    marginLeft: 12,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
});

export default AddCertificatesToWallet;












