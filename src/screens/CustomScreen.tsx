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
import SavingStateIndicator from '../components/SavingStateIndicator';
import SavingStateOverlay from '../components/SavingStateOverlay';

interface CustomScreenProps {
  navigation?: any;
}

const CustomScreen: React.FC<CustomScreenProps> = ({ navigation }) => {
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<CustomPage | null>(null);
  const [showSaveOverlay, setShowSaveOverlay] = useState(false);
  const [previewPages, setPreviewPages] = useState<CustomPage[]>([]); // For non-logged-in users

  useEffect(() => {
    if (user?.userId) {
      loadCustomPages();
    } else {
      // Allow preview mode - create temporary pages in memory
      if (previewPages.length === 0) {
        // Create a default preview page
        const previewPage: CustomPage = {
          id: 'preview-1',
          userId: 'preview',
          name: 'My Custom Page',
          description: 'Log in to save your changes',
          icon: 'grid',
          widgets: [],
          order: 0,
          isLocked: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        setPreviewPages([previewPage]);
        setSelectedPage(previewPage);
      }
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
    if (!isAuthenticated) {
      setShowSaveOverlay(true);
      return;
    }
    navigation?.navigate('CustomPageBuilder', { pageId: null });
  };

  const handleEditPage = (page: CustomPage) => {
    if (!isAuthenticated) {
      setShowSaveOverlay(true);
      return;
    }
    navigation?.navigate('CustomPageBuilder', { pageId: page.id });
  };

  const handleLogin = () => {
    setShowSaveOverlay(false);
    // Trigger login modal from AppHeader
    // The navigation will handle showing login
  };

  const handlePageSelect = (page: CustomPage) => {
    setSelectedPage(page);
  };

  const displayPages = isAuthenticated ? customPages : previewPages;
  const displaySelectedPage = isAuthenticated ? selectedPage : (previewPages[0] || null);

  if (!displaySelectedPage && displayPages.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <GlobalClaudeSearchBar screenName="Custom" />
        {!isAuthenticated && (
          <SavingStateIndicator 
            onLogin={handleLogin}
            message="Log in to save your custom pages"
            showFullBanner={true}
          />
        )}
        <View style={styles.emptyState}>
          <Ionicons name="grid-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
            {isAuthenticated ? 'No Custom Pages Yet' : 'Create Your Custom Page'}
          </Text>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            {isAuthenticated 
              ? 'Create your first custom page to get started'
              : 'Explore and design your custom page. Log in to save your work.'}
          </Text>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => navigation?.navigate('CustomPageBuilder')}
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
        <SavingStateOverlay
          visible={showSaveOverlay}
          onLogin={handleLogin}
          message="Log in to save your custom page"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <GlobalClaudeSearchBar screenName="Custom" />
      
      {!isAuthenticated && (
        <SavingStateIndicator 
          onLogin={handleLogin}
          message="Log in to save"
          showFullBanner={true}
        />
      )}
      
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
          onPress={() => navigation?.navigate('CustomPageBuilder')}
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
            {displayPages.map((page) => (
              <TouchableOpacity
                key={page.id}
                style={[
                  styles.pageItem,
                  {
                    backgroundColor:
                      displaySelectedPage?.id === page.id
                        ? theme.colors.primary + '20'
                        : 'transparent',
                  },
                ]}
                onPress={() => setSelectedPage(page)}
              >
                <Ionicons
                  name={(page.icon as any) || 'grid'}
                  size={20}
                  color={
                    displaySelectedPage?.id === page.id ? theme.colors.primary : theme.colors.text
                  }
                />
                <Text
                  style={[
                    styles.pageItemText,
                    {
                      color:
                        displaySelectedPage?.id === page.id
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
            onPress={() => navigation?.navigate('CustomPageBuilder')}
          >
            <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
            <Text style={[styles.newPageText, { color: theme.colors.primary }]}>
              New Page
            </Text>
          </TouchableOpacity>
        </View>

        {/* Page preview/content */}
        <View style={styles.pageContent}>
          {displaySelectedPage && (
            <>
              <View style={styles.pageHeader}>
                <View>
                  <Text style={[styles.pageTitle, { color: theme.colors.text }]}>
                    {displaySelectedPage.name}
                  </Text>
                  {displaySelectedPage.description && (
                    <Text style={[styles.pageDescription, { color: theme.colors.textSecondary }]}>
                      {displaySelectedPage.description}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.editButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => navigation?.navigate('CustomPageBuilder', { pageId: displaySelectedPage.id })}
                >
                  <Ionicons name="create" size={18} color={theme.colors.background} />
                  <Text style={[styles.editButtonText, { color: theme.colors.background }]}>
                    Edit
                  </Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.widgetsPreview}>
                {displaySelectedPage.widgets.length === 0 ? (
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
                    {displaySelectedPage.widgets.length} widget
                    {displaySelectedPage.widgets.length !== 1 ? 's' : ''}
                  </Text>
                )}
              </ScrollView>
            </>
          )}
        </View>
      </View>
      
      <SavingStateOverlay
        visible={showSaveOverlay}
        onLogin={handleLogin}
        message="Log in to save your custom page"
      />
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

