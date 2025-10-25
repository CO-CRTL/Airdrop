import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import SmartCrossReferenceService from '../services/SmartCrossReferenceService';
import SmartSearchNotification from './SmartSearchNotification';

interface SmartWebSearchBarProps {
  onSearchResult?: (results: any) => void;
  placeholder?: string;
  showClaudeIntegration?: boolean;
}

const SmartWebSearchBar: React.FC<SmartWebSearchBarProps> = ({
  onSearchResult,
  placeholder = "Search the web...",
  showClaudeIntegration = true
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationData, setNotificationData] = useState<any>(null);
  
  const smartCrossReference = SmartCrossReferenceService.getInstance();

  const handleSearch = async () => {
    if (!query.trim() || !user?.userId) return;

    try {
      setIsSearching(true);
      
      // Perform web search with smart cross-reference
      const result = await smartCrossReference.performWebSearch(query, user.userId);
      
      setSearchResults(result.webResults);
      setNotificationData({
        message: result.notification.message,
        action: result.notification.action,
        searchQuery: query,
        webResults: result.webResults,
        userId: user.userId
      });
      setShowNotification(true);
      
      onSearchResult?.(result.webResults);
    } catch (error) {
      console.error('Error performing web search:', error);
      Alert.alert('Search Error', 'Failed to perform web search');
    } finally {
      setIsSearching(false);
    }
  };

  const handleNotificationPress = () => {
    // This will be handled by the SmartSearchNotification component
    console.log('Claude cross-reference requested');
  };

  const handleNotificationClose = () => {
    setShowNotification(false);
    setNotificationData(null);
  };

  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    container: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      margin: 16,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5',
      borderRadius: 25,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: isDark ? '#444' : '#DDD',
    },
    input: {
      flex: 1,
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      paddingVertical: 4,
    },
    searchButton: {
      backgroundColor: '#3154A5',
      borderRadius: 20,
      padding: 8,
      marginLeft: 8,
    },
    claudeButton: {
      backgroundColor: isDark ? '#333' : '#F0F0F0',
      borderRadius: 20,
      padding: 8,
      marginLeft: 4,
    },
    resultsContainer: {
      marginTop: 16,
    },
    resultItem: {
      backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5',
      padding: 12,
      borderRadius: 8,
      marginBottom: 8,
    },
    resultTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 4,
    },
    resultSnippet: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginBottom: 4,
    },
    resultSource: {
      fontSize: 12,
      color: isDark ? '#888' : '#999',
    },
    claudeIntegration: {
      backgroundColor: isDark ? '#333' : '#F0F0F0',
      padding: 12,
      borderRadius: 8,
      marginTop: 16,
      flexDirection: 'row',
      alignItems: 'center',
    },
    claudeText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 8,
      flex: 1,
    },
    loadingContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    loadingText: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 12,
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🌐 Web Search</Text>
      
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={isDark ? '#666' : '#999'}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity 
          style={styles.searchButton} 
          onPress={handleSearch}
          disabled={isSearching}
        >
          <Ionicons 
            name={isSearching ? "hourglass" : "search"} 
            size={20} 
            color="#FFFFFF" 
          />
        </TouchableOpacity>
        {showClaudeIntegration && (
          <TouchableOpacity style={styles.claudeButton}>
            <Ionicons name="bulb" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          </TouchableOpacity>
        )}
      </View>

      {isSearching && (
        <View style={styles.loadingContainer}>
          <Ionicons name="hourglass" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.loadingText}>Searching the web...</Text>
        </View>
      )}

      {searchResults.length > 0 && (
        <View style={styles.resultsContainer}>
          {searchResults.map((result, index) => (
            <View key={index} style={styles.resultItem}>
              <Text style={styles.resultTitle}>{result.title}</Text>
              <Text style={styles.resultSnippet}>{result.snippet}</Text>
              <Text style={styles.resultSource}>{result.source}</Text>
            </View>
          ))}
        </View>
      )}

      {showClaudeIntegration && (
        <View style={styles.claudeIntegration}>
          <Ionicons name="bulb" size={20} color="#FFD700" />
          <Text style={styles.claudeText}>
            Claude can cross-reference your search results for deeper insights
          </Text>
        </View>
      )}

      {notificationData && (
        <SmartSearchNotification
          visible={showNotification}
          message={notificationData.message}
          action={notificationData.action}
          onPress={handleNotificationPress}
          onClose={handleNotificationClose}
          searchQuery={notificationData.searchQuery}
          webResults={notificationData.webResults}
          userId={notificationData.userId}
        />
      )}
    </View>
  );
};

export default SmartWebSearchBar;
