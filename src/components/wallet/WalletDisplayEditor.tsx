/**
 * WalletDisplayEditor - Customize wallet display layout
 * Users can rearrange and resize components, but cannot remove data
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import WalletDisplayLayoutService, {
  ComponentConfig,
  ComponentType,
  ComponentSize,
  DataLevel,
} from '../../services/WalletDisplayLayoutService';
import SoundCustomizationModal from '../queue/SoundCustomizationModal';

interface WalletDisplayEditorProps {
  userId: string;
  onSave?: () => void;
}

const WalletDisplayEditor: React.FC<WalletDisplayEditorProps> = ({
  userId,
  onSave,
}) => {
  const { theme } = useTheme();
  const [layout, setLayout] = useState<any>(null);
  const [selectedComponent, setSelectedComponent] = useState<ComponentConfig | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showOffChainStats, setShowOffChainStats] = useState(true);
  const [showSoundModal, setShowSoundModal] = useState(false);

  useEffect(() => {
    loadLayout();
    loadOffChainStatsSetting();
  }, [userId]);

  const loadOffChainStatsSetting = async () => {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const setting = await AsyncStorage.getItem(`wallet_offchain_stats_${userId}`);
      setShowOffChainStats(setting !== 'false'); // Default to true
    } catch (error) {
      console.error('Error loading off-chain stats setting:', error);
    }
  };

  const handleToggleOffChainStats = async (value: boolean) => {
    try {
      setShowOffChainStats(value);
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(`wallet_offchain_stats_${userId}`, value.toString());
    } catch (error) {
      console.error('Error saving off-chain stats setting:', error);
    }
  };

  const loadLayout = async () => {
    const userLayout = await WalletDisplayLayoutService.getUserLayout(userId);
    if (userLayout) {
      setLayout(userLayout);
    }
  };

  const handleComponentPress = (component: ComponentConfig) => {
    setSelectedComponent(component);
    setIsEditing(true);
  };

  const handleSizeChange = async (componentId: string, newSize: ComponentSize) => {
    if (!layout) return;

    const result = await WalletDisplayLayoutService.updateComponentSize(
      layout.id,
      componentId,
      newSize
    );

    if (result.success) {
      await loadLayout();
      setSelectedComponent(null);
      setIsEditing(false);
    }
  };

  const handlePositionChange = async (componentId: string, direction: 'up' | 'down' | 'left' | 'right') => {
    if (!layout) return;

    const component = layout.components.find((c: ComponentConfig) => c.id === componentId);
    if (!component) return;

    const newPosition = { ...component.position };
    switch (direction) {
      case 'up':
        newPosition.y = Math.max(0, newPosition.y - 1);
        break;
      case 'down':
        newPosition.y += 1;
        break;
      case 'left':
        newPosition.x = Math.max(0, newPosition.x - 1);
        break;
      case 'right':
        newPosition.x += 1;
        break;
    }

    const result = await WalletDisplayLayoutService.updateComponentPosition(
      layout.id,
      componentId,
      newPosition
    );

    if (result.success) {
      await loadLayout();
    }
  };

  const handleToggleExpansion = async (componentId: string) => {
    if (!layout) return;

    const result = await WalletDisplayLayoutService.toggleComponentExpansion(
      layout.id,
      componentId
    );

    if (result.success) {
      await loadLayout();
      setSelectedComponent(null);
      setIsEditing(false);
    }
  };

  const getComponentLabel = (type: ComponentType): string => {
    const labels: Record<ComponentType, string> = {
      balance: 'Balance',
      nfts: 'NFTs',
      tokens: 'Tokens',
      transactions: 'Transactions',
      bazaar_auctions: 'Bazaar Auctions',
      predictions: 'Predictions',
      analytics: 'Analytics',
      activity: 'Activity',
      stats: 'Stats',
      watchlist: 'Watchlist',
    };
    return labels[type] || type;
  };

  const renderComponent = (component: ComponentConfig) => {
    const sizeConfig = WalletDisplayLayoutService.getSizeConfig(component.size);
    const dataConfig = WalletDisplayLayoutService.getComponentDataConfig(component);

    return (
      <TouchableOpacity
        key={component.id}
        style={[
          styles.component,
          {
            left: component.position.x * 100,
            top: component.position.y * 80,
            width: sizeConfig.width * 100,
            height: sizeConfig.height * 80,
            backgroundColor: selectedComponent?.id === component.id
              ? theme.colors.primary + '20'
              : theme.colors.surface,
            borderColor: selectedComponent?.id === component.id
              ? theme.colors.primary
              : theme.colors.border,
          },
        ]}
        onPress={() => handleComponentPress(component)}
      >
        <Text style={[styles.componentTitle, { color: theme.colors.text }]}>
          {getComponentLabel(component.type)}
        </Text>
        <Text style={[styles.componentSize, { color: theme.colors.textSecondary }]}>
          {component.size} • {component.dataLevel}
        </Text>
        {component.expanded && (
          <Text style={[styles.expandedBadge, { color: theme.colors.primary }]}>
            Expanded
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
          Customize Wallet Display
        </Text>
        <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
          Drag to rearrange, tap to resize. Data cannot be removed, only reorganized.
        </Text>
        
        {/* Off-Chain Stats Toggle */}
        <View style={[styles.settingsRow, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.settingInfo}>
            <Ionicons name="stats-chart-outline" size={20} color={theme.colors.primary} />
            <View style={styles.settingText}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                Show Off-Chain Stats
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                Display social media stats, video analytics, and content metrics (optional)
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[
              styles.toggleSwitch,
              {
                backgroundColor: showOffChainStats ? theme.colors.primary : '#9CA3AF',
              },
            ]}
            onPress={() => handleToggleOffChainStats(!showOffChainStats)}
          >
            <View
              style={[
                styles.toggleThumb,
                {
                  transform: [{ translateX: showOffChainStats ? 20 : 0 }],
                },
              ]}
            />
          </TouchableOpacity>
        </View>

        {/* Sound Customization */}
        <TouchableOpacity
          style={[styles.settingsRow, { backgroundColor: theme.colors.surface }]}
          onPress={() => setShowSoundModal(true)}
        >
          <View style={styles.settingInfo}>
            <Ionicons name="musical-notes" size={20} color={theme.colors.primary} />
            <View style={styles.settingText}>
              <Text style={[styles.settingLabel, { color: theme.colors.text }]}>
                Customize Wallet Sounds
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                Set custom sounds for wallet notifications
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.gridContainer}>
        <View style={styles.grid}>
          {layout?.components.map((component: ComponentConfig) => renderComponent(component))}
        </View>
      </ScrollView>

      {isEditing && selectedComponent && (
        <View style={[styles.editPanel, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.editTitle, { color: theme.colors.text }]}>
            Edit {getComponentLabel(selectedComponent.type)}
          </Text>

          <View style={styles.controlGroup}>
            <Text style={[styles.controlLabel, { color: theme.colors.text }]}>Size</Text>
            <View style={styles.sizeButtons}>
              {(['smallest', 'small', 'medium', 'large', 'largest'] as ComponentSize[]).map((size) => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.sizeButton,
                    {
                      backgroundColor: selectedComponent.size === size
                        ? theme.colors.primary
                        : theme.colors.background,
                    },
                  ]}
                  onPress={() => handleSizeChange(selectedComponent.id, size)}
                >
                  <Text
                    style={[
                      styles.sizeButtonText,
                      { color: selectedComponent.size === size ? '#fff' : theme.colors.text },
                    ]}
                  >
                    {size}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.controlGroup}>
            <Text style={[styles.controlLabel, { color: theme.colors.text }]}>Position</Text>
            <View style={styles.positionButtons}>
              <TouchableOpacity
                style={[styles.positionButton, { backgroundColor: theme.colors.background }]}
                onPress={() => handlePositionChange(selectedComponent.id, 'up')}
              >
                <Text style={{ color: theme.colors.text }}>↑</Text>
              </TouchableOpacity>
              <View style={styles.positionRow}>
                <TouchableOpacity
                  style={[styles.positionButton, { backgroundColor: theme.colors.background }]}
                  onPress={() => handlePositionChange(selectedComponent.id, 'left')}
                >
                  <Text style={{ color: theme.colors.text }}>←</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.positionButton, { backgroundColor: theme.colors.background }]}
                  onPress={() => handlePositionChange(selectedComponent.id, 'right')}
                >
                  <Text style={{ color: theme.colors.text }}>→</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[styles.positionButton, { backgroundColor: theme.colors.background }]}
                onPress={() => handlePositionChange(selectedComponent.id, 'down')}
              >
                <Text style={{ color: theme.colors.text }}>↓</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.expandButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => handleToggleExpansion(selectedComponent.id)}
          >
            <Text style={styles.expandButtonText}>
              {selectedComponent.expanded ? 'Collapse' : 'Expand'} (More Data)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.closeButton, { backgroundColor: theme.colors.error }]}
            onPress={() => {
              setIsEditing(false);
              setSelectedComponent(null);
            }}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Sound Customization Modal */}
      <SoundCustomizationModal
        visible={showSoundModal}
        onClose={() => setShowSoundModal(false)}
        type="wallet"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 12,
  },
  gridContainer: {
    flex: 1,
  },
  grid: {
    minHeight: 600,
    position: 'relative',
  },
  component: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  componentTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  componentSize: {
    fontSize: 10,
  },
  expandedBadge: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  editPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    maxHeight: '50%',
  },
  editTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  controlGroup: {
    marginBottom: 16,
  },
  controlLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  sizeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sizeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  sizeButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  positionButtons: {
    alignItems: 'center',
    gap: 8,
  },
  positionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  positionButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  expandButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  closeButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  settingText: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 11,
    lineHeight: 14,
  },
  toggleSwitch: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
});

export default WalletDisplayEditor;

