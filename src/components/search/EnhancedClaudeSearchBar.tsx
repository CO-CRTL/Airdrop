import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  Modal,
  FlatList
} from 'react-native';
import Slider from '@react-native-community/slider';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';
import SpecializedAIService, { AISpecialization, AISpecializationConfig } from '../../services/SpecializedAIService';
import DailyAdvertService from '../../services/DailyAdvertService';

interface EnhancedClaudeSearchBarProps {
  onSearchResult: (result: string, specialization: AISpecialization) => void;
  placeholder?: string;
  showCredits?: boolean;
  userId: string;
}

const EnhancedClaudeSearchBar: React.FC<EnhancedClaudeSearchBarProps> = ({
  onSearchResult,
  placeholder = "Ask Claude anything...",
  showCredits = true,
  userId
}) => {
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [selectedSpecializations, setSelectedSpecializations] = useState<AISpecialization[]>(['claude_plus']);
  const [showSpecializationDropdown, setShowSpecializationDropdown] = useState(false);
  const [showDailyAdvert, setShowDailyAdvert] = useState(false);
  const [advertData, setAdvertData] = useState<any>(null);
  const [searchHistory, setSearchHistory] = useState<Array<{query: string, specialization: AISpecialization}>>([]);
  const [artistImages, setArtistImages] = useState<number>(1);
  const [artistVideoSeconds, setArtistVideoSeconds] = useState<number>(5);
  const [suppressVideoWarnings, setSuppressVideoWarnings] = useState<boolean>(false);
  const [attachedImageUri, setAttachedImageUri] = useState<string | null>(null);
  
  const specializedAIService = SpecializedAIService.getInstance();
  const dailyAdvertService = DailyAdvertService.getInstance();
  const inputRef = useRef<TextInput>(null);

  React.useEffect(() => {
    checkDailyAdvert();
  }, [userId]);

  const checkDailyAdvert = async () => {
    try {
      const result = await dailyAdvertService.shouldShowDailyAdvert(userId);
      if (result.shouldShow && result.advertData) {
        setAdvertData(result.advertData);
        setShowDailyAdvert(true);
      }
    } catch (error) {
      console.error('Error checking daily advert:', error);
    }
  };

  const handleSearch = async () => {
    if (!query.trim() || selectedSpecializations.length === 0) return;

    try {
      setIsSearching(true);
      
      // Add to search history
      setSearchHistory(prev => [
        { query, specialization: selectedSpecializations[0] },
        ...prev.slice(0, 9)
      ]);
      
      // Process with each selected specialization
      for (const specialization of selectedSpecializations) {
        // Prompt override for artist controls
        if (specialization === 'artist') {
          const promptLower = query.toLowerCase();
          const matchSec = promptLower.match(/(\d+)[ ]*s(ec|econd)?/);
          const matchMin = promptLower.match(/(\d+)[ ]*m(in|inute)?/);
          const secondsFromPrompt = matchSec ? parseInt(matchSec[1], 10) : (matchMin ? parseInt(matchMin[1], 10) * 60 : undefined);
          if (secondsFromPrompt && secondsFromPrompt !== artistVideoSeconds) {
            setArtistVideoSeconds(Math.min(60, Math.max(1, secondsFromPrompt)));
          }
          const matchImgs = promptLower.match(/(\d+)[ ]*image/);
          const imgsFromPrompt = matchImgs ? parseInt(matchImgs[1], 10) : undefined;
          if (imgsFromPrompt && imgsFromPrompt !== artistImages) {
            setArtistImages(Math.min(4, Math.max(1, imgsFromPrompt)));
          }

          // Video warnings for >10s
          if (!suppressVideoWarnings && artistVideoSeconds > 10) {
            Alert.alert(
              'Longer Video Warning',
              'Videos longer than 10 seconds use more credits. Continue?',
              [
                { text: 'Cancel', style: 'cancel', onPress: () => {} },
                { text: "Don't remind me", onPress: () => setSuppressVideoWarnings(true) },
                { text: 'Continue', style: 'default' }
              ]
            );
          }
        }

        const result = await specializedAIService.processRequest({
          userId,
          query,
          specialization,
          options: {
            imageCount: specialization === 'artist' ? artistImages : undefined,
            videoDuration: specialization === 'artist' ? artistVideoSeconds : undefined
          }
        });
        
        if (result.success) {
          onSearchResult(result.content, specialization);
        } else {
          Alert.alert('Search Error', result.error || 'Failed to process search');
        }
      }
    } catch (error) {
      console.error('Error performing search:', error);
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleQuickSearch = (searchQuery: string, specialization: AISpecialization) => {
    setQuery(searchQuery);
    setSelectedSpecializations([specialization]);
    handleSearch();
  };

  const toggleSpecialization = (specialization: AISpecialization) => {
    setSelectedSpecializations(prev => {
      if (prev.includes(specialization)) {
        return prev.filter(s => s !== specialization);
      } else {
        return [...prev, specialization];
      }
    });
  };

  const handlePurchaseCredits = async (packageId: string) => {
    try {
      // This would integrate with payment processing
      Alert.alert('Success', 'Credits purchased successfully!');
      setShowDailyAdvert(false);
    } catch (error) {
      console.error('Error purchasing credits:', error);
      Alert.alert('Error', 'Failed to purchase credits');
    }
  };

  const renderSpecializationDropdown = () => {
    const specializations = specializedAIService.getSpecializations();

    return (
      <Modal
        visible={showSpecializationDropdown}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowSpecializationDropdown(false)}
      >
        <View style={[styles.dropdownContainer, { backgroundColor: theme.colors.background }]}>
          <View style={[styles.dropdownHeader, { borderBottomColor: theme.colors.border }]}>
            <TouchableOpacity 
              onPress={() => setShowSpecializationDropdown(false)}
              style={styles.closeButton}
            >
              <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>✕</Text>
            </TouchableOpacity>
            <Text style={[styles.dropdownTitle, { color: theme.colors.text }]}>
              Choose AI Specializations
            </Text>
            <View style={styles.placeholder} />
          </View>
          
          <ScrollView style={styles.specializationList}>
            {specializations.map((spec) => (
              <TouchableOpacity
                key={spec.id}
                style={[
                  styles.specializationItem,
                  { 
                    backgroundColor: selectedSpecializations.includes(spec.id) 
                      ? theme.colors.primary 
                      : theme.colors.surface,
                    borderColor: selectedSpecializations.includes(spec.id) 
                      ? theme.colors.primary 
                      : theme.colors.border
                  }
                ]}
                onPress={() => toggleSpecialization(spec.id)}
              >
                <View style={styles.specializationInfo}>
                  <Text style={styles.specializationIcon}>{spec.icon}</Text>
                  <View style={styles.specializationDetails}>
                    <Text style={[
                      styles.specializationName,
                      { 
                        color: selectedSpecializations.includes(spec.id) 
                          ? theme.colors.background 
                          : theme.colors.text 
                      }
                    ]}>
                      {spec.name}
                    </Text>
                    <Text style={[
                      styles.specializationDescription,
                      { 
                        color: selectedSpecializations.includes(spec.id) 
                          ? theme.colors.background 
                          : theme.colors.textSecondary 
                      }
                    ]}>
                      {spec.description}
                    </Text>
                    <Text style={[
                      styles.specializationCredits,
                      { 
                        color: selectedSpecializations.includes(spec.id) 
                          ? theme.colors.background 
                          : theme.colors.textSecondary 
                      }
                    ]}>
                      {spec.baseCredits} credit{spec.baseCredits !== 1 ? 's' : ''} per use
                    </Text>
                  </View>
                </View>
                {selectedSpecializations.includes(spec.id) && (
                  <Text style={[styles.checkmark, { color: theme.colors.background }]}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    );
  };

  const renderDailyAdvert = () => {
    if (!showDailyAdvert || !advertData) return null;

    return (
      <Modal
        visible={showDailyAdvert}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowDailyAdvert(false)}
      >
        <View style={[styles.advertContainer, { backgroundColor: theme.colors.background }]}>
          <View style={[styles.advertHeader, { borderBottomColor: theme.colors.border }]}>
            <TouchableOpacity 
              onPress={() => setShowDailyAdvert(false)}
              style={styles.closeButton}
            >
              <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>✕</Text>
            </TouchableOpacity>
            <Text style={[styles.advertTitle, { color: theme.colors.text }]}>
              {advertData.title}
            </Text>
            <View style={styles.placeholder} />
          </View>
          
          <ScrollView style={styles.advertContent}>
            <Text style={[styles.advertMessage, { color: theme.colors.text }]}>
              {advertData.message}
            </Text>
            
            <View style={styles.packagesContainer}>
              {advertData.packages.map((pkg: any) => (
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
                    <Text style={styles.packageIcon}>{pkg.icon}</Text>
                    <View style={styles.packageInfo}>
                      <Text style={[styles.packageName, { color: theme.colors.text }]}>
                        {pkg.name}
                      </Text>
                      <Text style={[styles.packageDescription, { color: theme.colors.textSecondary }]}>
                        {pkg.description}
                      </Text>
                    </View>
                    {pkg.popular && (
                      <Text style={[styles.popularBadge, { color: theme.colors.primary }]}>
                        POPULAR
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.packagePrice, { color: theme.colors.primary }]}>
                    ${pkg.price}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </Modal>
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
              onPress={() => handleQuickSearch(item.query, item.specialization)}
            >
              <Text style={[styles.historyIcon, { color: theme.colors.primary }]}>
                {specializedAIService.getSpecializationIcon(item.specialization)}
              </Text>
              <Text style={[styles.historyText, { color: theme.colors.text }]} numberOfLines={1}>
                {item.query}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'We need access to your photos to attach an image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setAttachedImageUri(result.assets[0].uri);
    }
  };

  const renderArtistControls = () => (
    <View style={styles.artistControls}>
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Images (1-4)</Text>
        <Slider
          style={styles.slider}
          minimumValue={1}
          maximumValue={4}
          step={1}
          value={artistImages}
          onValueChange={setArtistImages}
        />
        <Text style={styles.controlValue}>{artistImages}</Text>
      </View>
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Video (1-60s)</Text>
        <Slider
          style={styles.slider}
          minimumValue={1}
          maximumValue={60}
          step={1}
          value={artistVideoSeconds}
          onValueChange={setArtistVideoSeconds}
        />
        <Text style={styles.controlValue}>{artistVideoSeconds}s</Text>
      </View>
      {artistVideoSeconds > 10 && (
        <Text style={styles.warningText}>Warning: Videos longer than 10s cost more credits.</Text>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.specializationButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowSpecializationDropdown(true)}
        >
          <Text style={styles.specializationButtonText}>
            {selectedSpecializations.map(spec => specializedAIService.getSpecializationIcon(spec)).join(' ')}
          </Text>
        </TouchableOpacity>
        
        <TextInput
          ref={inputRef}
          style={[styles.searchInput, { color: theme.colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textSecondary}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          editable={!isSearching}
        />
        
        {/* Camera (Claude+ only) */}
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: selectedSpecializations.includes('claude_plus') ? theme.colors.primary : theme.colors.border }]}
          onPress={pickImage}
          disabled={!selectedSpecializations.includes('claude_plus')}
          accessibilityLabel="Attach photo (Claude+ only)"
        >
          <Text style={styles.iconButtonText}>📷</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.searchButton,
            { backgroundColor: theme.colors.primary }
          ]}
          onPress={handleSearch}
          disabled={isSearching || !query.trim()}
        >
          {isSearching ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.searchButtonText}>🔍</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Artist Advanced Controls (visible when Artist selected) */}
      {selectedSpecializations.includes('artist') && renderArtistControls()}

      {renderSearchHistory()}
      {renderSpecializationDropdown()}
      {renderDailyAdvert()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    paddingHorizontal: 15,
    marginBottom: 10,
  },
  specializationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  specializationButtonText: {
    fontSize: 16,
    color: 'white',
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
  historyContainer: {
    marginBottom: 15,
  },
  artistControls: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  controlLabel: {
    width: 100,
    fontSize: 12,
  },
  slider: {
    flex: 1,
    marginHorizontal: 8,
  },
  controlValue: {
    width: 40,
    textAlign: 'right',
    fontSize: 12,
  },
  warningText: {
    fontSize: 12,
    color: '#f59e0b',
  },
  historyTitle: {
    fontSize: 12,
    marginBottom: 8,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
  },
  historyIcon: {
    fontSize: 12,
    marginRight: 5,
  },
  historyText: {
    fontSize: 12,
  },
  dropdownContainer: {
    flex: 1,
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  dropdownTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 30,
  },
  specializationList: {
    flex: 1,
    padding: 20,
  },
  specializationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  specializationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  specializationIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  specializationDetails: {
    flex: 1,
  },
  specializationName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  specializationDescription: {
    fontSize: 14,
    marginBottom: 2,
  },
  specializationCredits: {
    fontSize: 12,
  },
  checkmark: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  advertContainer: {
    flex: 1,
  },
  advertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  advertTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  advertContent: {
    flex: 1,
    padding: 20,
  },
  advertMessage: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  packagesContainer: {
    marginTop: 10,
  },
  packageItem: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 15,
  },
  packageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  packageIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  packageInfo: {
    flex: 1,
  },
  packageName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  packageDescription: {
    fontSize: 14,
  },
  popularBadge: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  packagePrice: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'right',
  },
});

export default EnhancedClaudeSearchBar;
