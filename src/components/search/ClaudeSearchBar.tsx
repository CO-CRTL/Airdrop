import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  Text
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import ClaudePlusService, { SearchCredits } from '../../services/ClaudePlusService';

interface ClaudeSearchBarProps {
  onSearchResult: (result: string) => void;
  placeholder?: string;
  showCredits?: boolean;
  userId: string;
}

const ClaudeSearchBar: React.FC<ClaudeSearchBarProps> = ({
  onSearchResult,
  placeholder = "Ask Claude anything...",
  showCredits = true,
  userId
}) => {
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [credits, setCredits] = useState<SearchCredits | null>(null);
  const [showCreditPackages, setShowCreditPackages] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  
  const claudePlusService = ClaudePlusService.getInstance();
  const inputRef = useRef<TextInput>(null);

  React.useEffect(() => {
    loadCredits();
  }, [userId]);

  const loadCredits = async () => {
    try {
      const userCredits = await claudePlusService.getUserCredits(userId);
      setCredits(userCredits);
    } catch (error) {
      console.error('Error loading credits:', error);
    }
  };

  const handleSearch = async (useClaudePlus: boolean = true) => {
    if (!query.trim()) return;

    try {
      setIsSearching(true);
      
      // Add to search history
      setSearchHistory(prev => [query, ...prev.slice(0, 9)]); // Keep last 10 searches
      
      const result = await claudePlusService.performSearch(userId, query, useClaudePlus);
      
      if (result.success && result.response) {
        onSearchResult(result.response);
        // Refresh credits after search
        await loadCredits();
      } else {
        if (result.error?.includes('Insufficient credits')) {
          setShowCreditPackages(true);
        } else {
          Alert.alert('Search Error', result.error || 'Failed to perform search');
        }
      }
    } catch (error) {
      console.error('Error performing search:', error);
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleQuickSearch = (searchQuery: string) => {
    setQuery(searchQuery);
    handleSearch(true);
  };

  const handlePurchaseCredits = async (packageId: string) => {
    try {
      const result = await claudePlusService.purchaseCredits(userId, packageId, 'usd');
      
      if (result.success) {
        Alert.alert('Success', 'Credits purchased successfully!');
        setShowCreditPackages(false);
        await loadCredits();
      } else {
        Alert.alert('Error', result.error || 'Failed to purchase credits');
      }
    } catch (error) {
      console.error('Error purchasing credits:', error);
      Alert.alert('Error', 'Failed to purchase credits');
    }
  };

  const renderCreditsInfo = () => {
    if (!showCredits || !credits) return null;

    return (
      <View style={[styles.creditsContainer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.creditsRow}>
          <Text style={[styles.creditsLabel, { color: theme.colors.textSecondary }]}>
            Credits:
          </Text>
          <Text style={[styles.creditsValue, { color: theme.colors.text }]}>
            {credits.totalCredits}
          </Text>
        </View>
        
        <View style={styles.creditsBreakdown}>
          <Text style={[styles.creditItem, { color: theme.colors.textSecondary }]}>
            Active: {credits.activeCredits} • Connect: {credits.connectCredits}
          </Text>
          {credits.purchasedCredits > 0 && (
            <Text style={[styles.creditItem, { color: theme.colors.textSecondary }]}>
              Purchased: {credits.purchasedCredits}
            </Text>
          )}
        </View>
      </View>
    );
  };

  const renderCreditPackages = () => {
    if (!showCreditPackages) return null;

    const packages = claudePlusService.getCreditPackages();

    return (
      <View style={[styles.packagesContainer, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.packagesTitle, { color: theme.colors.text }]}>
          Purchase Claude+ Credits
        </Text>
        
        {packages.map((pkg) => (
          <TouchableOpacity
            key={pkg.id}
            style={[
              styles.packageItem,
              { 
                backgroundColor: theme.colors.surface,
                borderColor: pkg.popular ? theme.colors.primary : theme.colors.border
              }
            ]}
            onPress={() => handlePurchaseCredits(pkg.id)}
          >
            <View style={styles.packageHeader}>
              <Text style={[styles.packageName, { color: theme.colors.text }]}>
                {pkg.name}
              </Text>
              {pkg.popular && (
                <Text style={[styles.popularBadge, { color: theme.colors.primary }]}>
                  POPULAR
                </Text>
              )}
            </View>
            <Text style={[styles.packageDescription, { color: theme.colors.textSecondary }]}>
              {pkg.description}
            </Text>
            <Text style={[styles.packagePrice, { color: theme.colors.primary }]}>
              ${pkg.price}
            </Text>
          </TouchableOpacity>
        ))}
        
        <TouchableOpacity
          style={[styles.cancelButton, { backgroundColor: theme.colors.surface }]}
          onPress={() => setShowCreditPackages(false)}
        >
          <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>
            Cancel
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderSearchHistory = () => {
    if (searchHistory.length === 0) return null;

    return (
      <View style={[styles.historyContainer, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.historyTitle, { color: theme.colors.textSecondary }]}>
          Recent Searches
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {searchHistory.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.historyItem, { backgroundColor: theme.colors.background }]}
              onPress={() => handleQuickSearch(item)}
            >
              <Text style={[styles.historyText, { color: theme.colors.text }]} numberOfLines={1}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {renderCreditsInfo()}
      
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <TextInput
          ref={inputRef}
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textSecondary}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => handleSearch(true)}
          editable={!isSearching}
        />
        
        <TouchableOpacity
          style={[
            styles.searchButton,
            { 
              backgroundColor: credits && credits.totalCredits > 0 
                ? theme.colors.primary 
                : theme.colors.border
            }
          ]}
          onPress={() => handleSearch(true)}
          disabled={isSearching || !query.trim()}
        >
          {isSearching ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.searchButtonText}>🔍</Text>
          )}
        </TouchableOpacity>
      </View>

      {credits && credits.totalCredits === 0 && (
        <TouchableOpacity
          style={[styles.claudeButton, { backgroundColor: theme.colors.surface }]}
          onPress={() => handleSearch(false)}
          disabled={isSearching || !query.trim()}
        >
          <Text style={[styles.claudeButtonText, { color: theme.colors.text }]}>
            Use Regular Claude (Free)
          </Text>
        </TouchableOpacity>
      )}

      {renderSearchHistory()}
      {renderCreditPackages()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 15,
  },
  creditsContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  creditsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  creditsLabel: {
    fontSize: 14,
    marginRight: 8,
  },
  creditsValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  creditsBreakdown: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  creditItem: {
    fontSize: 12,
    marginRight: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    paddingHorizontal: 15,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  searchButtonText: {
    fontSize: 18,
  },
  claudeButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 15,
  },
  claudeButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  historyContainer: {
    marginBottom: 15,
  },
  historyTitle: {
    fontSize: 12,
    marginBottom: 8,
  },
  historyItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
  },
  historyText: {
    fontSize: 12,
  },
  packagesContainer: {
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
  },
  packagesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  packageItem: {
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  packageName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  popularBadge: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  packageDescription: {
    fontSize: 14,
    marginBottom: 8,
  },
  packagePrice: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ClaudeSearchBar;


