import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { openURL } from 'expo-linking';
import * as ImagePicker from 'expo-image-picker';
import NftAvatarPickerModal from './NftAvatarPickerModal';
import S3StorageService from '../services/S3StorageService';

interface AvatarPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (imageUrl: string, avatarType: 'picture' | 'nft', nftData?: any) => void;
  walletAddress: string;
  currentAvatar?: string;
  currentAvatarType?: 'picture' | 'nft';
  currentNftData?: any;
}

const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  visible,
  onClose,
  onSelect,
  walletAddress,
  currentAvatar,
  currentAvatarType,
  currentNftData,
}) => {
  const [showNftPicker, setShowNftPicker] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handlePictureSelection = async () => {
    try {
      // Request permission
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access camera roll is required!');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploading(true);
        
        try {
          // Convert to File object for S3 upload
          const response = await fetch(result.assets[0].uri);
          const blob = await response.blob();
          const file = new File([blob], 'profile-picture.jpg', { type: 'image/jpeg' });
          
          // Upload to S3
          const s3Service = S3StorageService.getInstance();
          const uploadResult = await s3Service.uploadProfilePicture(file);
          
          if (uploadResult.success && uploadResult.url) {
            onSelect(uploadResult.url, 'picture');
            onClose();
          } else {
            Alert.alert('Upload Failed', 'Failed to upload image. Please try again.');
          }
        } catch (error) {
          console.error('Upload error:', error);
          Alert.alert('Upload Failed', 'Failed to upload image. Please try again.');
        } finally {
          setUploading(false);
        }
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to open image picker. Please try again.');
    }
  };

  const handleNftSelection = () => {
    setShowNftPicker(true);
  };

  const handleNftSelect = (imageUrl: string, nft: any) => {
    // Extract policy id from unit when available (Cardano unit = policyId + hex-encoded asset name)
    let policyId: string | undefined;
    if (nft && nft.unit && typeof nft.unit === 'string' && nft.unit.length >= 56) {
      policyId = nft.unit.substring(0, 56);
    }
    const nftData = { ...nft, policyId };
    onSelect(imageUrl, 'nft', nftData);
    setShowNftPicker(false);
    onClose();
  };

  const handleRemoveAvatar = () => {
    Alert.alert(
      'Remove Avatar',
      'Are you sure you want to remove your current avatar?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            onSelect('', 'picture');
            onClose();
          },
        },
      ]
    );
  };

  const openPoolPm = () => {
    if (walletAddress) {
      const poolPmUrl = `https://pool.pm/${walletAddress}`;
      openURL(poolPmUrl).catch((err) => {
        console.error('Failed to open pool.pm:', err);
        Alert.alert('Error', 'Failed to open pool.pm. Please check your internet connection.');
      });
    }
  };

  return (
    <>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={styles.overlay}>
          <View style={styles.container}>
            <View style={styles.header}>
              <Text style={styles.title}>Choose Avatar</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.description}>
              Select how you'd like to set your profile picture
            </Text>

            {/* Current Avatar Preview */}
            {currentAvatar && (
              <View style={styles.currentAvatarSection}>
                <Text style={styles.currentAvatarLabel}>Current Avatar</Text>
                <View style={styles.currentAvatarContainer}>
                  <Image source={{ uri: currentAvatar }} style={styles.currentAvatar} />
                  {currentAvatarType === 'nft' && (
                    <View style={styles.nftTag}>
                      <Text style={styles.nftTagText}>NFT</Text>
                    </View>
                  )}
                </View>
              {currentAvatarType === 'nft' && currentNftData?.policyId && (
                <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>Policy ID: {currentNftData.policyId}</Text>
              )}
                <TouchableOpacity style={styles.removeButton} onPress={handleRemoveAvatar}>
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                  <Text style={styles.removeButtonText}>Remove Avatar</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Option Buttons */}
            <View style={styles.optionsContainer}>
              <TouchableOpacity
                style={styles.optionButton}
                onPress={handlePictureSelection}
                disabled={uploading}
              >
                <View style={styles.optionIcon}>
                  <Ionicons name="camera-outline" size={32} color="#3154A5" />
                </View>
                <Text style={styles.optionTitle}>Upload Picture</Text>
                <Text style={styles.optionDescription}>
                  Choose a photo from your gallery
                </Text>
                {uploading && (
                  <View style={styles.uploadingIndicator}>
                    <Ionicons name="cloud-upload-outline" size={16} color="#3154A5" />
                    <Text style={styles.uploadingText}>Uploading...</Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.optionButton}
                onPress={handleNftSelection}
              >
                <View style={styles.optionIcon}>
                  <Ionicons name="diamond-outline" size={32} color="#8B5CF6" />
                </View>
                <Text style={styles.optionTitle}>Use NFT</Text>
                <Text style={styles.optionDescription}>
                  Select from your wallet's NFTs
                </Text>
              </TouchableOpacity>
            </View>

            {/* Pool.pm Link */}
            {walletAddress && (
              <TouchableOpacity style={styles.poolPmButton} onPress={openPoolPm}>
                <Ionicons name="open-outline" size={16} color="#3154A5" />
                <Text style={styles.poolPmText}>View NFTs on pool.pm</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* NFT Picker Modal */}
      <NftAvatarPickerModal
        visible={showNftPicker}
        onClose={() => setShowNftPicker(false)}
        onSelect={handleNftSelect}
        walletAddress={walletAddress}
      />
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  currentAvatarSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  currentAvatarLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
  },
  currentAvatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  currentAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  nftTag: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#8B5CF6',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  nftTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 6,
  },
  removeButtonText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  optionsContainer: {
    gap: 16,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  lockedOptionButton: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
    opacity: 0.7,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  lockedOptionIcon: {
    backgroundColor: '#F9FAFB',
    borderColor: '#D1D5DB',
  },
  lockIcon: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  lockedOptionTitle: {
    color: '#9CA3AF',
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  lockedOptionDescription: {
    color: '#9CA3AF',
  },
  uploadingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
  },
  uploadingText: {
    fontSize: 12,
    color: '#3154A5',
    marginLeft: 4,
  },
  poolPmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  poolPmText: {
    color: '#3154A5',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
});

export default AvatarPickerModal;
