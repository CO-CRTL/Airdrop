import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import ReferralRedirectService, { ReferralCategory, ReferralLink } from '../../services/ReferralRedirectService';

interface ReferralRedirectModalProps {
  visible: boolean;
  onClose: () => void;
  categoryId?: string;
  searchQuery?: string;
}

const ReferralRedirectModal: React.FC<ReferralRedirectModalProps> = ({
  visible,
  onClose,
  categoryId,
  searchQuery
}) => {
  const { theme } = useTheme();
  const [categories, setCategories] = useState<ReferralCategory[]>([]);
  const [filteredLinks, setFilteredLinks] = useState<ReferralLink[]>([]);
  const [searchText, setSearchText] = useState(searchQuery || '');
  const [selectedCategory, setSelectedCategory] = useState<string>(categoryId || 'exchanges');
  const [isLoading, setIsLoading] = useState(false);

  const referralService = ReferralRedirectService.getInstance();

  useEffect(() => {
    if (visible) {
      loadCategories();
    }
  }, [visible]);

  useEffect(() => {
    filterLinks();
  }, [selectedCategory, searchText]);

  const loadCategories = () => {
    const allCategories = referralService.getCategories();
    setCategories(allCategories);
  };

  const filterLinks = () => {
    let links: ReferralLink[] = [];

    if (searchText.trim()) {
      // Search across all links
      links = referralService.searchReferralLinks(searchText);
    } else {
      // Get links by category
      links = referralService.getLinksByCategory(selectedCategory);
    }

    setFilteredLinks(links);
  };

  const handleOpenLink = async (linkId: string) => {
    setIsLoading(true);
    try {
      const result = await referralService.openReferralLink(linkId);
      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to open link');
      }
    } catch (error) {
      console.error('Error opening referral link:', error);
      Alert.alert('Error', 'Failed to open referral link');
    } finally {
      setIsLoading(false);
    }
  };

  const renderCategoryTabs = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.categoryTabs}
    >
      {categories.map((category) => (
        <TouchableOpacity
          key={category.id}
          style={[
            styles.categoryTab,
            {
              backgroundColor: selectedCategory === category.id 
                ? theme.colors.primary 
                : theme.colors.surface,
              borderColor: selectedCategory === category.id 
                ? theme.colors.primary 
                : theme.colors.border
            }
          ]}
          onPress={() => setSelectedCategory(category.id)}
        >
          <Text style={styles.categoryTabIcon}>{category.icon}</Text>
          <Text style={[
            styles.categoryTabText,
            {
              color: selectedCategory === category.id 
                ? theme.colors.background 
                : theme.colors.text
            }
          ]}>
            {category.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderReferralLink = (link: ReferralLink) => (
    <TouchableOpacity
      key={link.id}
      style={[styles.linkCard, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleOpenLink(link.id)}
      disabled={isLoading}
    >
      <View style={styles.linkHeader}>
        <View style={styles.linkIconContainer}>
          <Text style={styles.linkIcon}>{link.icon}</Text>
        </View>
        <View style={styles.linkInfo}>
          <Text style={[styles.linkName, { color: theme.colors.text }]}>
            {link.name}
          </Text>
          <Text style={[styles.linkDescription, { color: theme.colors.textSecondary }]}>
            {link.description}
          </Text>
        </View>
        <View style={[styles.linkAction, { backgroundColor: link.color }]}>
          <Text style={styles.linkActionText}>Open</Text>
        </View>
      </View>

      <View style={styles.benefitsContainer}>
        <Text style={[styles.benefitsTitle, { color: theme.colors.text }]}>
          Benefits:
        </Text>
        {link.benefits.map((benefit, index) => (
          <Text key={index} style={[styles.benefit, { color: theme.colors.textSecondary }]}>
            • {benefit}
          </Text>
        ))}
      </View>

      {link.disclaimer && (
        <Text style={[styles.disclaimer, { color: theme.colors.textSecondary }]}>
          {link.disclaimer}
        </Text>
      )}
    </TouchableOpacity>
  );

  if (!visible) return null;

  return (
    <View style={[styles.overlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
      <View style={[styles.modal, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            External Services
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={[styles.closeButtonText, { color: theme.colors.text }]}>
              ✕
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <TextInput
            style={[
              styles.searchInput,
              {
                backgroundColor: theme.colors.surface,
                color: theme.colors.text,
                borderColor: theme.colors.border
              }
            ]}
            placeholder="Search services..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        {/* Category Tabs */}
        {!searchText.trim() && renderCategoryTabs()}

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {filteredLinks.length > 0 ? (
            filteredLinks.map(renderReferralLink)
          ) : (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
                {searchText.trim() ? 'No services found' : 'No services available'}
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Disclaimer */}
        <View style={[styles.disclaimerContainer, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.disclaimerText, { color: theme.colors.textSecondary }]}>
            {referralService.getReferralDisclaimer()}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  searchContainer: {
    padding: 16,
  },
  searchInput: {
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  categoryTabs: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
  },
  categoryTabIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  linkCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  linkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  linkIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  linkIcon: {
    fontSize: 20,
  },
  linkInfo: {
    flex: 1,
  },
  linkName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  linkDescription: {
    fontSize: 14,
  },
  linkAction: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  linkActionText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  benefitsContainer: {
    marginBottom: 8,
  },
  benefitsTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  benefit: {
    fontSize: 12,
    marginBottom: 2,
  },
  disclaimer: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
  },
  disclaimerContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  disclaimerText: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default ReferralRedirectModal;
