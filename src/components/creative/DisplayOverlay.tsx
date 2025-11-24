/**
 * Display Overlay Component
 * Wallet Display overlay for Creative page
 * Similar to Widget overlay - doesn't go green until all on-chain metrics are added
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import ColorPaletteService, { ColorPalette, ThemePreset } from '../../services/ColorPaletteService';
import WalletOptInVotingService from '../../services/WalletOptInVotingService';
import AIColorFlowGenerator from './AIColorFlowGenerator';

interface DisplayOverlayProps {
  visible: boolean;
  onClose: () => void;
  pageId?: string;
  onLoadPage?: (pageId: string) => void;
}

interface OnChainMetric {
  id: string;
  name: string;
  type: 'wallet_address' | 'drep_status' | 'voting_history' | 'certificate' | 'delegation' | 'custom';
  required: boolean;
  added: boolean;
  value?: string;
}

const DisplayOverlay: React.FC<DisplayOverlayProps> = ({
  visible,
  onClose,
  pageId,
  onLoadPage,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [allMetricsAdded, setAllMetricsAdded] = useState(false);
  const [selectedPalette, setSelectedPalette] = useState<ColorPalette | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<ThemePreset>('snek_bright');
  const [colorMode, setColorMode] = useState<'static' | 'rainbow' | 'interactive' | 'flow'>('rainbow');
  const [showPageSelector, setShowPageSelector] = useState(false);
  const [showAIFlowGenerator, setShowAIFlowGenerator] = useState(false);
  const [availablePages, setAvailablePages] = useState<string[]>([]);

  const colorPaletteService = ColorPaletteService.getInstance();
  const votingService = WalletOptInVotingService.getInstance();

  const [onChainMetrics, setOnChainMetrics] = useState<OnChainMetric[]>([
    { id: 'wallet', name: 'Wallet Address', type: 'wallet_address', required: true, added: false },
    { id: 'drep', name: 'DRep Status', type: 'drep_status', required: false, added: false },
    { id: 'voting', name: 'Voting History', type: 'voting_history', required: false, added: false },
    { id: 'certificate', name: 'Certificate', type: 'certificate', required: false, added: false },
    { id: 'delegation', name: 'Delegation Info', type: 'delegation', required: false, added: false },
  ]);

  useEffect(() => {
    if (visible && user?.userId) {
      loadDisplayData();
    }
  }, [visible, user?.userId]);

  const loadDisplayData = async () => {
    if (!user?.userId) return;

    setLoading(true);
    try {
      // Load active palette
      const palette = await colorPaletteService.getActivePalette(pageId);
      setSelectedPalette(palette);
      setSelectedTheme(palette.theme);
      setColorMode(palette.mode);

      // Check on-chain metrics
      if (user.walletAddress) {
        const walletInfo = votingService.getWalletDisplayInfo(user.walletAddress);
        
        setOnChainMetrics(prev => prev.map(metric => {
          switch (metric.type) {
            case 'wallet_address':
              return { ...metric, added: !!user.walletAddress, value: user.walletAddress };
            case 'drep_status':
              return { ...metric, added: walletInfo.isDRep, value: walletInfo.isDRep ? 'DRep' : undefined };
            case 'voting_history':
              return { ...metric, added: (walletInfo.proposalsCollaboratedOn?.length || 0) > 0 };
            case 'certificate':
              return { ...metric, added: !!walletInfo.certificateExpiresAt };
            case 'delegation':
              return { ...metric, added: walletInfo.hasDelegatedElsewhere || !!walletInfo.allocatedDRep };
            default:
              return metric;
          }
        }));

        // Check if all required metrics are added
        const requiredMetrics = onChainMetrics.filter(m => m.required);
        const allRequiredAdded = requiredMetrics.every(m => m.added);
        setAllMetricsAdded(allRequiredAdded);
      }
    } catch (error) {
      console.error('Error loading display data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleThemeChange = async (newTheme: ThemePreset) => {
    if (!user?.userId) return;

    setSelectedTheme(newTheme);
    const themePalette = colorPaletteService.getThemePreset(newTheme);
    
    // Update with current page ID
    const updatedPalette: ColorPalette = {
      ...themePalette,
      pageId,
      mode: colorMode,
    };

    await colorPaletteService.setActivePalette(updatedPalette, pageId);
    setSelectedPalette(updatedPalette);
  };

  const handleColorModeChange = async (newMode: 'static' | 'rainbow' | 'interactive' | 'flow') => {
    if (!user?.userId || !selectedPalette) return;

    setColorMode(newMode);
    const updatedPalette: ColorPalette = {
      ...selectedPalette,
      mode: newMode,
    };

    await colorPaletteService.setActivePalette(updatedPalette, pageId);
    setSelectedPalette(updatedPalette);
  };

  const handleApplyToPage = () => {
    if (!allMetricsAdded) {
      Alert.alert(
        'Incomplete Metrics',
        'Please add all required on-chain metrics before applying the display overlay.'
      );
      return;
    }

    Alert.alert('Success', 'Display overlay applied to page!');
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Wallet Display Overlay
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <ScrollView style={styles.content}>
            {/* On-Chain Metrics Status */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  On-Chain Metrics
                </Text>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: allMetricsAdded ? '#10B981' : '#EF4444' }
                ]}>
                  <Ionicons 
                    name={allMetricsAdded ? "checkmark-circle" : "close-circle"} 
                    size={16} 
                    color="#FFFFFF" 
                  />
                  <Text style={styles.statusText}>
                    {allMetricsAdded ? 'Complete' : 'Incomplete'}
                  </Text>
                </View>
              </View>

              {onChainMetrics.map((metric) => (
                <View key={metric.id} style={styles.metricItem}>
                  <View style={styles.metricInfo}>
                    <Ionicons
                      name={metric.added ? "checkmark-circle" : "ellipse-outline"}
                      size={20}
                      color={metric.added ? '#10B981' : theme.colors.textSecondary}
                    />
                    <Text style={[styles.metricName, { color: theme.colors.text }]}>
                      {metric.name}
                    </Text>
                    {metric.required && (
                      <Text style={[styles.requiredBadge, { color: '#EF4444' }]}>Required</Text>
                    )}
                  </View>
                  {metric.value && (
                    <Text style={[styles.metricValue, { color: theme.colors.textSecondary }]}>
                      {metric.value.slice(0, 20)}...
                    </Text>
                  )}
                </View>
              ))}
            </View>

            {/* Theme Selection */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Theme Preset
              </Text>
              <View style={styles.themeGrid}>
                {(['cursor_dark', 'snek_bright', 'custom'] as ThemePreset[]).map((themeOption) => (
                  <TouchableOpacity
                    key={themeOption}
                    style={[
                      styles.themeCard,
                      selectedTheme === themeOption && styles.themeCardSelected,
                      { borderColor: selectedTheme === themeOption ? theme.colors.primary : theme.colors.border }
                    ]}
                    onPress={() => handleThemeChange(themeOption)}
                  >
                    <Text style={[styles.themeName, { color: theme.colors.text }]}>
                      {themeOption.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Color Mode */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Color Mode
              </Text>
              <View style={styles.modeGrid}>
                {(['static', 'rainbow', 'interactive', 'flow'] as const).map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.modeButton,
                      colorMode === mode && { backgroundColor: theme.colors.primary }
                    ]}
                    onPress={() => handleColorModeChange(mode)}
                  >
                    <Text style={[
                      styles.modeText,
                      { color: colorMode === mode ? '#FFFFFF' : theme.colors.text }
                    ]}>
                      {mode.charAt(0).toUpperCase() + mode.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Page Selector */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Load Existing Page
              </Text>
              <TouchableOpacity
                style={[styles.loadPageButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => setShowPageSelector(true)}
              >
                <Ionicons name="folder-open" size={20} color="#FFFFFF" />
                <Text style={styles.loadPageText}>Load Page for Editing</Text>
              </TouchableOpacity>
            </View>

            {/* AI Flow Generator */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                AI Color Flows
              </Text>
              <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
                Ask AI to generate color flows and apply them to components
              </Text>
              <TouchableOpacity
                style={[styles.aiFlowButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => setShowAIFlowGenerator(true)}
              >
                <Ionicons name="sparkles" size={20} color="#FFFFFF" />
                <Text style={styles.aiFlowButtonText}>Generate AI Flow</Text>
              </TouchableOpacity>
            </View>

            {/* Apply Button */}
            <TouchableOpacity
              style={[
                styles.applyButton,
                { 
                  backgroundColor: allMetricsAdded ? '#10B981' : '#6B7280',
                  opacity: allMetricsAdded ? 1 : 0.6
                }
              ]}
              onPress={handleApplyToPage}
              disabled={!allMetricsAdded}
            >
              <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
              <Text style={styles.applyButtonText}>
                {allMetricsAdded ? 'Apply Display Overlay' : 'Add All Required Metrics'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        <AIColorFlowGenerator
          visible={showAIFlowGenerator}
          onClose={() => setShowAIFlowGenerator(false)}
          pageId={pageId || 'default'}
          onFlowGenerated={() => {
            loadDisplayData();
          }}
        />
      </View>
    </Modal>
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
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  metricItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  metricInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  metricName: {
    fontSize: 14,
    flex: 1,
  },
  requiredBadge: {
    fontSize: 10,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
  },
  themeCard: {
    flex: 1,
    minWidth: '30%',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  themeCardSelected: {
    borderWidth: 3,
  },
  themeName: {
    fontSize: 14,
    fontWeight: '600',
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  modeButton: {
    flex: 1,
    minWidth: '45%',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  modeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadPageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  loadPageText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  applyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 32,
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionDescription: {
    fontSize: 12,
    marginBottom: 12,
  },
  aiFlowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  aiFlowButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default DisplayOverlay;

