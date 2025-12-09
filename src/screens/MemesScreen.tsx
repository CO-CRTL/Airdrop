import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import AppHeader from '../components/AppHeader';
import MemeService, { Meme } from '../services/MemeService';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withSequence,
  withTiming 
} from 'react-native-reanimated';

const { width: screenWidth } = Dimensions.get('window');
const MEME_CATEGORIES: Meme['category'][] = [
  'all', 'gif', 'crypto', 'stickers', 'pepe', 'cat', 'dog', 'space', 
  'reactions', 'emotions', 'actions', 'animals', 'anime', 'cartoons', 
  'celebrities', 'food', 'gaming', 'movies', 'music', 'sports', 'tv', 
  'favourites'
];

const MemesScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const memeService = MemeService.getInstance();
  
  const [memes, setMemes] = useState<Meme[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Meme['category']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dailyVotesUsed, setDailyVotesUsed] = useState(0);
  const [timeUntilReset, setTimeUntilReset] = useState('');
  const [selectedMeme, setSelectedMeme] = useState<Meme | null>(null);
  const [showMintModal, setShowMintModal] = useState(false);
  const [mintingMeme, setMintingMeme] = useState<Meme | null>(null);
  
  const fireworkScale = useSharedValue(1);
  const fireworkRotation = useSharedValue(0);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    loadMemes();
    loadVoteStats();
    startCountdown();
    
    // Refresh feed every 30 seconds
    const interval = setInterval(() => {
      loadMemes();
    }, 30000);
    
    return () => clearInterval(interval);
  }, [selectedCategory, searchQuery]);

  const loadMemes = async () => {
    try {
      setLoading(true);
      const memesToLoad = await memeService.getLiveFeed(selectedCategory, searchQuery, 50);
      setMemes(memesToLoad);
    } catch (error) {
      console.error('Error loading memes:', error);
      Alert.alert('Error', 'Failed to load memes');
    } finally {
      setLoading(false);
    }
  };

  const loadVoteStats = async () => {
    if (!user?.userId) return;
    try {
      const stats = await memeService.getDailyVoteStats(user.userId);
      setDailyVotesUsed(stats.votesUsed);
    } catch (error) {
      console.error('Error loading vote stats:', error);
    }
  };

  const startCountdown = () => {
    const updateCountdown = () => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      tomorrow.setUTCHours(0, 0, 0, 0);
      
      const diff = tomorrow.getTime() - now.getTime();
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      
      setTimeUntilReset(`${hours}h ${minutes}m`);
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 60000);
    return () => clearInterval(interval);
  };

  const handleGenerateRandomMeme = async () => {
    // Firework animation
    fireworkScale.value = withSequence(
      withSpring(1.5),
      withSpring(1)
    );
    fireworkRotation.value = withTiming(360, { duration: 500 });
    
    try {
      const randomMeme = await memeService.getRandomMeme(selectedCategory === 'all' ? undefined : selectedCategory);
      if (randomMeme) {
        setSelectedMeme(randomMeme);
        // Scroll to meme if it's in the list
        const index = memes.findIndex(m => m.id === randomMeme.id);
        if (index >= 0 && flatListRef.current) {
          flatListRef.current.scrollToIndex({ index, animated: true });
        }
      }
    } catch (error) {
      console.error('Error generating random meme:', error);
    }
  };

  const handleVote = async (memeId: string) => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to vote');
      return;
    }

    try {
      // Check if meme exists
      const meme = memes.find(m => m.id === memeId);
      if (!meme) {
        Alert.alert('Error', 'Meme not found');
        return;
      }

      // Pass meme data to service for API memes
      const result = await memeService.voteForMeme(memeId, user.userId, meme);
      if (result.success) {
        await loadMemes();
        await loadVoteStats();
      } else {
        Alert.alert('Vote Failed', result.error || 'Failed to vote');
      }
    } catch (error) {
      console.error('Error voting:', error);
      Alert.alert('Error', 'Failed to vote for meme');
    }
  };

  const handleToggleFavorite = async (memeId: string) => {
    if (!user?.userId) {
      Alert.alert('Login Required', 'Please login to favorite memes');
      return;
    }

    try {
      const result = await memeService.toggleFavorite(memeId, user.userId);
      if (result.success) {
        await loadMemes();
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const handleMintMeme = async (meme: Meme, mintedAs: 'nft' | 'coin') => {
    if (!user?.walletAddress) {
      Alert.alert('Wallet Required', 'Please connect your wallet to mint memes');
      return;
    }

    try {
      setMintingMeme(meme);
      const result = await memeService.mintMeme({
        memeUrl: meme.url,
        title: meme.title,
        category: meme.category,
        tags: meme.tags,
        mintedAs,
        walletAddress: user.walletAddress,
      });

      if (result.success && result.meme) {
        Alert.alert('Success', `Meme minted as ${mintedAs.toUpperCase()}!`);
        setShowMintModal(false);
        setMintingMeme(null);
        await loadMemes();
      } else {
        Alert.alert('Error', result.error || 'Failed to mint meme');
      }
    } catch (error) {
      console.error('Error minting meme:', error);
      Alert.alert('Error', 'Failed to mint meme');
    } finally {
      setMintingMeme(null);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadMemes();
    await loadVoteStats();
    setRefreshing(false);
  };

  const renderMemeItem = ({ item }: { item: Meme }) => {
    const isFavorite = user?.userId && item.favoritedBy.includes(user.userId);
    // Vote status will be checked in handleVote function

    return (
      <TouchableOpacity
        style={[styles.memeCard, { backgroundColor: theme.colors.surface }]}
        onPress={() => setSelectedMeme(item)}
        onLongPress={() => {
          if (user?.walletAddress) {
            setSelectedMeme(item);
            setShowMintModal(true);
          }
        }}
      >
        {item.type === 'gif' && (
          <View style={styles.gifBadge}>
            <Text style={styles.gifBadgeText}>GIF</Text>
          </View>
        )}
        {item.source === 'minted' && (
          <View style={styles.mintedBadge}>
            <Ionicons name="checkmark-circle" size={12} color="#10B981" />
            <Text style={styles.mintedBadgeText}>MINTED</Text>
          </View>
        )}
        <Image 
          source={{ uri: item.url }} 
          style={styles.memeImage}
          resizeMode="contain"
        />
        <View style={styles.memeFooter}>
          <View style={styles.memeInfo}>
            {item.title && (
              <Text style={[styles.memeTitle, { color: theme.colors.text }]} numberOfLines={1}>
                {item.title}
              </Text>
            )}
            <View style={styles.tagsContainer}>
              {item.tags.slice(0, 3).map((tag, index) => (
                <Text key={index} style={[styles.tag, { color: theme.colors.primary }]}>
                  #{tag}
                </Text>
              ))}
            </View>
            {item.sourceProvider && (
              <Text style={[styles.sourceText, { color: theme.colors.textSecondary }]}>
                via {item.sourceProvider}
              </Text>
            )}
          </View>
          <View style={styles.memeActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleVote(item.id)}
            >
              <Ionicons 
                name="arrow-up" 
                size={20} 
                color={theme.colors.text} 
              />
              <Text style={[styles.voteCount, { color: theme.colors.text }]}>{item.votes}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleToggleFavorite(item.id)}
            >
              <Ionicons 
                name={isFavorite ? "heart" : "heart-outline"} 
                size={20} 
                color={isFavorite ? "#FF6B6B" : theme.colors.text} 
              />
            </TouchableOpacity>
            {item.source === 'api' && user?.walletAddress && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedMeme(item);
                  setShowMintModal(true);
                }}
              >
                <Ionicons name="diamond" size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const fireworkAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: fireworkScale.value },
      { rotate: `${fireworkRotation.value}deg` },
    ],
  }));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Memes" />
      
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="search" size={20} color={theme.colors.text} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder="Search memes..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category Tabs */}
      <View style={styles.categoryContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={MEME_CATEGORIES}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.categoryTab,
                selectedCategory === item && styles.categoryTabActive,
                { backgroundColor: selectedCategory === item ? theme.colors.primary : theme.colors.surface }
              ]}
              onPress={() => setSelectedCategory(item)}
            >
              <Text
                style={[
                  styles.categoryText,
                  { color: selectedCategory === item ? '#FFFFFF' : theme.colors.text }
                ]}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Random Meme Button with Firework */}
      <View style={styles.randomMemeContainer}>
        <TouchableOpacity
          style={[styles.randomMemeButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleGenerateRandomMeme}
        >
          <Animated.View style={fireworkAnimatedStyle}>
            <Ionicons name="sparkles" size={24} color="#FFFFFF" />
          </Animated.View>
          <Text style={styles.randomMemeText}>Generate Random Meme</Text>
        </TouchableOpacity>
        <Text style={[styles.voteInfo, { color: theme.colors.textSecondary }]}>
          Daily Votes: {dailyVotesUsed}/3 • Resets in {timeUntilReset}
        </Text>
      </View>

      {/* Memes List */}
      {loading && memes.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={memes}
          renderItem={renderMemeItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="images-outline" size={64} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                No memes found
              </Text>
            </View>
          }
        />
      )}

      {/* Meme Detail Modal */}
      <Modal
        visible={selectedMeme !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMeme(null)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            onPress={() => setSelectedMeme(null)}
          />
          {selectedMeme && (
            <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
              <Image
                source={{ uri: selectedMeme.url }}
                style={styles.modalImage}
                resizeMode="contain"
              />
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                {selectedMeme.title || 'Meme'}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setSelectedMeme(null)}
              >
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* Mint Modal */}
      <Modal
        visible={showMintModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMintModal(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            onPress={() => setShowMintModal(false)}
          />
          <View style={[styles.mintModalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.mintModalTitle, { color: theme.colors.text }]}>
              Mint Meme On-Chain
            </Text>
            <Text style={[styles.mintModalSubtitle, { color: theme.colors.textSecondary }]}>
              Choose how to mint this meme
            </Text>
            <View style={styles.mintOptions}>
              <TouchableOpacity
                style={[styles.mintOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => selectedMeme && handleMintMeme(selectedMeme, 'nft')}
                disabled={!!mintingMeme}
              >
                <Ionicons name="diamond" size={32} color="#FFFFFF" />
                <Text style={styles.mintOptionText}>Mint as NFT</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.mintOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => selectedMeme && handleMintMeme(selectedMeme, 'coin')}
                disabled={!!mintingMeme}
              >
                <Ionicons name="logo-bitcoin" size={32} color="#FFFFFF" />
                <Text style={styles.mintOptionText}>Mint as Coin</Text>
              </TouchableOpacity>
            </View>
            {mintingMeme && (
              <ActivityIndicator size="large" color={theme.colors.primary} style={styles.mintingIndicator} />
            )}
            <TouchableOpacity
              style={[styles.mintModalClose, { backgroundColor: theme.colors.background }]}
              onPress={() => setShowMintModal(false)}
            >
              <Text style={[styles.mintModalCloseText, { color: theme.colors.text }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  categoryContainer: {
    paddingVertical: 12,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 6,
    marginLeft: 6,
  },
  categoryTabActive: {
    // Active style handled by backgroundColor
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  randomMemeContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  randomMemeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  randomMemeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  voteInfo: {
    marginTop: 8,
    fontSize: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  memeCard: {
    width: (screenWidth - 32) / 2 - 8,
    margin: 4,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  gifBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    zIndex: 1,
  },
  gifBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  mintedBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.9)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    zIndex: 1,
  },
  mintedBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  memeImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#F0F0F0',
  },
  memeFooter: {
    padding: 8,
  },
  memeInfo: {
    marginBottom: 8,
  },
  memeTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  tag: {
    fontSize: 10,
  },
  sourceText: {
    fontSize: 10,
    fontStyle: 'italic',
  },
  memeActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  voteCount: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 16,
    padding: 16,
    position: 'relative',
  },
  modalImage: {
    width: '100%',
    height: 400,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
    textAlign: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  mintModalContent: {
    width: '90%',
    borderRadius: 16,
    padding: 24,
    position: 'relative',
  },
  mintModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  mintModalSubtitle: {
    fontSize: 14,
    marginBottom: 24,
    textAlign: 'center',
  },
  mintOptions: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  mintOption: {
    flex: 1,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  mintOptionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  mintingIndicator: {
    marginVertical: 16,
  },
  mintModalClose: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  mintModalCloseText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default MemesScreen;

