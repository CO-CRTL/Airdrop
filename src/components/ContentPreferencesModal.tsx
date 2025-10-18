import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ContentPreferencesModalProps {
  visible: boolean;
  onClose: () => void;
}

interface ContentPreferences {
  feed: {
    enabled: boolean;
    categories: string[];
  };
  watch: {
    enabled: boolean;
    categories: string[];
  };
  listen: {
    enabled: boolean;
    categories: string[];
  };
  learn: {
    enabled: boolean;
    categories: string[];
  };
}

const ContentPreferencesModal: React.FC<ContentPreferencesModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<ContentPreferences>({
    feed: {
      enabled: true,
      categories: ['all'],
    },
    watch: {
      enabled: true,
      categories: ['all'],
    },
    listen: {
      enabled: true,
      categories: ['all'],
    },
    learn: {
      enabled: true,
      categories: ['all'],
    },
  });

  const contentCategories = {
    feed: [
      { id: 'all', name: 'All Content', icon: 'globe' },
      { id: 'gaming', name: 'Gaming', icon: 'game-controller' },
      { id: 'crypto', name: 'Crypto', icon: 'logo-bitcoin' },
      { id: 'education', name: 'Education', icon: 'school' },
      { id: 'entertainment', name: 'Entertainment', icon: 'musical-notes' },
      { id: 'news', name: 'News', icon: 'newspaper' },
      { id: 'sports', name: 'Sports', icon: 'football' },
    ],
    watch: [
      { id: 'all', name: 'All Videos', icon: 'play-circle' },
      { id: 'tutorials', name: 'Tutorials', icon: 'book' },
      { id: 'gaming', name: 'Gaming', icon: 'game-controller' },
      { id: 'crypto', name: 'Crypto', icon: 'logo-bitcoin' },
      { id: 'entertainment', name: 'Entertainment', icon: 'film' },
      { id: 'sports', name: 'Sports', icon: 'football' },
      { id: 'music', name: 'Music', icon: 'musical-notes' },
    ],
    listen: [
      { id: 'all', name: 'All Audio', icon: 'headset' },
      { id: 'music', name: 'Music', icon: 'musical-notes' },
      { id: 'podcasts', name: 'Podcasts', icon: 'radio' },
      { id: 'audiobooks', name: 'Audiobooks', icon: 'book' },
      { id: 'crypto', name: 'Crypto', icon: 'logo-bitcoin' },
      { id: 'education', name: 'Education', icon: 'school' },
      { id: 'news', name: 'News', icon: 'newspaper' },
    ],
    learn: [
      { id: 'all', name: 'All Courses', icon: 'library' },
      { id: 'coding', name: 'Coding', icon: 'code' },
      { id: 'crypto', name: 'Crypto', icon: 'logo-bitcoin' },
      { id: 'business', name: 'Business', icon: 'briefcase' },
      { id: 'math', name: 'Math', icon: 'calculator' },
      { id: 'science', name: 'Science', icon: 'flask' },
      { id: 'languages', name: 'Languages', icon: 'language' },
    ],
  };

  useEffect(() => {
    if (visible && user?.userId) {
      loadPreferences();
    }
  }, [visible, user?.userId]);

  const loadPreferences = async () => {
    try {
      const data = await AsyncStorage.getItem(`content_preferences_${user!.userId}`);
      if (data) {
        setPreferences(JSON.parse(data));
      }
    } catch (error) {
      console.error('Error loading content preferences:', error);
    }
  };

  const savePreferences = async () => {
    try {
      await AsyncStorage.setItem(
        `content_preferences_${user!.userId}`,
        JSON.stringify(preferences)
      );
    } catch (error) {
      console.error('Error saving content preferences:', error);
    }
  };

  const toggleContentType = (type: keyof ContentPreferences) => {
    setPreferences(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        enabled: !prev[type].enabled,
      },
    }));
  };

  const toggleCategory = (type: keyof ContentPreferences, categoryId: string) => {
    setPreferences(prev => {
      const currentCategories = prev[type].categories;
      const newCategories = currentCategories.includes(categoryId)
        ? currentCategories.filter(id => id !== categoryId)
        : [...currentCategories, categoryId];
      
      return {
        ...prev,
        [type]: {
          ...prev[type],
          categories: newCategories,
        },
      };
    });
  };

  const handleSave = () => {
    savePreferences();
    onClose();
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    section: {
      marginBottom: 24,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
    },
    sectionToggle: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    sectionToggleText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginRight: 8,
    },
    categoriesContainer: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
    },
    categoryItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 6,
      marginBottom: 4,
    },
    categoryItemSelected: {
      backgroundColor: theme.colors.primary + '20',
    },
    categoryIcon: {
      marginRight: 12,
    },
    categoryText: {
      fontSize: 14,
      color: theme.colors.text,
      flex: 1,
    },
    categoryCheckbox: {
      marginLeft: 8,
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 20,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    disabledText: {
      color: theme.colors.textSecondary,
    },
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Content Preferences</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {Object.entries(contentCategories).map(([type, categories]) => (
              <View key={type} style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                  <View style={styles.sectionToggle}>
                    <Text style={styles.sectionToggleText}>Enabled</Text>
                    <Switch
                      value={preferences[type as keyof ContentPreferences].enabled}
                      onValueChange={() => toggleContentType(type as keyof ContentPreferences)}
                      trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                      thumbColor={preferences[type as keyof ContentPreferences].enabled ? '#FFFFFF' : theme.colors.textSecondary}
                    />
                  </View>
                </View>

                {preferences[type as keyof ContentPreferences].enabled && (
                  <View style={styles.categoriesContainer}>
                    {categories.map((category) => (
                      <TouchableOpacity
                        key={category.id}
                        style={[
                          styles.categoryItem,
                          preferences[type as keyof ContentPreferences].categories.includes(category.id) && styles.categoryItemSelected,
                        ]}
                        onPress={() => toggleCategory(type as keyof ContentPreferences, category.id)}
                      >
                        <Ionicons
                          name={category.icon as any}
                          size={20}
                          color={theme.colors.primary}
                          style={styles.categoryIcon}
                        />
                        <Text style={styles.categoryText}>{category.name}</Text>
                        <Ionicons
                          name={
                            preferences[type as keyof ContentPreferences].categories.includes(category.id)
                              ? 'checkmark-circle'
                              : 'ellipse-outline'
                          }
                          size={20}
                          color={
                            preferences[type as keyof ContentPreferences].categories.includes(category.id)
                              ? theme.colors.primary
                              : theme.colors.textSecondary
                          }
                          style={styles.categoryCheckbox}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </ScrollView>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={handleSave}
            >
              <Text style={styles.buttonText}>Save Preferences</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ContentPreferencesModal;

