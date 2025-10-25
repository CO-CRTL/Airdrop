import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AtReferenceService, { AtReference, AtReferenceContext } from '../services/AtReferenceService';
import CreditOptimizationService from '../services/CreditOptimizationService';

interface AtReferenceButtonProps {
  onReferenceSelect: (reference: AtReference) => void;
  currentScreen: string;
  placeholder?: string;
}

const AtReferenceButton: React.FC<AtReferenceButtonProps> = ({
  onReferenceSelect,
  currentScreen,
  placeholder = "Type @ to reference..."
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [references, setReferences] = useState<AtReferenceContext | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredReferences, setFilteredReferences] = useState<AtReference[]>([]);
  const [userCredits, setUserCredits] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'friends' | 'oauth' | 'coins' | 'screens'>('all');
  
  const atReferenceService = AtReferenceService.getInstance();
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadReferences();
      loadUserCredits();
    }
  }, [user?.userId, currentScreen]);

  useEffect(() => {
    filterReferences();
  }, [references, searchQuery, selectedCategory]);

  const loadReferences = async () => {
    try {
      const refs = await atReferenceService.getAtReferences(user!.userId, currentScreen);
      setReferences(refs);
    } catch (error) {
      console.error('Error loading references:', error);
    }
  };

  const loadUserCredits = async () => {
    try {
      const credits = await creditService.getUserCredits(user!.userId);
      setUserCredits(credits);
    } catch (error) {
      console.error('Error loading user credits:', error);
    }
  };

  const filterReferences = () => {
    if (!references) return;

    let filtered = references.availableReferences;

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(ref => ref.type === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(ref => 
        ref.name.toLowerCase().includes(query) ||
        ref.displayName.toLowerCase().includes(query) ||
        ref.description?.toLowerCase().includes(query)
      );
    }

    setFilteredReferences(filtered);
  };

  const handleReferencePress = async (reference: AtReference) => {
    if (reference.requiresCredits) {
      if (!userCredits || userCredits.remainingCredits < reference.creditsRequired) {
        Alert.alert(
          'Insufficient Credits',
          `You need ${reference.creditsRequired} credit${reference.creditsRequired !== 1 ? 's' : ''} to use @${reference.displayName}. Would you like to purchase credits?`,
          [
            { text: 'Cancel' },
            { text: 'Purchase Credits', onPress: () => showCreditPurchase() }
          ]
        );
        return;
      }
    }

    // Save reference usage
    await atReferenceService.saveReferenceUsage(user!.userId, reference);
    
    // Call the callback
    onReferenceSelect(reference);
    setShowModal(false);
  };

  const showCreditPurchase = () => {
    Alert.alert(
      'Purchase AI Credits',
      'Choose your payment method:',
      [
        { text: 'Credit Card (Stripe)', onPress: () => purchaseCredits('stripe') },
        { text: 'PayPal', onPress: () => purchaseCredits('paypal') },
        { text: 'Crypto (ADA/SNEK/CO/PY)', onPress: () => purchaseCredits('crypto') },
        { text: 'Cancel' }
      ]
    );
  };

  const purchaseCredits = (method: string) => {
    // This would integrate with payment processing
    Alert.alert('Payment', `Redirecting to ${method} payment...`);
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      'all': 'grid',
      'friends': 'people',
      'oauth': 'key',
      'coins': 'logo-bitcoin',
      'screens': 'phone-portrait'
    };
    return icons[category] || 'grid';
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'all': '#3154A5',
      'friends': '#4CAF50',
      'oauth': '#FF9800',
      'coins': '#FFD700',
      'screens': '#9C27B0'
    };
    return colors[category] || '#3154A5';
  };

  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    button: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#DDD',
    },
    buttonText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 4,
    },
    modal: {
      flex: 1,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      margin: 16,
      borderRadius: 25,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    categoryContainer: {
      flexDirection: 'row',
      paddingHorizontal: 16,
      marginBottom: 16,
    },
    categoryButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      marginRight: 8,
      flexDirection: 'row',
      alignItems: 'center',
    },
    activeCategory: {
      backgroundColor: '#3154A5',
    },
    categoryText: {
      fontSize: 14,
      fontWeight: '600',
      marginLeft: 4,
    },
    activeCategoryText: {
      color: '#FFFFFF',
    },
    inactiveCategoryText: {
      color: isDark ? '#B0B0B0' : '#666666',
    },
    referenceItem: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      marginHorizontal: 16,
      marginBottom: 8,
      borderRadius: 12,
      flexDirection: 'row',
      alignItems: 'center',
    },
    referenceIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    referenceInfo: {
      flex: 1,
    },
    referenceName: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 2,
    },
    referenceDescription: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
    },
    creditsRequired: {
      fontSize: 12,
      color: isDark ? '#FFA500' : '#FF6B35',
      marginTop: 4,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 32,
    },
    emptyText: {
      fontSize: 16,
      color: isDark ? '#B0B0B0' : '#666666',
      textAlign: 'center',
    },
  });

  const categories = [
    { id: 'all', name: 'All', icon: 'grid' },
    { id: 'friends', name: 'Friends', icon: 'people' },
    { id: 'oauth', name: 'OAuth', icon: 'key' },
    { id: 'coins', name: 'Coins', icon: 'logo-bitcoin' },
    { id: 'screens', name: 'Screens', icon: 'phone-portrait' }
  ] as const;

  return (
    <>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setShowModal(true)}
      >
        <Ionicons name="at" size={16} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
        <Text style={styles.buttonText}>@</Text>
      </TouchableOpacity>

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>@ References</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={isDark ? '#B0B0B0' : '#666666'} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search references..."
              placeholderTextColor={isDark ? '#666' : '#999'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryContainer}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  selectedCategory === category.id && styles.activeCategory
                ]}
                onPress={() => setSelectedCategory(category.id)}
              >
                <Ionicons
                  name={category.icon as any}
                  size={16}
                  color={selectedCategory === category.id ? '#FFFFFF' : (isDark ? '#B0B0B0' : '#666666')}
                />
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === category.id ? styles.activeCategoryText : styles.inactiveCategoryText
                  ]}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView style={{ flex: 1 }}>
            {filteredReferences.length > 0 ? (
              filteredReferences.map((reference) => (
                <TouchableOpacity
                  key={reference.id}
                  style={styles.referenceItem}
                  onPress={() => handleReferencePress(reference)}
                >
                  <View style={[styles.referenceIcon, { backgroundColor: reference.color }]}>
                    <Ionicons name={reference.icon as any} size={20} color="#FFFFFF" />
                  </View>
                  <View style={styles.referenceInfo}>
                    <Text style={styles.referenceName}>@{reference.displayName}</Text>
                    <Text style={styles.referenceDescription}>{reference.description}</Text>
                    {reference.requiresCredits && (
                      <Text style={styles.creditsRequired}>
                        {reference.creditsRequired} credit{reference.creditsRequired !== 1 ? 's' : ''} required
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="search" size={48} color={isDark ? '#B0B0B0' : '#666666'} />
                <Text style={styles.emptyText}>No references found</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
};

export default AtReferenceButton;
