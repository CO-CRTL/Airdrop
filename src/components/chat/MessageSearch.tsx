import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Message, ChatGroup } from '../../types/chat';
import { MessageSearchService, SearchResult, SearchFilters } from '../../services/MessageSearchService';

interface MessageSearchProps {
  isVisible: boolean;
  onClose: () => void;
  onMessageSelect: (message: Message, chat: ChatGroup) => void;
  searchService: MessageSearchService;
}

const MessageSearch: React.FC<MessageSearchProps> = ({
  isVisible,
  onClose,
  onMessageSelect,
  searchService,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({});
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (query.trim()) {
      performSearch();
    } else {
      setResults([]);
    }
  }, [query, filters]);

  const performSearch = async () => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const searchResults = searchService.searchMessages(query, filters);
      setResults(searchResults);
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Search Error', 'Failed to search messages. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleMessagePress = (result: SearchResult) => {
    onMessageSelect(result.message, result.chat);
    onClose();
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 60000) {
      return 'Just now';
    } else if (diff < 3600000) {
      const minutes = Math.floor(diff / 60000);
      return `${minutes}m ago`;
    } else if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      return `${hours}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const renderSearchResult = ({ item }: { item: SearchResult }) => (
    <TouchableOpacity
      style={styles.resultItem}
      onPress={() => handleMessagePress(item)}
    >
      <View style={styles.resultHeader}>
        <Text style={styles.chatName}>{item.chat.name}</Text>
        <Text style={styles.timestamp}>{formatTimestamp(item.message.timestamp)}</Text>
      </View>
      
      <Text style={styles.senderName}>{item.message.sender.username}</Text>
      
      <Text style={styles.messageText} numberOfLines={2}>
        {item.matchedText}
      </Text>
      
      {item.contextBefore && (
        <Text style={styles.contextText} numberOfLines={1}>
          ...{item.contextBefore}
        </Text>
      )}
      
      {item.contextAfter && (
        <Text style={styles.contextText} numberOfLines={1}>
          {item.contextAfter}...
        </Text>
      )}
      
      <View style={styles.resultFooter}>
        <View style={styles.messageTypeContainer}>
          {item.message.messageType === 'image' && (
            <Ionicons name="image" size={16} color="#6B7280" />
          )}
          {item.message.messageType === 'voice' && (
            <Ionicons name="mic" size={16} color="#6B7280" />
          )}
          {item.message.messageType === 'file' && (
            <Ionicons name="document" size={16} color="#6B7280" />
          )}
          {item.message.reactions && item.message.reactions.length > 0 && (
            <View style={styles.reactionsContainer}>
              {item.message.reactions.slice(0, 3).map((reaction, index) => (
                <Text key={index} style={styles.reactionEmoji}>
                  {reaction.emoji}
                </Text>
              ))}
              {item.message.reactions.length > 3 && (
                <Text style={styles.moreReactions}>+{item.message.reactions.length - 3}</Text>
              )}
            </View>
          )}
        </View>
        
        <Text style={styles.relevanceScore}>
          {Math.round(item.relevanceScore)}% match
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderFilters = () => (
    <View style={styles.filtersContainer}>
      <Text style={styles.filtersTitle}>Search Filters</Text>
      
      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Message Types:</Text>
        <View style={styles.filterOptions}>
          {['text', 'image', 'voice', 'file'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterOption,
                filters.messageTypes?.includes(type as any) && styles.filterOptionActive
              ]}
              onPress={() => {
                const currentTypes = filters.messageTypes || [];
                const newTypes = currentTypes.includes(type as any)
                  ? currentTypes.filter(t => t !== type)
                  : [...currentTypes, type as any];
                setFilters({ ...filters, messageTypes: newTypes });
              }}
            >
              <Text style={[
                styles.filterOptionText,
                filters.messageTypes?.includes(type as any) && styles.filterOptionTextActive
              ]}>
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      
      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Has Attachments:</Text>
        <TouchableOpacity
          style={[
            styles.filterToggle,
            filters.hasAttachments && styles.filterToggleActive
          ]}
          onPress={() => setFilters({ ...filters, hasAttachments: !filters.hasAttachments })}
        >
          <Text style={[
            styles.filterToggleText,
            filters.hasAttachments && styles.filterToggleTextActive
          ]}>
            {filters.hasAttachments ? 'Yes' : 'No'}
          </Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Has Reactions:</Text>
        <TouchableOpacity
          style={[
            styles.filterToggle,
            filters.hasReactions && styles.filterToggleActive
          ]}
          onPress={() => setFilters({ ...filters, hasReactions: !filters.hasReactions })}
        >
          <Text style={[
            styles.filterToggleText,
            filters.hasReactions && styles.filterToggleTextActive
          ]}>
            {filters.hasReactions ? 'Yes' : 'No'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Search Messages</Text>
          <TouchableOpacity
            onPress={() => setShowFilters(!showFilters)}
            style={styles.filterButton}
          >
            <Ionicons name="filter" size={24} color="#3154A5" />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color="#6B7280" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search messages..."
              value={query}
              onChangeText={setQuery}
              autoFocus
              returnKeyType="search"
              onSubmitEditing={performSearch}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {showFilters && renderFilters()}

        <View style={styles.resultsContainer}>
          {isSearching ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Searching...</Text>
            </View>
          ) : results.length > 0 ? (
            <FlatList
              data={results}
              keyExtractor={(item) => `${item.message.id}-${item.chat.id}`}
              renderItem={renderSearchResult}
              style={styles.resultsList}
              showsVerticalScrollIndicator={false}
            />
          ) : query.length > 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="search" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No Results Found</Text>
              <Text style={styles.emptyText}>
                Try adjusting your search terms or filters
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubbles" size={48} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>Search Messages</Text>
              <Text style={styles.emptyText}>
                Enter a search term to find messages across all your chats
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  filterButton: {
    padding: 4,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: '#333333',
  },
  clearButton: {
    padding: 4,
  },
  filtersContainer: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filtersTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 14,
    color: '#6B7280',
    width: 120,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    marginBottom: 4,
  },
  filterOptionActive: {
    backgroundColor: '#3154A5',
  },
  filterOptionText: {
    fontSize: 12,
    color: '#6B7280',
  },
  filterOptionTextActive: {
    color: '#FFFFFF',
  },
  filterToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  filterToggleActive: {
    backgroundColor: '#3154A5',
  },
  filterToggleText: {
    fontSize: 12,
    color: '#6B7280',
  },
  filterToggleTextActive: {
    color: '#FFFFFF',
  },
  resultsContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  resultsList: {
    flex: 1,
  },
  resultItem: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
  },
  senderName: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
  },
  contextText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 4,
  },
  resultFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  messageTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reactionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  reactionEmoji: {
    fontSize: 12,
    marginRight: 2,
  },
  moreReactions: {
    fontSize: 10,
    color: '#6B7280',
  },
  relevanceScore: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4B5563',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default MessageSearch;
