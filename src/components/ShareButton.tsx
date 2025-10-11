import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ShareService, { ShareContent } from '../services/ShareService';

interface ShareButtonProps {
  content?: ShareContent;
  title?: string;
  message?: string;
  url?: string;
  hashtags?: string[];
  theme?: any;
  size?: 'small' | 'medium' | 'large';
  style?: any;
  onShare?: (platform: string, success: boolean) => void;
}

const ShareButton: React.FC<ShareButtonProps> = ({
  content,
  title = 'Check out this amazing app!',
  message = 'I just discovered this incredible app that you have to try!',
  url = 'https://yourapp.com/download',
  hashtags = ['app', 'mobile', 'free'],
  theme,
  size = 'medium',
  style,
  onShare,
}) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const shareService = ShareService.getInstance();
  const platforms = shareService.getAvailablePlatforms();

  const shareContent: ShareContent = content || {
    title,
    message,
    url,
    hashtags,
  };

  const handleShare = async (platformId: string) => {
    setIsSharing(true);
    setShowShareModal(false);

    try {
      const result = await shareService.shareToPlatform(platformId, shareContent);
      
      if (onShare) {
        onShare(platformId, result.success);
      }

      if (!result.success && result.error) {
        Alert.alert('Share Failed', result.error);
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Share Failed', 'An error occurred while sharing');
    } finally {
      setIsSharing(false);
    }
  };

  const handleQuickShare = async () => {
    setIsSharing(true);

    try {
      const result = await shareService.showShareOptions(shareContent);
      
      if (result && onShare) {
        onShare(result.platform, result.success);
      }
    } catch (error) {
      console.error('Quick share error:', error);
      Alert.alert('Share Failed', 'An error occurred while sharing');
    } finally {
      setIsSharing(false);
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          button: styles.smallButton,
          icon: 16,
          text: styles.smallText,
        };
      case 'large':
        return {
          button: styles.largeButton,
          icon: 28,
          text: styles.largeText,
        };
      default:
        return {
          button: styles.mediumButton,
          icon: 20,
          text: styles.mediumText,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  return (
    <>
      <TouchableOpacity
        style={[
          styles.shareButton,
          sizeStyles.button,
          theme && { backgroundColor: theme.colors.primary },
          style,
        ]}
        onPress={handleQuickShare}
        disabled={isSharing}
      >
        <Ionicons
          name={isSharing ? 'hourglass' : 'share-outline'}
          size={sizeStyles.icon}
          color={theme?.colors?.buttonText || '#fff'}
        />
        {size !== 'small' && (
          <Text style={[sizeStyles.text, theme && { color: theme.colors.buttonText }]}>
            Share
          </Text>
        )}
      </TouchableOpacity>

      <Modal
        visible={showShareModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, theme && { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, theme && { color: theme.colors.text }]}>
                Share
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowShareModal(false)}
              >
                <Ionicons name="close" size={24} color={theme?.colors?.text || '#000'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.platformsList}>
              {platforms.map((platform) => (
                <TouchableOpacity
                  key={platform.id}
                  style={[styles.platformItem, theme && { backgroundColor: theme.colors.background }]}
                  onPress={() => handleShare(platform.id)}
                >
                  <View style={[styles.platformIcon, { backgroundColor: platform.color }]}>
                    <Ionicons name={platform.icon as any} size={24} color="#fff" />
                  </View>
                  <Text style={[styles.platformName, theme && { color: theme.colors.text }]}>
                    {platform.name}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={theme?.colors?.textSecondary || '#666'}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
  },
  mediumButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  largeButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  smallText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 4,
  },
  mediumText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 6,
  },
  largeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  closeButton: {
    padding: 4,
  },
  platformsList: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  platformItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#f8f9fa',
  },
  platformIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  platformName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    flex: 1,
  },
});

export default ShareButton;
