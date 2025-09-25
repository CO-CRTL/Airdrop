import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ChatHeaderProps {
  onSearch: (query: string) => void;
  onSettings: () => void;
  onGroupManagement: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isSearchVisible: boolean;
  onToggleSearch: () => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  onSearch,
  onSettings,
  onGroupManagement,
  searchQuery,
  onSearchChange,
  isSearchVisible,
  onToggleSearch,
}) => {
  const [showSearchModal, setShowSearchModal] = useState(false);

  const handleSearch = () => {
    onSearch(searchQuery);
    setShowSearchModal(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Chat</Text>
        
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onToggleSearch}
          >
            <Ionicons name="search" size={24} color="#3154A5" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onGroupManagement}
          >
            <Ionicons name="people" size={24} color="#3154A5" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={onSettings}
          >
            <Ionicons name="settings" size={24} color="#3154A5" />
          </TouchableOpacity>
        </View>
      </View>

      {isSearchVisible && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search messages..."
            value={searchQuery}
            onChangeText={onSearchChange}
            onSubmitEditing={handleSearch}
            autoFocus
          />
          <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSearch}
          >
            <Ionicons name="search" size={20} color="#3154A5" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  searchInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 20,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  searchButton: {
    padding: 8,
    marginLeft: 8,
  },
});

export default ChatHeader;
