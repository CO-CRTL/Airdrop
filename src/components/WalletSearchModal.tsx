import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import WalletSearchService, { WalletSearchResult } from '../services/WalletSearchService';

interface WalletSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectWallet: (wallet: WalletSearchResult) => void;
  title: string;
  placeholder?: string;
}

const WalletSearchModal: React.FC<WalletSearchModalProps> = ({
  visible,
  onClose,
  onSelectWallet,
  title,
  placeholder = "Search by wallet address, username, or nickname"
}) => {
  const walletSearchService = WalletSearchService.getInstance();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WalletSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState<'all' | 'wallet' | 'username' | 'nickname'>('all');

  useEffect(() => {
    if (visible) {
      setSearchQuery('');
      setSearchResults([]);
    }
  }, [visible]);

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (searchQuery.trim().length >= 3) {
        performSearch();
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(delayedSearch);
  }, [searchQuery, searchType]);

  const performSearch = async () => {
    try {
      setLoading(true);
      let results: WalletSearchResult[] = [];

      switch (searchType) {
        case 'wallet':
          results = await walletSearchService.searchByWalletAddress(searchQuery);
          break;
        case 'username':
          results = await walletSearchService.searchByUsername(searchQuery);
          break;
        case 'nickname':
          results = await walletSearchService.searchByNickname(searchQuery);
          break;
        default:
          // Search all types
          const [walletResults, usernameResults, nicknameResults] = await Promise.all([
            walletSearchService.searchByWalletAddress(searchQuery),
            walletSearchService.searchByUsername(searchQuery),
            walletSearchService.searchByNickname(searchQuery)
          ]);
          
          // Combine and deduplicate results
          const allResults = [...walletResults, ...usernameResults, ...nicknameResults];
          const uniqueResults = allResults.filter((result, index, self) => 
            index === self.findIndex(r => r.walletAddress === result.walletAddress)
          );
          results = uniqueResults;
      }

      setSearchResults(results);
    } catch (error) {
      console.error('Error performing search:', error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectWallet = (wallet: WalletSearchResult) => {
    onSelectWallet(wallet);
    onClose();
  };

  const handleClose = () => {
    setSearchQuery('');
    setSearchResults([]);
    onClose();
  };

  const renderSearchResult = ({ item }: { item: WalletSearchResult }) => (
    <TouchableOpacity
      style={styles.resultItem}
      onPress={() => handleSelectWallet(item)}
    >
      <View style={styles.resultAvatar}>
        {item.profileImage ? (
          <Image source={{ uri: item.profileImage }} style={styles.avatarImage} />
        ) : (
          <View style={styles.defaultAvatar}>
            <Text style={styles.avatarText}>
              {item.nickname ? item.nickname.charAt(0).toUpperCase() : item.username.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
      </View>
      
      <View style={styles.resultInfo}>
        <Text style={styles.resultNickname}>{item.nickname || 'No nickname'}</Text>
        <Text style={styles.resultUsername}>@{item.username}</Text>
        <Text style={styles.resultWallet}>
          {walletSearchService.formatWalletAddress(item.walletAddress)}
        </Text>
        <View style={styles.resultStatus}>
          <View style={[styles.statusDot, { backgroundColor: item.isOnline ? '#10B981' : '#6B7280' }]} />
          <Text style={styles.statusText}>
            {item.isOnline ? 'Online' : `Last seen ${item.lastSeen ? new Date(item.lastSeen).toLocaleDateString() : 'Unknown'}`}
          </Text>
        </View>
      </View>
      
      <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="search" size={48} color="#9CA3AF" />
      <Text style={styles.emptyTitle}>No Results Found</Text>
      <Text style={styles.emptyDescription}>
        Try searching with a different term or check the spelling
      </Text>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.title}>{title}</Text>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={placeholder}
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {loading && (
              <ActivityIndicator size="small" color="#3154A5" style={styles.loadingIndicator} />
            )}
          </View>

          <View style={styles.searchTypeContainer}>
            <TouchableOpacity
              style={[styles.searchTypeButton, searchType === 'all' && styles.searchTypeButtonActive]}
              onPress={() => setSearchType('all')}
            >
              <Text style={[styles.searchTypeText, searchType === 'all' && styles.searchTypeTextActive]}>
                All
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.searchTypeButton, searchType === 'wallet' && styles.searchTypeButtonActive]}
              onPress={() => setSearchType('wallet')}
            >
              <Text style={[styles.searchTypeText, searchType === 'wallet' && styles.searchTypeTextActive]}>
                Wallet
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.searchTypeButton, searchType === 'username' && styles.searchTypeButtonActive]}
              onPress={() => setSearchType('username')}
            >
              <Text style={[styles.searchTypeText, searchType === 'username' && styles.searchTypeTextActive]}>
                Username
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.searchTypeButton, searchType === 'nickname' && styles.searchTypeButtonActive]}
              onPress={() => setSearchType('nickname')}
            >
              <Text style={[styles.searchTypeText, searchType === 'nickname' && styles.searchTypeTextActive]}>
                Nickname
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.walletAddress}
          renderItem={renderSearchResult}
          style={styles.resultsList}
          contentContainerStyle={styles.resultsContainer}
          ListEmptyComponent={searchQuery.length >= 3 ? renderEmptyState : null}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  closeButton: {
    padding: 8,
    marginRight: 12
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333'
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 12
  },
  searchIcon: {
    marginRight: 12
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    paddingVertical: 12
  },
  loadingIndicator: {
    marginLeft: 8
  },
  searchTypeContainer: {
    flexDirection: 'row',
    gap: 8
  },
  searchTypeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  searchTypeButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5'
  },
  searchTypeText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500'
  },
  searchTypeTextActive: {
    color: '#fff'
  },
  resultsList: {
    flex: 1
  },
  resultsContainer: {
    paddingHorizontal: 20
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  resultAvatar: {
    marginRight: 12
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24
  },
  defaultAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3154A5',
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff'
  },
  resultInfo: {
    flex: 1
  },
  resultNickname: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2
  },
  resultUsername: {
    fontSize: 14,
    color: '#3154A5',
    marginBottom: 2
  },
  resultWallet: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    marginBottom: 4
  },
  resultStatus: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6
  },
  statusText: {
    fontSize: 12,
    color: '#666'
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8
  },
  emptyDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20
  }
});

export default WalletSearchModal;
