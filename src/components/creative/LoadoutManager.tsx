/**
 * Loadout Manager
 * Create and manage loadouts with OAuth tools
 * Select OAuth and tools to quick add to empty grid
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CreativeLoadoutService, { Loadout } from '../../services/CreativeLoadoutService';
import OAuthService from '../../services/OAuthService';
import HotkeyService from '../../services/HotkeyService';
import { OAUTH_PROVIDERS } from '../../config/OAuthProviderConfig';

interface LoadoutManagerProps {
  visible: boolean;
  onClose: () => void;
  currentLoadout: Loadout | null;
  onLoadoutSelect: (loadout: Loadout) => void;
}

const LoadoutManager: React.FC<LoadoutManagerProps> = ({
  visible,
  onClose,
  currentLoadout,
  onLoadoutSelect,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [loadouts, setLoadouts] = useState<Loadout[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newLoadoutName, setNewLoadoutName] = useState('');
  const [connectedOAuth, setConnectedOAuth] = useState<string[]>([]);
  const [showOAuthHotkeys, setShowOAuthHotkeys] = useState(false);
  const [oauthHotkeys, setOauthHotkeys] = useState<Array<{ provider: string; hotkey: string; action: string }>>([]);

  const loadoutService = CreativeLoadoutService;
  const oauthService = OAuthService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      loadLoadouts();
      loadOAuth();
      if (currentLoadout) {
        loadOAuthHotkeys();
      }
    }
  }, [visible, user?.userId, currentLoadout]);

  const loadLoadouts = async () => {
    if (!user?.userId) return;
    try {
      const userLoadouts = await loadoutService.getUserLoadouts(user.userId);
      setLoadouts(userLoadouts);
    } catch (error) {
      console.error('Error loading loadouts:', error);
    }
  };

  const loadOAuth = async () => {
    if (!user?.userId) return;
    try {
      const providers = await oauthService.getConnectedProviders(user.userId);
      setConnectedOAuth(providers);
    } catch (error) {
      console.error('Error loading OAuth:', error);
    }
  };

  const loadOAuthHotkeys = () => {
    if (!user?.userId || !currentLoadout) return;

    // Get OAuth providers from current loadout's tools
    const oauthProvidersInLoadout = new Set<string>();
    currentLoadout.tools.forEach(tool => {
      if (tool.oauthProvider) {
        oauthProvidersInLoadout.add(tool.oauthProvider);
      }
    });

    // Get all hotkeys for user
    const allHotkeys = HotkeyService.getHotkeys(user.userId);
    
    // Filter for OAuth-specific hotkeys that match providers in loadout
    const relevantHotkeys = allHotkeys
      .filter(hk => {
        // Check if hotkey is for a provider in the loadout
        return hk.context === 'creative' && 
               hk.loadoutId === currentLoadout.id &&
               oauthProvidersInLoadout.size > 0;
      })
      .map(hk => {
        // Try to match hotkey to OAuth provider
        const provider = Array.from(oauthProvidersInLoadout).find(p => 
          hk.action.toLowerCase().includes(p.toLowerCase()) ||
          hk.description?.toLowerCase().includes(p.toLowerCase())
        );
        return {
          provider: provider || 'unknown',
          hotkey: hk.key,
          action: hk.action,
        };
      });

    setOauthHotkeys(relevantHotkeys);
  };

  const handleCreateLoadout = async () => {
    if (!user?.userId || !newLoadoutName.trim()) return;

    try {
      const loadout = await loadoutService.createLoadout(user.userId, newLoadoutName, {
        isDefault: loadouts.length === 0,
      });
      setLoadouts([...loadouts, loadout]);
      setNewLoadoutName('');
      setShowCreateModal(false);
      onLoadoutSelect(loadout);
    } catch (error) {
      console.error('Error creating loadout:', error);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Loadouts</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.loadoutList}>
            {loadouts.map((loadout) => (
              <TouchableOpacity
                key={loadout.id}
                style={[
                  styles.loadoutItem,
                  currentLoadout?.id === loadout.id && styles.loadoutItemActive,
                ]}
                onPress={() => {
                  onLoadoutSelect(loadout);
                  onClose();
                }}
              >
                <View style={styles.loadoutInfo}>
                  <Text style={[styles.loadoutName, { color: theme.colors.text }]}>
                    {loadout.name}
                  </Text>
                  {loadout.description && (
                    <Text style={[styles.loadoutDesc, { color: theme.colors.textSecondary }]}>
                      {loadout.description}
                    </Text>
                  )}
                  <Text style={[styles.loadoutMeta, { color: theme.colors.textSecondary }]}>
                    {loadout.tools.length} tools • {loadout.isSandbox ? 'Sandbox' : 'Live'}
                  </Text>
                  {/* Show OAuth hotkeys for current loadout */}
                  {currentLoadout?.id === loadout.id && oauthHotkeys.length > 0 && (
                    <TouchableOpacity
                      style={styles.hotkeysButton}
                      onPress={() => setShowOAuthHotkeys(!showOAuthHotkeys)}
                    >
                      <Ionicons 
                        name={showOAuthHotkeys ? 'chevron-up' : 'chevron-down'} 
                        size={16} 
                        color={theme.colors.primary} 
                      />
                      <Text style={[styles.hotkeysButtonText, { color: theme.colors.primary }]}>
                        OAuth Hotkeys ({oauthHotkeys.length})
                      </Text>
                    </TouchableOpacity>
                  )}
                  {showOAuthHotkeys && currentLoadout?.id === loadout.id && oauthHotkeys.length > 0 && (
                    <View style={styles.hotkeysList}>
                      {oauthHotkeys.map((hk, idx) => {
                        const provider = OAUTH_PROVIDERS.find(p => p.id === hk.provider);
                        return (
                          <View key={idx} style={[styles.hotkeyItem, { backgroundColor: theme.colors.background }]}>
                            <Ionicons 
                              name={provider?.icon as any || 'link'} 
                              size={14} 
                              color={provider?.color || theme.colors.textSecondary} 
                            />
                            <Text style={[styles.hotkeyKey, { color: theme.colors.text }]}>
                              {hk.hotkey}
                            </Text>
                            <Text style={[styles.hotkeyAction, { color: theme.colors.textSecondary }]}>
                              {hk.action}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
                {loadout.isDefault && (
                  <View style={styles.defaultBadge}>
                    <Text style={styles.defaultText}>Default</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => setShowCreateModal(true)}
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.createButtonText}>Create Loadout</Text>
          </TouchableOpacity>

          {/* Create Loadout Modal */}
          <Modal
            visible={showCreateModal}
            transparent
            animationType="fade"
            onRequestClose={() => setShowCreateModal(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={[styles.createModalContent, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.createModalTitle, { color: theme.colors.text }]}>
                  Create New Loadout
                </Text>
                <TextInput
                  style={[styles.createInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                  placeholder="Loadout name"
                  value={newLoadoutName}
                  onChangeText={setNewLoadoutName}
                />
                <Text style={[styles.oauthInfo, { color: theme.colors.textSecondary }]}>
                  Connected OAuth: {connectedOAuth.length > 0 ? connectedOAuth.join(', ') : 'None'}
                </Text>
                <View style={styles.createButtons}>
                  <TouchableOpacity
                    style={[styles.createModalButton, { backgroundColor: theme.colors.border }]}
                    onPress={() => {
                      setShowCreateModal(false);
                      setNewLoadoutName('');
                    }}
                  >
                    <Text style={{ color: theme.colors.text }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.createModalButton, { backgroundColor: theme.colors.primary }]}
                    onPress={handleCreateLoadout}
                  >
                    <Text style={{ color: '#fff' }}>Create</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 12,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  loadoutList: {
    maxHeight: 400,
    marginBottom: 16,
  },
  loadoutItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F3F4F6',
  },
  loadoutItemActive: {
    backgroundColor: '#3B82F620',
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  loadoutInfo: {
    flex: 1,
  },
  loadoutName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  loadoutDesc: {
    fontSize: 12,
    marginBottom: 4,
  },
  loadoutMeta: {
    fontSize: 11,
  },
  defaultBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  defaultText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  createModalContent: {
    width: '80%',
    padding: 20,
    borderRadius: 12,
  },
  createModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  createInput: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  oauthInfo: {
    fontSize: 12,
    marginBottom: 16,
  },
  createButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  createModalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  hotkeysButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingVertical: 4,
  },
  hotkeysButtonText: {
    fontSize: 11,
    fontWeight: '600',
  },
  hotkeysList: {
    marginTop: 8,
    gap: 4,
  },
  hotkeyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 4,
    gap: 6,
  },
  hotkeyKey: {
    fontSize: 10,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  hotkeyAction: {
    fontSize: 10,
    flex: 1,
  },
});

export default LoadoutManager;


