/**
 * Custom Widget Builder
 * Main Creative page interface with Left/Right bars, Hotbar, and Canvas
 * Supports 2D/3D modes, loadouts, visibility controls, and AI task sharing
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Switch,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CreativeLoadoutService, { Loadout, ToolSlot } from '../../services/CreativeLoadoutService';
import CreativeAIService, { Flow } from '../../services/CreativeAIService';
import CustomWidgetScreenService from '../../services/CustomWidgetScreenService';
import OAuthService from '../../services/OAuthService';
import PageManagementPanel from './PageManagementPanel';
import ToolSuitePanel from './ToolSuitePanel';
import Hotbar from './Hotbar';
import LoadoutManager from './LoadoutManager';
import ValidatorNotificationOverlay from '../ValidatorNotificationOverlay';
import HotkeyService from '../../services/HotkeyService';
import { useFocusEffect } from '@react-navigation/native';

interface CustomWidgetBuilderProps {
  screenId?: string;
  onClose?: () => void;
}

const CustomWidgetBuilder: React.FC<CustomWidgetBuilderProps> = ({ screenId, onClose }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [currentLoadout, setCurrentLoadout] = useState<Loadout | null>(null);
  const [showLoadoutManager, setShowLoadoutManager] = useState(false);
  const [showVisibilityModal, setShowVisibilityModal] = useState(false);
  const [visibility, setVisibility] = useState<'private' | 'public' | 'collaborative'>('private');
  const [isSandbox, setIsSandbox] = useState(true);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [leftBarVisible, setLeftBarVisible] = useState(true);
  const [rightBarVisible, setRightBarVisible] = useState(true);
  const [hotbarVisible, setHotbarVisible] = useState(true);
  const [clearCanvasMode, setClearCanvasMode] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d' | 'mixed'>('2d');
  const [currentFlow, setCurrentFlow] = useState<Flow | null>(null);
  const [connectedOAuth, setConnectedOAuth] = useState<string[]>([]);
  const [layoutSwapped, setLayoutSwapped] = useState(false);
  const [leftBarMinimized, setLeftBarMinimized] = useState(false);
  const [rightBarMinimized, setRightBarMinimized] = useState(false);
  const [hotbarMinimized, setHotbarMinimized] = useState(false);

  const loadoutService = CreativeLoadoutService;
  const aiService = CreativeAIService;
  const screenService = CustomWidgetScreenService;
  const oauthService = OAuthService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadInitialData();
    }
  }, [user?.userId]);

  useEffect(() => {
    if (!user?.userId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Ctrl+Shift combinations
      if (e.ctrlKey && e.shiftKey) {
        switch (e.key.toLowerCase()) {
          case 'l':
            e.preventDefault();
            toggleLeftBar();
            break;
          case 'r':
            e.preventDefault();
            toggleRightBar();
            break;
          case 'h':
            e.preventDefault();
            toggleHotbar();
            break;
        }
      }

      // Check for OAuth-specific hotkeys from loadout
      if (currentLoadout && connectedOAuth.length > 0) {
        const hotkeys = HotkeyService.getHotkeys(user.userId);
        const oauthHotkeys = hotkeys.filter(hk => 
          hk.context === 'creative' && 
          currentLoadout.tools.some(tool => 
            tool.oauthProvider && connectedOAuth.includes(tool.oauthProvider)
          )
        );
        
        // Check if pressed key matches any OAuth hotkey
        const matchingHotkey = oauthHotkeys.find(hk => {
          const keyParts = hk.key.toLowerCase().split('+');
          const hasCtrl = keyParts.includes('ctrl') === e.ctrlKey;
          const hasShift = keyParts.includes('shift') === e.shiftKey;
          const keyMatch = keyParts.some(part => 
            part === e.key.toLowerCase() || 
            (part === 'ctrl' && e.ctrlKey) ||
            (part === 'shift' && e.shiftKey)
          );
          return hasCtrl && hasShift && keyMatch;
        });

        if (matchingHotkey) {
          e.preventDefault();
          const result = HotkeyService.executeHotkey(user.userId, matchingHotkey.key, 'creative');
          if (result.success) {
            // Handle OAuth hotkey action
            console.log('OAuth hotkey executed:', result.action);
          }
        }
      }
    };

    // For web/desktop
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [user?.userId, currentLoadout, connectedOAuth]);

  const loadInitialData = async () => {
    if (!user?.userId) return;

    try {
      // Load default loadout
      const defaultLoadout = await loadoutService.getDefaultLoadout(user.userId);
      setCurrentLoadout(defaultLoadout);

      // Load connected OAuth providers
      const providers = await oauthService.getConnectedProviders(user.userId);
      setConnectedOAuth(providers);

      // Load preferences
      const prefs = await loadoutService.getPreferences(user.userId);
      setLeftBarVisible(prefs.leftBarVisible);
      setRightBarVisible(prefs.rightBarVisible);
      setHotbarVisible(prefs.hotbarVisible);
      setVisibility(prefs.visibility);
      setClearCanvasMode(prefs.clearCanvasMode);
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const handleToggleSandbox = async () => {
    if (!isSandbox) {
      // Switching to Live - require password
      setShowPasswordModal(true);
    } else {
      // Switching to Sandbox - no password needed
      setIsSandbox(true);
      if (currentLoadout) {
        await loadoutService.updateLoadout(currentLoadout.id, { isSandbox: true });
      }
    }
  };

  const handlePasswordSubmit = async () => {
    if (!password.trim()) {
      Alert.alert('Error', 'Password required for Live mode');
      return;
    }

    setIsSandbox(false);
    setShowPasswordModal(false);
    
    if (currentLoadout) {
      await loadoutService.updateLoadout(currentLoadout.id, {
        isSandbox: false,
        password: password,
      });
    }

    setPassword('');
  };

  const handleCreateFlow = async () => {
    if (!user?.userId) {
      Alert.alert('Error', 'Please log in to create flows');
      return;
    }

    try {
      const flow = await aiService.createFlow(user.userId, 'New Flow');
      setCurrentFlow(flow);
      Alert.alert('Success', 'Flow created with Claude as default model');
    } catch (error) {
      Alert.alert('Error', 'Failed to create flow');
    }
  };

  const handleShareTask = async (taskId: string) => {
    if (!screenId) {
      Alert.alert('Error', 'No screen selected');
      return;
    }

    try {
      const result = await screenService.shareAITask(screenId, taskId, visibility);
      if (result.success) {
        Alert.alert('Success', 'AI task shared successfully');
      } else {
        Alert.alert('Error', result.error || 'Failed to share task');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to share task');
    }
  };

  const toggleLeftBar = () => {
    if (leftBarVisible) {
      // Use "remove all" system - hide everything, show opacity square
      setLeftBarVisible(false);
      setLeftBarMinimized(true);
    } else {
      setLeftBarVisible(true);
      setLeftBarMinimized(false);
    }
    
    // Save preference
    if (user?.userId && currentLoadout) {
      loadoutService.updatePreferences(user.userId, {
        leftBarVisible: !leftBarVisible,
      });
    }
  };

  const toggleRightBar = () => {
    setRightBarVisible(!rightBarVisible);
    if (user?.userId && currentLoadout) {
      loadoutService.updatePreferences(user.userId, {
        rightBarVisible: !rightBarVisible,
      });
    }
  };

  const toggleHotbar = () => {
    setHotbarVisible(!hotbarVisible);
    if (user?.userId && currentLoadout) {
      loadoutService.updatePreferences(user.userId, {
        hotbarVisible: !hotbarVisible,
      });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Validator Notification Overlay - Prominent on top of loadouts */}
      <ValidatorNotificationOverlay visible={true} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => setShowLoadoutManager(true)}>
            <Text style={[styles.loadoutButton, { color: theme.colors.primary }]}>
              +Loadout
            </Text>
          </TouchableOpacity>
          
          {/* Loadout Dropdown */}
          <TouchableOpacity
            style={styles.loadoutSelector}
            onPress={() => setShowLoadoutManager(true)}
          >
            <Text style={[styles.loadoutName, { color: theme.colors.text }]}>
              {currentLoadout?.name || 'Default'}
            </Text>
            <Ionicons name="chevron-down" size={16} color={theme.colors.text} />
          </TouchableOpacity>

          {/* Sandbox/Live Toggle */}
          <View style={styles.sandboxToggle}>
            <Text style={[styles.sandboxLabel, { color: theme.colors.textSecondary }]}>
              {isSandbox ? 'Sandbox' : 'Live'}
            </Text>
            <Switch
              value={!isSandbox}
              onValueChange={handleToggleSandbox}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
            {!isSandbox && (
              <TouchableOpacity onPress={() => setShowPasswordModal(true)}>
                <Ionicons name="lock-closed" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.headerRight}>
          {/* Visibility Dropdown (3rd option) */}
          <TouchableOpacity
            style={styles.visibilityButton}
            onPress={() => setShowVisibilityModal(true)}
          >
            <Ionicons name="eye" size={18} color={theme.colors.text} />
            <Text style={[styles.visibilityText, { color: theme.colors.text }]}>
              {visibility.charAt(0).toUpperCase() + visibility.slice(1)}
            </Text>
          </TouchableOpacity>

          {/* AI Access */}
          <TouchableOpacity style={styles.aiButton}>
            <Ionicons name="sparkles" size={18} color={theme.colors.primary} />
          </TouchableOpacity>

          {onClose && (
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main Content Area */}
      <View style={styles.mainContent}>
        {/* Left Bar - Page Management */}
        {leftBarVisible && (
          <PageManagementPanel
            onCreateFlow={handleCreateFlow}
            onRunStop={(action) => {
              console.log('Run/Stop:', action);
            }}
            currentFlow={currentFlow}
            onMirrorLayout={() => setLayoutSwapped(!layoutSwapped)}
          />
        )}

        {/* Left Bar Minimized - Opacity Square to Restore */}
        {leftBarMinimized && !leftBarVisible && (
          <TouchableOpacity
            style={[styles.minimizedBar, styles.leftMinimizedBar]}
            onPress={toggleLeftBar}
            activeOpacity={0.7}
          >
            <View style={[styles.minimizedSquare, { backgroundColor: theme.colors.surface, opacity: 0.5 }]}>
              <Ionicons name="menu" size={16} color={theme.colors.text} />
            </View>
          </TouchableOpacity>
        )}

        {/* Canvas Area */}
        <View style={[styles.canvasArea, { backgroundColor: theme.colors.background }]}>
          {!layoutSwapped ? (
            <>
              <View style={styles.canvasHeader}>
                <View style={styles.viewModeSelector}>
                  <TouchableOpacity
                    style={[styles.viewModeButton, viewMode === '2d' && styles.viewModeActive]}
                    onPress={() => setViewMode('2d')}
                  >
                    <Text style={[styles.viewModeText, { color: theme.colors.text }]}>2D</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.viewModeButton, viewMode === '3d' && styles.viewModeActive]}
                    onPress={() => setViewMode('3d')}
                  >
                    <Text style={[styles.viewModeText, { color: theme.colors.text }]}>3D</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.viewModeButton, viewMode === 'mixed' && styles.viewModeActive]}
                    onPress={() => setViewMode('mixed')}
                  >
                    <Text style={[styles.viewModeText, { color: theme.colors.text }]}>Mixed</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.clearCanvasButton}
                  onPress={() => setClearCanvasMode(!clearCanvasMode)}
                >
                  <Ionicons
                    name={clearCanvasMode ? 'brush' : 'brush-outline'}
                    size={20}
                    color={theme.colors.text}
                  />
                  <Text style={[styles.clearCanvasText, { color: theme.colors.text }]}>
                    {clearCanvasMode ? 'AI Mode' : 'Clear Canvas'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Canvas Content */}
              <View style={styles.canvas}>
                <Text style={[styles.canvasPlaceholder, { color: theme.colors.textSecondary }]}>
                  Canvas Area - {viewMode.toUpperCase()} Mode
                </Text>
                {currentFlow && (
                  <Text style={[styles.flowInfo, { color: theme.colors.textSecondary }]}>
                    Flow: {currentFlow.name} (Claude default)
                  </Text>
                )}
                
                {/* OAuth Items Display */}
                {connectedOAuth.length > 0 && (
                  <View style={[styles.oauthItemsSection, { backgroundColor: theme.colors.surface }]}>
                    <Text style={[styles.oauthItemsTitle, { color: theme.colors.text }]}>
                      OAuth Items
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {connectedOAuth.map((provider) => (
                        <View 
                          key={provider} 
                          style={[styles.oauthItemCard, { backgroundColor: theme.colors.card }]}
                        >
                          <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                          <Text style={[styles.oauthItemText, { color: theme.colors.text }]}>
                            {provider.charAt(0).toUpperCase() + provider.slice(1)}
                          </Text>
                        </View>
                      ))}
                    </ScrollView>
                    <Text style={[styles.oauthItemsNote, { color: theme.colors.textSecondary }]}>
                      OAuth items, tokens, and coins are displayed here
                    </Text>
                  </View>
                )}
              </View>
            </>
          ) : (
            /* Swapped: Show Tool Suite in header area */
            rightBarVisible && (
              <ToolSuitePanel
                loadout={currentLoadout}
                connectedOAuth={connectedOAuth}
                onToolSelect={(tool) => {
                  console.log('Tool selected:', tool);
                }}
                onClose={toggleRightBar}
              />
            )
          )}
        </View>

        {/* Right Bar - Tool Suite */}
        {rightBarVisible && !layoutSwapped && (
          <ToolSuitePanel
            loadout={currentLoadout}
            connectedOAuth={connectedOAuth}
            onToolSelect={(tool) => {
              console.log('Tool selected:', tool);
            }}
            onClose={toggleRightBar}
          />
        )}
        {layoutSwapped && (
          <View style={[styles.swappedHeader, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.headerLeft}>
              <TouchableOpacity onPress={() => setShowLoadoutManager(true)}>
                <Text style={[styles.loadoutButton, { color: theme.colors.primary }]}>
                  +Loadout
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.loadoutSelector}
                onPress={() => setShowLoadoutManager(true)}
              >
                <Text style={[styles.loadoutName, { color: theme.colors.text }]}>
                  {currentLoadout?.name || 'Default'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={theme.colors.text} />
              </TouchableOpacity>

              <View style={styles.sandboxToggle}>
                <Text style={[styles.sandboxLabel, { color: theme.colors.textSecondary }]}>
                  {isSandbox ? 'Sandbox' : 'Live'}
                </Text>
                <Switch
                  value={!isSandbox}
                  onValueChange={handleToggleSandbox}
                  trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                />
                {!isSandbox && (
                  <TouchableOpacity onPress={() => setShowPasswordModal(true)}>
                    <Ionicons name="lock-closed" size={16} color={theme.colors.primary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <View style={styles.headerRight}>
              <TouchableOpacity
                style={styles.visibilityButton}
                onPress={() => setShowVisibilityModal(true)}
              >
                <Ionicons name="eye" size={18} color={theme.colors.text} />
                <Text style={[styles.visibilityText, { color: theme.colors.text }]}>
                  {visibility.charAt(0).toUpperCase() + visibility.slice(1)}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.aiButton}>
                <Ionicons name="sparkles" size={18} color={theme.colors.primary} />
              </TouchableOpacity>

              {onClose && (
                <TouchableOpacity onPress={onClose}>
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Hotbar */}
      {hotbarVisible && (
        <Hotbar
          tools={currentLoadout?.tools || []}
          connectedOAuth={connectedOAuth}
          onBack={() => console.log('Back')}
          onForward={() => console.log('Forward')}
          onClose={toggleHotbar}
        />
      )}

      {/* Modals */}
      <LoadoutManager
        visible={showLoadoutManager}
        onClose={() => setShowLoadoutManager(false)}
        currentLoadout={currentLoadout}
        onLoadoutSelect={setCurrentLoadout}
      />

      <Modal
        visible={showVisibilityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowVisibilityModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Visibility</Text>
            {screenService.getVisibilityOptions().map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.visibilityOption,
                  visibility === option.value && styles.visibilityOptionActive,
                ]}
                onPress={() => {
                  setVisibility(option.value);
                  setShowVisibilityModal(false);
                }}
              >
                <Text style={[styles.visibilityOptionText, { color: theme.colors.text }]}>
                  {option.label}
                </Text>
                <Text style={[styles.visibilityOptionDesc, { color: theme.colors.textSecondary }]}>
                  {option.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showPasswordModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Enter Password for Live Mode
            </Text>
            <TextInput
              style={[styles.passwordInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              secureTextEntry
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
            />
            <View style={styles.passwordButtons}>
              <TouchableOpacity
                style={[styles.passwordButton, { backgroundColor: theme.colors.border }]}
                onPress={() => {
                  setShowPasswordModal(false);
                  setPassword('');
                }}
              >
                <Text style={{ color: theme.colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.passwordButton, { backgroundColor: theme.colors.primary }]}
                onPress={handlePasswordSubmit}
              >
                <Text style={{ color: '#fff' }}>Submit</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  loadoutButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadoutSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  loadoutName: {
    fontSize: 14,
    fontWeight: '500',
  },
  sandboxToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sandboxLabel: {
    fontSize: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  visibilityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  visibilityText: {
    fontSize: 12,
  },
  aiButton: {
    padding: 4,
  },
  mainContent: {
    flex: 1,
    flexDirection: 'row',
  },
  canvasArea: {
    flex: 1,
  },
  canvasHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  viewModeSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  viewModeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  viewModeActive: {
    backgroundColor: '#3B82F6',
  },
  viewModeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  clearCanvasButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clearCanvasText: {
    fontSize: 12,
  },
  canvas: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  oauthItemsSection: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  oauthItemsTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  oauthItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    marginRight: 8,
    gap: 6,
  },
  oauthItemText: {
    fontSize: 12,
    fontWeight: '500',
  },
  oauthItemsNote: {
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 4,
  },
  canvasPlaceholder: {
    fontSize: 16,
  },
  flowInfo: {
    marginTop: 8,
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  visibilityOption: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  visibilityOptionActive: {
    backgroundColor: '#3B82F620',
  },
  visibilityOptionText: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  visibilityOptionDesc: {
    fontSize: 12,
  },
  passwordInput: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  passwordButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  passwordButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  swappedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  minimizedBar: {
    position: 'absolute',
    zIndex: 1000,
  },
  leftMinimizedBar: {
    left: 0,
    top: '50%',
    transform: [{ translateY: -20 }],
  },
  minimizedSquare: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
});

export default CustomWidgetBuilder;


