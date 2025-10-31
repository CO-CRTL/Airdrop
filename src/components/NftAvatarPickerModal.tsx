import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BlockfrostService, { CardanoNativeAsset } from '../services/BlockfrostService';

interface NftAvatarPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (imageUrl: string, nft: CardanoNativeAsset) => void;
  walletAddress: string;
}

const NftAvatarPickerModal: React.FC<NftAvatarPickerModalProps> = ({
  visible,
  onClose,
  onSelect,
  walletAddress
}) => {
  const [nfts, setNfts] = useState<CardanoNativeAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedNft, setSelectedNft] = useState<CardanoNativeAsset | null>(null);

  const blockfrostService = BlockfrostService.getInstance();

  useEffect(() => {
    if (visible && walletAddress) {
      loadUserNfts();
    }
  }, [visible, walletAddress]);

  const loadUserNfts = async () => {
    if (!walletAddress) return;

    setLoading(true);
    try {
      const userNfts = await blockfrostService.getUserNativeAssets(walletAddress);
      setNfts(userNfts);
    } catch (error) {
      console.error('Error loading NFTs:', error);
      Alert.alert('Error', 'Failed to load NFTs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectNft = (nft: CardanoNativeAsset) => {
    setSelectedNft(nft);
  };

  const handleConfirmSelection = () => {
    if (selectedNft) {
      const imageUrl = blockfrostService.getAssetImage(selectedNft);
      if (imageUrl) {
        onSelect(imageUrl, selectedNft);
      } else {
        Alert.alert('No Image', 'This NFT does not have an image available.');
      }
    }
  };

  const renderNftItem = ({ item }: { item: CardanoNativeAsset }) => {
    const imageUrl = blockfrostService.getAssetImage(item);
    const isSelected = selectedNft?.unit === item.unit;

    return (
      <TouchableOpacity
        style={[styles.nftItem, isSelected && styles.selectedNftItem]}
        onPress={() => handleSelectNft(item)}
      >
        <View style={styles.nftImageContainer}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.nftImage} />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="image-outline" size={32} color="#9CA3AF" />
            </View>
          )}
          {isSelected && (
            <View style={styles.selectedOverlay}>
              <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
            </View>
          )}
        </View>
        <Text style={styles.nftName} numberOfLines={2}>
          {blockfrostService.getAssetDisplayName(item)}
        </Text>
        <Text style={styles.nftTicker} numberOfLines={1}>
          {blockfrostService.getAssetTicker(item)}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="images-outline" size={64} color="#9CA3AF" />
      <Text style={styles.emptyTitle}>No NFTs Found</Text>
      <Text style={styles.emptyDescription}>
        You don't have any NFTs in this wallet address. NFTs with images can be used as profile pictures.
      </Text>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Choose NFT Avatar</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <Text style={styles.description}>
            Select an NFT from your wallet to use as your profile picture. Only NFTs with images are shown.
          </Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Loading your NFTs...</Text>
            </View>
          ) : (
            <FlatList
              data={nfts}
              renderItem={renderNftItem}
              keyExtractor={(item) => item.unit}
              numColumns={2}
              contentContainerStyle={styles.nftList}
              ListEmptyComponent={renderEmptyState}
              showsVerticalScrollIndicator={false}
            />
          )}

          {selectedNft && (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.confirmButton}
                onPress={handleConfirmSelection}
              >
                <Text style={styles.confirmButtonText}>Set as Avatar</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827'
  },
  closeButton: {
    padding: 4
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280'
  },
  nftList: {
    paddingVertical: 8
  },
  nftItem: {
    flex: 1,
    margin: 8,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center'
  },
  selectedNftItem: {
    borderColor: '#007AFF',
    backgroundColor: '#EBF5FF'
  },
  nftImageContainer: {
    position: 'relative',
    width: 80,
    height: 80,
    marginBottom: 8
  },
  nftImage: {
    width: 80,
    height: 80,
    borderRadius: 8
  },
  placeholderImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center'
  },
  selectedOverlay: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12
  },
  nftName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 4
  },
  nftTicker: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center'
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB'
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center'
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600'
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center'
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600'
  }
});

export default NftAvatarPickerModal;
