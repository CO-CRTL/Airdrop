/**
 * Repo Trading Modal
 * Allows listing repos for sale, barter, or auction
 * Can showcase app and have people buy instantly through NFT
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import RepoCertificateService, { RepoCertificateTerms } from '../../services/RepoCertificateService';
import RepoSyncService, { ConnectedRepo } from '../../services/RepoSyncService';

interface RepoTradingModalProps {
  visible: boolean;
  onClose: () => void;
  repo: ConnectedRepo;
  onListed?: () => void;
}

const RepoTradingModal: React.FC<RepoTradingModalProps> = ({
  visible,
  onClose,
  repo,
  onListed,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [listingType, setListingType] = useState<'nft_sale' | 'barter' | 'auction' | 'instant_buy'>('instant_buy');
  const [priceAda, setPriceAda] = useState('');
  const [priceErg, setPriceErg] = useState('');
  const [priceUsd, setPriceUsd] = useState('');
  const [certificateIncluded, setCertificateIncluded] = useState(true);
  
  // Certificate terms
  const [terms, setTerms] = useState<RepoCertificateTerms>({
    canSignOffOnPushes: true,
    requireCertificateForPush: false,
    canShare: true,
    canFork: true,
    canClone: true,
    canDelete: false,
    canRemove: false,
    whoCanDelete: 'owner',
    whoCanRemove: 'owner',
    terms: '',
    transferable: true,
    revocable: true,
  });

  const [customTerms, setCustomTerms] = useState('');

  const handleListRepo = async () => {
    if (!user?.userId) {
      Alert.alert('Error', 'You must be logged in to list a repo');
      return;
    }

    try {
      const price = {
        ada: priceAda ? parseFloat(priceAda) : undefined,
        erg: priceErg ? parseFloat(priceErg) : undefined,
        usd: priceUsd ? parseFloat(priceUsd) : undefined,
      };

      const finalTerms = {
        ...terms,
        terms: customTerms || terms.terms,
      };

      let result;

      if (listingType === 'barter') {
        result = await RepoCertificateService.listRepoForBarter({
          repoId: repo.id,
          repoFullName: repo.fullName,
          ownerWallet: user.userId,
          wants: [], // User would specify what they want
          certificateIncluded: certificateIncluded,
          terms: finalTerms,
        });
      } else if (listingType === 'auction') {
        result = await RepoCertificateService.listRepoForAuction({
          repoId: repo.id,
          repoFullName: repo.fullName,
          ownerWallet: user.userId,
          startingBid: price,
          duration: 7, // 7 days default
          certificateIncluded: certificateIncluded,
          terms: finalTerms,
        });
      } else {
        result = await RepoCertificateService.listRepoForSale({
          repoId: repo.id,
          repoFullName: repo.fullName,
          ownerWallet: user.userId,
          price,
          certificateIncluded: certificateIncluded,
          terms: finalTerms,
          listingType,
        });
      }

      if (result.success) {
        Alert.alert('Success', 'Repo listed successfully!');
        onListed?.();
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to list repo');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to list repo');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              List Repository for Trading
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.repoInfo}>
              <Ionicons name="code-slash" size={24} color={theme.colors.primary} />
              <View style={styles.repoDetails}>
                <Text style={[styles.repoName, { color: theme.colors.text }]}>
                  {repo.name}
                </Text>
                <Text style={[styles.repoOwner, { color: theme.colors.textSecondary }]}>
                  {repo.owner}
                </Text>
              </View>
            </View>

            {/* Listing Type */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Listing Type
              </Text>
              <View style={styles.typeButtons}>
                {(['instant_buy', 'nft_sale', 'barter', 'auction'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      {
                        backgroundColor:
                          listingType === type ? theme.colors.primary : theme.colors.background,
                      },
                    ]}
                    onPress={() => setListingType(type)}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        {
                          color: listingType === type ? '#fff' : theme.colors.text,
                        },
                      ]}
                    >
                      {type.replace('_', ' ').toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Price (if not barter) */}
            {listingType !== 'barter' && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Price
                </Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                  placeholder="ADA amount"
                  value={priceAda}
                  onChangeText={setPriceAda}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                  placeholder="ERG amount"
                  value={priceErg}
                  onChangeText={setPriceErg}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                  placeholder="USD amount"
                  value={priceUsd}
                  onChangeText={setPriceUsd}
                  keyboardType="numeric"
                />
              </View>
            )}

            {/* Certificate Terms */}
            <View style={styles.section}>
              <View style={styles.switchRow}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Include Certificate
                </Text>
                <Switch
                  value={certificateIncluded}
                  onValueChange={setCertificateIncluded}
                />
              </View>

              {certificateIncluded && (
                <>
                  <View style={styles.switchRow}>
                    <Text style={[styles.label, { color: theme.colors.text }]}>
                      Bearer can sign off on pushes
                    </Text>
                    <Switch
                      value={terms.canSignOffOnPushes}
                      onValueChange={(value) =>
                        setTerms({ ...terms, canSignOffOnPushes: value })
                      }
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={[styles.label, { color: theme.colors.text }]}>
                      Require certificate for push
                    </Text>
                    <Switch
                      value={terms.requireCertificateForPush}
                      onValueChange={(value) =>
                        setTerms({ ...terms, requireCertificateForPush: value })
                      }
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={[styles.label, { color: theme.colors.text }]}>
                      Can share
                    </Text>
                    <Switch
                      value={terms.canShare}
                      onValueChange={(value) => setTerms({ ...terms, canShare: value })}
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={[styles.label, { color: theme.colors.text }]}>
                      Can fork
                    </Text>
                    <Switch
                      value={terms.canFork}
                      onValueChange={(value) => setTerms({ ...terms, canFork: value })}
                    />
                  </View>

                  <View style={styles.switchRow}>
                    <Text style={[styles.label, { color: theme.colors.text }]}>
                      Can delete
                    </Text>
                    <Switch
                      value={terms.canDelete}
                      onValueChange={(value) => setTerms({ ...terms, canDelete: value })}
                    />
                  </View>

                  <TextInput
                    style={[
                      styles.textArea,
                      { backgroundColor: theme.colors.background, color: theme.colors.text },
                    ]}
                    placeholder="Custom terms (optional)"
                    value={customTerms}
                    onChangeText={setCustomTerms}
                    multiline
                    numberOfLines={4}
                  />
                </>
              )}
            </View>

            <TouchableOpacity
              style={[styles.listButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleListRepo}
            >
              <Text style={styles.listButtonText}>List Repository</Text>
            </TouchableOpacity>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '90%',
    borderRadius: 12,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    maxHeight: 600,
  },
  repoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  repoDetails: {
    flex: 1,
  },
  repoName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  repoOwner: {
    fontSize: 12,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  typeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    flex: 1,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  listButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  listButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default RepoTradingModal;

