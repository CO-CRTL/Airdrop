import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CustomPageService from '../services/CustomPageService';
import { CustomPage } from '../types/customPages';
import GlobalClaudeSearchBar from '../components/GlobalClaudeSearchBar';

interface CustomScreenProps {
  navigation?: any;
}

const CustomScreen: React.FC<CustomScreenProps> = ({ navigation }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<CustomPage | null>(null);

  useEffect(() => {
    if (user?.userId) {
      loadCustomPages();
    }
  }, [user?.userId]);

  const loadCustomPages = async () => {
    if (!user?.userId) return;
    const pages = await CustomPageService.loadCustomPages(user.userId);
    setCustomPages(pages);
    if (pages.length > 0 && !selectedPage) {
      setSelectedPage(pages[0]);
    }
  };

  const handleCreatePage = () => {
    navigation?.navigate('CustomPageBuilder', { pageId: null });
  };

  const handleEditPage = (page: CustomPage) => {
    navigation?.navigate('CustomPageBuilder', { pageId: page.id });
  };

  const handlePageSelect = (page: CustomPage) => {
    setSelectedPage(page);
  };

  if (!selectedPage && customPages.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <GlobalClaudeSearchBar screenName="Custom" />
        <View style={styles.emptyState}>
          <Ionicons name="grid-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            No Custom Pages Yet
          </Text>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Create your first custom page to get started
          </Text>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleCreatePage}
          >
            <Ionicons name="add-circle" size={20} color={theme.colors.background} />
            <Text style={[styles.createButtonText, { color: theme.colors.background }]}>
              Create Custom Page
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.aiButton,
              { backgroundColor: theme.colors.primary + '20', borderColor: theme.colors.primary },
            ]}
            onPress={() => navigation?.navigate('CustomPageBuilder')}
          >
            <Ionicons name="sparkles" size={20} color={theme.colors.primary} />
            <Text style={[styles.aiButtonText, { color: theme.colors.primary }]}>
              Ask AI to Create One
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <GlobalClaudeSearchBar screenName="Custom" />
      
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Custom Pages</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleCreatePage}
        >
          <Ionicons name="add" size={20} color={theme.colors.background} />
        </TouchableOpacity>
      </View>

      {/* Sidebar with page list */}
      <View style={styles.content}>
        <View
          style={[
            styles.sidebar,
            { backgroundColor: theme.colors.surface, borderRightColor: theme.colors.border },
          ]}
        >
          <ScrollView>
            {customPages.map((page) => (
              <TouchableOpacity
                key={page.id}
                style={[
                  styles.pageItem,
                  {
                    backgroundColor:
                      selectedPage?.id === page.id
                        ? theme.colors.primary + '20'
                        : 'transparent',
                  },
                ]}
                onPress={() => handlePageSelect(page)}
              >
                <Ionicons
                  name={(page.icon as any) || 'grid'}
                  size={20}
                  color={
                    selectedPage?.id === page.id ? theme.colors.primary : theme.colors.text
                  }
                />
                <Text
                  style={[
                    styles.pageItemText,
                    {
                      color:
                        selectedPage?.id === page.id
                          ? theme.colors.primary
                          : theme.colors.text,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {page.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity
            style={[styles.newPageButton, { borderColor: theme.colors.border }]}
            onPress={handleCreatePage}
          >
            <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
            <Text style={[styles.newPageText, { color: theme.colors.primary }]}>
              New Page
            </Text>
          </TouchableOpacity>
        </View>

        {/* Page preview/content */}
        <View style={styles.pageContent}>
          {selectedPage && (
            <>
              <View style={styles.pageHeader}>
                <View>
                  <Text style={[styles.pageTitle, { color: theme.colors.text }]}>
                    {selectedPage.name}
                  </Text>
                  {selectedPage.description && (
                    <Text style={[styles.pageDescription, { color: theme.colors.textSecondary }]}>
                      {selectedPage.description}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.editButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => handleEditPage(selectedPage)}
                >
                  <Ionicons name="create" size={18} color={theme.colors.background} />
                  <Text style={[styles.editButtonText, { color: theme.colors.background }]}>
                    Edit
                  </Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.widgetsPreview}>
                {selectedPage.widgets.length === 0 ? (
                  <View style={styles.emptyWidgets}>
                    <Ionicons
                      name="grid-outline"
                      size={48}
                      color={theme.colors.textSecondary}
                    />
                    <Text style={[styles.emptyWidgetsText, { color: theme.colors.textSecondary }]}>
                      No widgets yet. Tap Edit to add widgets.
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.widgetsCount, { color: theme.colors.textSecondary }]}>
                    {selectedPage.widgets.length} widget
                    {selectedPage.widgets.length !== 1 ? 's' : ''}
                  </Text>
                )}
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  aiButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 200,
    borderRightWidth: 1,
  },
  pageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  pageItemText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  newPageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    justifyContent: 'center',
  },
  newPageText: {
    fontSize: 14,
    fontWeight: '600',
  },
  pageContent: {
    flex: 1,
    padding: 16,
  },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  pageDescription: {
    fontSize: 14,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  widgetsPreview: {
    flex: 1,
  },
  emptyWidgets: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyWidgetsText: {
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  widgetsCount: {
    fontSize: 14,
    marginBottom: 16,
  },
});

export default CustomScreen;

