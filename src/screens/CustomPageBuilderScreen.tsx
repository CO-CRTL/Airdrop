import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Dimensions,
  PanResponder,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CustomPageService from '../services/CustomPageService';
import { CustomPage, Widget, WidgetType, WidgetPosition, WidgetStyle, WidgetConfig } from '../types/customPages';
import WidgetFactory from '../components/widgets/WidgetFactory';
import WidgetSidebar from '../components/widgets/WidgetSidebar';
import GlobalClaudeSearchBar from '../components/GlobalClaudeSearchBar';
import ContextAwareClaudeService from '../services/ContextAwareClaudeService';

const contextAwareClaudeService = ContextAwareClaudeService.getInstance();

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const GRID_COLUMNS = 7;
const GRID_ROWS = 4;
const GRID_SIZE = (SCREEN_WIDTH - 64) / GRID_COLUMNS; // Account for padding

interface CustomPageBuilderScreenProps {
  route?: {
    params?: {
      pageId?: string;
    };
  };
  navigation?: any;
}

const CustomPageBuilderScreen: React.FC<CustomPageBuilderScreenProps> = ({
  route,
  navigation,
}) => {
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [currentPage, setCurrentPage] = useState<CustomPage | null>(null);
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedWidget, setSelectedWidget] = useState<Widget | null>(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiQuery, setAiQuery] = useState('');
  const [isAILoading, setIsAILoading] = useState(false);
  const [draggedWidget, setDraggedWidget] = useState<Widget | null>(null);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  const [previewWidgets, setPreviewWidgets] = useState<Widget[]>([]); // For non-logged-in users

  const pageId = route?.params?.pageId;

  useEffect(() => {
    if (isAuthenticated && user?.userId) {
      loadPage();
    } else {
      // Preview mode - allow editing but don't save
      if (previewWidgets.length === 0) {
        // Initialize with empty widgets for preview
        setPreviewWidgets([]);
      }
    }
  }, [user?.userId, pageId, isAuthenticated]);

  const loadPage = async () => {
    if (!user?.userId) return;

    if (pageId) {
      const page = CustomPageService.getCustomPage(pageId);
      if (page) {
        setCurrentPage(page);
        setWidgets(page.widgets);
      }
    } else {
      // Create a new page or show page selector
      const pages = await CustomPageService.loadCustomPages(user.userId);
      if (pages.length > 0) {
        setCurrentPage(pages[0]);
        setWidgets(pages[0].widgets);
      }
    }
  };

  const handleAddWidget = (type: WidgetType) => {
    if (!currentPage || !user?.userId) return;

    const position = CustomPageService.findAvailablePosition(currentPage.id, 2, 1);
    if (!position) {
      Alert.alert('No Space', 'No available space for this widget. Remove some widgets first.');
      return;
    }

    const newWidget: Omit<Widget, 'id' | 'createdAt' | 'updatedAt'> = {
      type,
      position,
      style: {
        backgroundColor: theme.colors.surface,
        textColor: theme.colors.text,
        borderColor: theme.colors.border,
        borderRadius: 12,
        opacity: 1,
      },
      config: {},
      visible: true,
      order: widgets.length,
      title: type.replace('-', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
    };

    CustomPageService.addWidget(user.userId, currentPage.id, newWidget).then((widget) => {
      setWidgets([...widgets, widget]);
      setShowSidebar(false);
    });
  };

  const handleRemoveWidget = async (widgetId: string) => {
    if (!currentPage || !user?.userId) return;

    Alert.alert('Remove Widget', 'Are you sure you want to remove this widget?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await CustomPageService.removeWidget(user.userId, currentPage.id, widgetId);
          setWidgets(widgets.filter((w) => w.id !== widgetId));
          setSelectedWidget(null);
        },
      },
    ]);
  };

  const handleUpdateWidgetStyle = async (style: Partial<WidgetStyle>) => {
    if (!currentPage || !user?.userId || !selectedWidget) return;

    const updated = await CustomPageService.updateWidget(
      user.userId,
      currentPage.id,
      selectedWidget.id,
      { style: { ...selectedWidget.style, ...style } }
    );

    if (updated) {
      setSelectedWidget(updated);
      setWidgets(widgets.map((w) => (w.id === updated.id ? updated : w)));
    }
  };

  const handleUpdateWidgetConfig = async (config: Partial<WidgetConfig>) => {
    if (!currentPage || !user?.userId || !selectedWidget) return;

    const updated = await CustomPageService.updateWidget(
      user.userId,
      currentPage.id,
      selectedWidget.id,
      { config: { ...selectedWidget.config, ...config } }
    );

    if (updated) {
      setSelectedWidget(updated);
      setWidgets(widgets.map((w) => (w.id === updated.id ? updated : w)));
    }
  };

  const handleAICreate = async () => {
    if (!aiQuery.trim() || !user?.userId) return;

    setIsAILoading(true);
    try {
      const prompt = `Create a custom page layout with widgets based on: "${aiQuery}". 
      Return a JSON object with:
      - name: page name
      - description: brief description
      - widgets: array of widget objects with type, title, position (x, y, width, height), and config
      Use widget types: calendar, alarm, weather, map, btc-price, work-messages, restaurant, todo, notes, timer, etc.
      Position should fit in a 7x4 grid (x: 0-6, y: 0-3, width: 1-7, height: 1-4).`;

      // Register screen context first
      await contextAwareClaudeService.registerScreenContext(
        user.userId,
        'CustomPageBuilder',
        'Custom Page Builder'
      );
      
      const response = await contextAwareClaudeService.getContextAwareResponse(
        user.userId,
        prompt,
        true
      );

      if (!response.success || !response.response) {
        throw new Error(response.error || 'Failed to generate page');
      }

      // Parse AI response (simplified - in real implementation, add proper JSON parsing)
      // Try to extract page name and widgets from response
      const pageNameMatch = response.response.match(/name["\s]*:["\s]*["']([^"']+)["']/i);
      const pageName = pageNameMatch ? pageNameMatch[1] : `Custom Page ${Date.now()}`;

      const newPage = await CustomPageService.createCustomPage(
        user.userId,
        pageName,
        aiQuery
      );

      // Add suggested widgets based on query keywords
      const suggestedWidgets: Array<{ type: WidgetType; position: WidgetPosition }> = [];
      
      if (aiQuery.toLowerCase().includes('travel') || aiQuery.toLowerCase().includes('trip')) {
        suggestedWidgets.push(
          { type: 'map', position: { x: 0, y: 0, width: 4, height: 2 } },
          { type: 'calendar', position: { x: 4, y: 0, width: 3, height: 2 } },
          { type: 'weather', position: { x: 0, y: 2, width: 2, height: 1 } },
          { type: 'restaurant', position: { x: 2, y: 2, width: 3, height: 1 } }
        );
      } else if (aiQuery.toLowerCase().includes('morning') || aiQuery.toLowerCase().includes('day')) {
        suggestedWidgets.push(
          { type: 'btc-price', position: { x: 0, y: 0, width: 2, height: 1 } },
          { type: 'work-messages', position: { x: 2, y: 0, width: 3, height: 1 } },
          { type: 'weather', position: { x: 5, y: 0, width: 2, height: 1 } },
          { type: 'calendar', position: { x: 0, y: 1, width: 7, height: 2 } }
        );
      } else {
        // Default widgets
        suggestedWidgets.push(
          { type: 'weather', position: { x: 0, y: 0, width: 2, height: 1 } },
          { type: 'calendar', position: { x: 2, y: 0, width: 3, height: 2 } }
        );
      }

      for (const widgetData of suggestedWidgets) {
        const position = CustomPageService.findAvailablePosition(newPage.id, widgetData.position.width, widgetData.position.height);
        if (position) {
          await CustomPageService.addWidget(user.userId, newPage.id, {
            type: widgetData.type,
            position,
            style: {
              backgroundColor: theme.colors.surface,
              textColor: theme.colors.text,
              borderColor: theme.colors.border,
              borderRadius: 12,
            },
            config: {},
            visible: true,
            order: 0,
          });
        }
      }

      setCurrentPage(newPage);
      await loadPage();
      setShowAIModal(false);
      setAiQuery('');
    } catch (error) {
      console.error('Error creating AI page:', error);
      Alert.alert('Error', 'Failed to create page with AI. Please try again.');
    } finally {
      setIsAILoading(false);
    }
  };

  const renderGrid = () => {
    const gridLines = [];
    for (let i = 0; i <= GRID_COLUMNS; i++) {
      gridLines.push(
        <View
          key={`v-${i}`}
          style={[
            styles.gridLine,
            {
              left: i * GRID_SIZE,
              backgroundColor: theme.colors.border,
            },
          ]}
        />
      );
    }
    for (let i = 0; i <= GRID_ROWS; i++) {
      gridLines.push(
        <View
          key={`h-${i}`}
          style={[
            styles.gridLine,
            {
              top: i * GRID_SIZE,
              width: GRID_COLUMNS * GRID_SIZE,
              backgroundColor: theme.colors.border,
            },
          ]}
        />
      );
    }
    return gridLines;
  };

  const getWidgetPosition = (widget: Widget) => {
    return {
      left: widget.position.x * GRID_SIZE,
      top: widget.position.y * GRID_SIZE,
      width: widget.position.width * GRID_SIZE,
      height: widget.position.height * GRID_SIZE,
    };
  };

  if (!currentPage) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <GlobalClaudeSearchBar screenName="CustomPageBuilder" />
        <View style={styles.emptyState}>
          <Ionicons name="grid-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>
            No custom page selected
          </Text>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => setShowCreateModal(true)}
          >
            <Text style={[styles.createButtonText, { color: theme.colors.background }]}>
              Create New Page
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <GlobalClaudeSearchBar screenName="CustomPageBuilder" />
      
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => navigation?.goBack()}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            {currentPage.name}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => setShowAIModal(true)}
            style={[styles.headerButton, { backgroundColor: theme.colors.primary + '20' }]}
          >
            <Ionicons name="sparkles" size={20} color={theme.colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setIsEditing(!isEditing)}
            style={[
              styles.headerButton,
              {
                backgroundColor: isEditing
                  ? theme.colors.primary
                  : theme.colors.surface,
              },
            ]}
          >
            <Ionicons
              name="create"
              size={20}
              color={isEditing ? theme.colors.background : theme.colors.text}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowSidebar(true)}
            style={[styles.headerButton, { backgroundColor: theme.colors.primary + '20' }]}
          >
            <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Grid Canvas */}
      <ScrollView
        style={styles.canvas}
        contentContainerStyle={[
          styles.canvasContent,
          {
            width: GRID_COLUMNS * GRID_SIZE,
            height: GRID_ROWS * GRID_SIZE,
          },
        ]}
      >
        {/* Grid lines */}
        {isEditing && renderGrid()}

        {/* Widgets */}
        {widgets.map((widget) => (
          <View
            key={widget.id}
            style={[
              styles.widgetContainer,
              getWidgetPosition(widget),
              isEditing && {
                borderWidth: 2,
                borderColor:
                  selectedWidget?.id === widget.id
                    ? theme.colors.primary
                    : theme.colors.border,
                borderStyle: 'dashed',
              },
            ]}
          >
            <WidgetFactory
              widget={widget}
              onPress={() => {
                if (isEditing) {
                  setSelectedWidget(widget);
                  setShowSidebar(true);
                }
              }}
              onLongPress={() => {
                if (isEditing) {
                  setSelectedWidget(widget);
                }
              }}
              onRemove={() => handleRemoveWidget(widget.id)}
              isEditing={isEditing}
            />
          </View>
        ))}
      </ScrollView>

      {/* Widget Sidebar */}
      <WidgetSidebar
        visible={showSidebar}
        selectedWidget={selectedWidget ? { id: selectedWidget.id, type: selectedWidget.type } : null}
        onClose={() => {
          setShowSidebar(false);
          setSelectedWidget(null);
        }}
        onSelectWidget={handleAddWidget}
        onUpdateWidgetStyle={handleUpdateWidgetStyle}
        onUpdateWidgetConfig={handleUpdateWidgetConfig}
      />

      {/* Create Page Modal */}
      <Modal visible={showCreateModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Create Custom Page
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  color: theme.colors.text,
                },
              ]}
              placeholder="Page name"
              placeholderTextColor={theme.colors.textSecondary}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.border }]}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={{ color: theme.colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                onPress={async () => {
                  // Handle create
                  setShowCreateModal(false);
                }}
              >
                <Text style={{ color: theme.colors.background }}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* AI Create Modal */}
      <Modal visible={showAIModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Ask AI to Create Your Page
            </Text>
            <TextInput
              style={[
                styles.modalTextArea,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  color: theme.colors.text,
                },
              ]}
              placeholder="Describe what you want on your custom page... (e.g., 'Travel dashboard with calendar, weather, and map')"
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              numberOfLines={4}
              value={aiQuery}
              onChangeText={setAiQuery}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.border }]}
                onPress={() => {
                  setShowAIModal(false);
                  setAiQuery('');
                }}
              >
                <Text style={{ color: theme.colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  {
                    backgroundColor: theme.colors.primary,
                    opacity: isAILoading ? 0.5 : 1,
                  },
                ]}
                onPress={handleAICreate}
                disabled={isAILoading}
              >
                <Text style={{ color: theme.colors.background }}>
                  {isAILoading ? 'Creating...' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  emptyText: {
    fontSize: 18,
    marginTop: 16,
    marginBottom: 24,
  },
  createButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerButton: {
    padding: 8,
    borderRadius: 8,
  },
  canvas: {
    flex: 1,
  },
  canvasContent: {
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    opacity: 0.2,
  },
  widgetContainer: {
    position: 'absolute',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalTextArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
});

export default CustomPageBuilderScreen;

