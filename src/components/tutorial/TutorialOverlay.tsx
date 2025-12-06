/**
 * Tutorial Overlay Component
 * 
 * Shows tutorial navigation selection and manages tutorial flow
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import navigationDefault from '@react-navigation/native';

interface TutorialPage {
  id: string;
  name: string;
  icon: string;
  route: string;
  description: string;
}

const TUTORIAL_PAGES: TutorialPage[] = [
  {
    id: 'header',
    name: 'Header Showcase',
    icon: 'menu',
    route: 'Landing',
    description: 'Learn about the header features and navigation',
  },
  {
    id: 'creative',
    name: 'Creative',
    icon: 'sparkles',
    route: 'Creative',
    description: 'Explore creative tools and widgets',
  },
  {
    id: 'custom-widgets',
    name: 'Custom Widgets',
    icon: 'grid',
    route: 'Custom',
    description: 'Create and customize your widgets',
  },
  {
    id: 'oauth',
    name: 'OAuth',
    icon: 'key',
    route: 'Settings',
    description: 'Connect OAuth providers and manage connections',
  },
  {
    id: 'wallet',
    name: 'Wallet',
    icon: 'wallet',
    route: 'Wallet',
    description: 'Manage your wallet and view balances',
  },
  {
    id: 'dispenser',
    name: 'Dispenser',
    icon: 'gift',
    route: 'Wallet',
    description: 'Access the dispenser for tokens and rewards',
  },
  {
    id: 'play',
    name: 'Play',
    icon: 'play-circle',
    route: 'Landing',
    description: 'Discover play features and entertainment',
  },
];

interface TutorialOverlayProps {
  visible: boolean;
  onClose: () => void;
  onPageSelect: (page: TutorialPage) => void;
}

const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  visible,
  onClose,
  onPageSelect,
}) => {
  const { theme } = useTheme();
  const [selectedPage, setSelectedPage] = useState<TutorialPage | null>(null);

  const handlePageSelect = (page: TutorialPage) => {
    setSelectedPage(page);
    onPageSelect(page);
  };

  const handleSkip = () => {
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
          {/* Header with Skip button */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Select Tutorial Page
            </Text>
            <TouchableOpacity
              onPress={handleSkip}
              style={styles.skipButton}
            >
              <Text style={[styles.skipText, { color: theme.colors.primary }]}>
                {'>>'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Navigation Bar */}
          <ScrollView style={styles.pagesContainer} showsVerticalScrollIndicator={false}>
            {TUTORIAL_PAGES.map((page) => (
              <TouchableOpacity
                key={page.id}
                style={[
                  styles.pageItem,
                  {
                    backgroundColor:
                      selectedPage?.id === page.id
                        ? theme.colors.primary + '20'
                        : theme.colors.background,
                    borderColor: theme.colors.border,
                  },
                ]}
                onPress={() => handlePageSelect(page)}
              >
                <View style={styles.pageIconContainer}>
                  <Ionicons
                    name={page.icon as any}
                    size={24}
                    color={
                      selectedPage?.id === page.id
                        ? theme.colors.primary
                        : theme.colors.text
                    }
                  />
                </View>
                <View style={styles.pageInfo}>
                  <Text
                    style={[
                      styles.pageName,
                      {
                        color:
                          selectedPage?.id === page.id
                            ? theme.colors.primary
                            : theme.colors.text,
                      },
                    ]}
                  >
                    {page.name}
                  </Text>
                  <Text
                    style={[styles.pageDescription, { color: theme.colors.textSecondary }]}
                  >
                    {page.description}
                  </Text>
                </View>
                {selectedPage?.id === page.id && (
                  <Ionicons
                    name="checkmark-circle"
                    size={24}
                    color={theme.colors.primary}
                  />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Help Text */}
          <View style={styles.helpContainer}>
            <Text style={[styles.helpText, { color: theme.colors.textSecondary }]}>
              Remember: If you ever need help, ask here in the header
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  skipButton: {
    padding: 8,
  },
  skipText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  pagesContainer: {
    maxHeight: 400,
  },
  pageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  pageIconContainer: {
    marginRight: 16,
  },
  pageInfo: {
    flex: 1,
  },
  pageName: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  pageDescription: {
    fontSize: 14,
  },
  helpContainer: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  helpText: {
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default TutorialOverlay;

