import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import WalletQRModal from '../WalletQRModal';
import FavoriteChatService from '../../services/FavoriteChatService';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

interface WalletSectionProps {
  walletAddress: string | null;
  onShowWalletAddress: () => void;
  onGenerateWallet: () => void;
  onCopyAddress: () => void;
  onShareAddress: () => void;
  onConnect?: () => void;
}

const WalletSection: React.FC<WalletSectionProps> = ({
  walletAddress,
  onShowWalletAddress,
  onGenerateWallet,
  onCopyAddress,
  onShareAddress,
  onConnect,
}) => {
  const [showQRModal, setShowQRModal] = useState(false);
  const [favoriteChat, setFavoriteChat] = useState<{ chatId: string; chatName: string; chatImage?: string } | null>(null);
  const { user } = useAuth();
  const navigation = useNavigation();
  const favoriteChatService = FavoriteChatService.getInstance();

  useEffect(() => {
    const loadFavoriteChat = async () => {
      if (!user?.userId) return;
      try {
        const favorite = await favoriteChatService.getFavoriteChat(user.userId);
        if (favorite) {
          setFavoriteChat({
            chatId: favorite.chatId,
            chatName: favorite.chatName,
            chatImage: favorite.chatImage,
          });
        }
      } catch (error) {
        console.error('Error loading favorite chat:', error);
      }
    };
    loadFavoriteChat();
  }, [user?.userId]);

  const formatWalletAddress = (address: string) => {
    if (address.length <= 20) return address;
    return `${address.slice(0, 8)}...${address.slice(-8)}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Wallet</Text>
        <Ionicons name="wallet-outline" size={24} color="#3154A5" />
      </View>

      {walletAddress ? (
        <View style={styles.walletInfo}>
          <View style={styles.addressContainer}>
            <Text style={styles.addressLabel}>Cardano Address</Text>
            <View style={styles.addressRow}>
              <Text style={styles.addressText}>{formatWalletAddress(walletAddress)}</Text>
              <TouchableOpacity 
                onPress={() => setShowQRModal(true)} 
                style={styles.qrButton}
              >
                <Ionicons name="qr-code-outline" size={20} color="#3154A5" />
              </TouchableOpacity>
              <TouchableOpacity onPress={onCopyAddress} style={styles.copyButton}>
                <Ionicons name="copy-outline" size={16} color="#3154A5" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.walletActions}>
            <TouchableOpacity style={styles.actionButton} onPress={onShowWalletAddress}>
              <Ionicons name="eye-outline" size={20} color="#3154A5" />
              <Text style={styles.actionText}>View Full Address</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton} onPress={onShareAddress}>
              <Ionicons name="share-outline" size={20} color="#3154A5" />
              <Text style={styles.actionText}>Share Address</Text>
            </TouchableOpacity>

            {onConnect && (
              <TouchableOpacity style={styles.generateButton} onPress={onConnect}>
                <Ionicons name="link-outline" size={20} color="#FFFFFF" />
                <Text style={styles.generateButtonText}>Connect</Text>
              </TouchableOpacity>
            )}
          </View>

          {favoriteChat && (
            <View style={styles.favoriteChatSection}>
              <Text style={styles.favoriteChatLabel}>Favorite Chat</Text>
              <TouchableOpacity
                style={styles.favoriteChatContainer}
                onPress={() => {
                  navigation.navigate('Chat' as never, { chatId: favoriteChat.chatId } as never);
                }}
              >
                {favoriteChat.chatImage ? (
                  <Image source={{ uri: favoriteChat.chatImage }} style={styles.favoriteChatImage} />
                ) : (
                  <View style={styles.favoriteChatImagePlaceholder}>
                    <Ionicons name="chatbubble" size={20} color="#3154A5" />
                  </View>
                )}
                <Text style={styles.favoriteChatText}>{favoriteChat.chatName}</Text>
                <Ionicons name="chevron-forward" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.noWallet}>
          <View style={styles.noWalletIcon}>
            <Ionicons name="wallet-outline" size={32} color="#6B7280" />
          </View>
          <Text style={styles.noWalletTitle}>No Wallet Connected</Text>
          <Text style={styles.noWalletDescription}>
            Generate a wallet to start earning rewards and managing your assets
          </Text>
          <TouchableOpacity style={styles.generateButton} onPress={onGenerateWallet}>
            <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.generateButtonText}>Generate Wallet</Text>
          </TouchableOpacity>
        </View>
      )}

      {walletAddress && (
        <WalletQRModal
          visible={showQRModal}
          onClose={() => setShowQRModal(false)}
          walletAddress={walletAddress}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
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
    color: '#333333',
  },
  walletInfo: {
    // Container for wallet info
  },
  addressContainer: {
    marginBottom: 16,
  },
  addressLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
  },
  addressText: {
    fontSize: 14,
    color: '#333333',
    fontFamily: 'monospace',
    flex: 1,
  },
  qrButton: {
    padding: 4,
    marginLeft: 8,
  },
  copyButton: {
    padding: 4,
    marginLeft: 8,
  },
  walletActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
    marginLeft: 8,
  },
  noWallet: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noWalletIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  noWalletTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  noWalletDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  favoriteChatSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  favoriteChatLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
    fontWeight: '500',
  },
  favoriteChatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  favoriteChatImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
  },
  favoriteChatImagePlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  favoriteChatText: {
    flex: 1,
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
  },
});

export default WalletSection;
