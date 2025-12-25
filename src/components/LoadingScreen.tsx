/**
 * Loading Screen Component
 * Shows cloud compute cost breakdown from usage of platform, collab sites and nodes
 * Platform is free - costs shown are informational via operator
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, Switch, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import UnifiedCloudService from '../services/UnifiedCloudService';
import MultiProviderService from '../services/MultiProviderService';
import CloudComputeQPService from '../services/CloudComputeQPService';
import AudioSettingsService from '../services/AudioSettingsService';
import WalletNodeOperatorService from '../services/WalletNodeOperatorService';
import HotkeyService from '../services/HotkeyService';

interface CloudCostBreakdown {
  platform: {
    storage: number;
    compute: number;
    bandwidth: number;
    total: number;
  };
  collabSites: {
    storage: number;
    compute: number;
    bandwidth: number;
    total: number;
  };
  nodes: {
    storage: number;
    compute: number;
    bandwidth: number;
    total: number;
  };
  grandTotal: number;
}

interface LoadingScreenProps {
  isLoading?: boolean;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ isLoading = true }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [costBreakdown, setCostBreakdown] = useState<CloudCostBreakdown | null>(null);
  const [loadingCosts, setLoadingCosts] = useState(true);
  const [showAudioConfig, setShowAudioConfig] = useState(false);
  const [hasOperatorNodes, setHasOperatorNodes] = useState(false);
  const audioService = AudioSettingsService.getInstance();
  const [audioSettings, setAudioSettings] = useState({
    masterVolume: 75,
    bass: 0,
    treble: 0,
    balance: 0,
    fade: 0,
    aiAutoAdjust: false,
  });

  useEffect(() => {
    if (isLoading) {
      checkOperatorNodes();
      loadCostBreakdown();
    }
  }, [isLoading]);

  useEffect(() => {
    if (isLoading && user?.userId) {
      // Configure hotkeys per page when loading/refreshing
      // This is where hotkeys are applied per page
      const pageId = 'creative'; // Could be dynamic based on current page
      
      const creativeHotkeys = [
        {
          key: 'Ctrl+Shift+L',
          action: 'toggle_left_bar',
          context: 'creative' as const,
          pageId: pageId,
          description: 'Toggle left bar',
        },
        {
          key: 'Ctrl+Shift+R',
          action: 'toggle_right_bar',
          context: 'creative' as const,
          pageId: pageId,
          description: 'Toggle right bar',
        },
        {
          key: 'Ctrl+Shift+H',
          action: 'toggle_hotbar',
          context: 'creative' as const,
          pageId: pageId,
          description: 'Toggle hotbar',
        },
      ];

      // Register hotkeys for Creative page using page-specific method
      creativeHotkeys.forEach(hk => {
        HotkeyService.setPageHotkey(user.userId, pageId, hk);
      });
    }
  }, [isLoading, user?.userId]);

  const checkOperatorNodes = async () => {
    try {
      const operatorService = WalletNodeOperatorService.getInstance();
      if (user?.userId) {
        // Check if user has any operator nodes set up
        // Get wallet address from user or check if any operators exist
        const walletAddress = (user as any).walletAddress || (user as any).cardanoAddress;
        if (walletAddress) {
          const node = operatorService.getWalletNode(walletAddress);
          const hasNodes = node ? node.operators.length > 0 : false;
          setHasOperatorNodes(hasNodes);
        } else {
          setHasOperatorNodes(false);
        }
      } else {
        setHasOperatorNodes(false);
      }
    } catch (error) {
      console.error('Error checking operator nodes:', error);
      setHasOperatorNodes(false);
    }
  };

  const loadCostBreakdown = async () => {
    try {
      setLoadingCosts(true);
      
      // Get cloud cost analysis
      const cloudService = UnifiedCloudService.getInstance();
      const costAnalysis = await cloudService.getUnifiedCostAnalysis();
      
      // Get provider costs
      const providerService = MultiProviderService.getInstance();
      
      // Calculate breakdown by category
      const platformCosts = {
        storage: costAnalysis.byService['storage'] || 0,
        compute: costAnalysis.byService['compute'] || 0,
        bandwidth: costAnalysis.byService['bandwidth'] || 0,
        total: 0,
      };
      platformCosts.total = platformCosts.storage + platformCosts.compute + platformCosts.bandwidth;

      const collabSitesCosts = {
        storage: costAnalysis.byService['collab_storage'] || 0,
        compute: costAnalysis.byService['collab_compute'] || 0,
        bandwidth: costAnalysis.byService['collab_bandwidth'] || 0,
        total: 0,
      };
      collabSitesCosts.total = collabSitesCosts.storage + collabSitesCosts.compute + collabSitesCosts.bandwidth;

      const nodesCosts = {
        storage: costAnalysis.byService['node_storage'] || 0,
        compute: costAnalysis.byService['node_compute'] || 0,
        bandwidth: costAnalysis.byService['node_bandwidth'] || 0,
        total: 0,
      };
      nodesCosts.total = nodesCosts.storage + nodesCosts.compute + nodesCosts.bandwidth;

      const breakdown: CloudCostBreakdown = {
        platform: platformCosts,
        collabSites: collabSitesCosts,
        nodes: nodesCosts,
        grandTotal: platformCosts.total + collabSitesCosts.total + nodesCosts.total,
      };

      setCostBreakdown(breakdown);
    } catch (error) {
      console.error('Error loading cost breakdown:', error);
    } finally {
      setLoadingCosts(false);
    }
  };

  const formatCost = (cost: number): string => {
    if (cost < 0.01) return `$${cost.toFixed(4)}`;
    if (cost < 1) return `$${cost.toFixed(2)}`;
    return `$${cost.toFixed(2)}`;
  };

  if (!isLoading) return null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.loadingSection}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.text }]}>Loading...</Text>
      </View>

      {/* Platform is Free Notice */}
      <View style={[styles.freeNotice, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name="information-circle" size={20} color="#10B981" />
        <Text style={[styles.freeNoticeText, { color: theme.colors.text }]}>
          {hasOperatorNodes 
            ? 'Platform costs shown are informational via operator'
            : 'Platform is Free - Costs will be shown once operator nodes are set up'}
        </Text>
      </View>

      {/* Audio Configuration Section */}
      <TouchableOpacity
        style={[styles.audioConfigToggle, { backgroundColor: theme.colors.surface }]}
        onPress={() => setShowAudioConfig(!showAudioConfig)}
      >
        <Ionicons name="musical-notes" size={20} color={theme.colors.primary} />
        <Text style={[styles.audioConfigTitle, { color: theme.colors.text }]}>Audio Settings</Text>
        <Ionicons
          name={showAudioConfig ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={theme.colors.textSecondary}
        />
      </TouchableOpacity>

      {showAudioConfig && (
        <View style={[styles.audioConfigSection, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.audioRow}>
            <Text style={[styles.audioLabel, { color: theme.colors.text }]}>Master Volume</Text>
            <Text style={[styles.audioValue, { color: theme.colors.text }]}>{audioSettings.masterVolume}%</Text>
          </View>
          <View style={styles.audioRow}>
            <Text style={[styles.audioLabel, { color: theme.colors.text }]}>Bass</Text>
            <Text style={[styles.audioValue, { color: theme.colors.text }]}>{audioSettings.bass}</Text>
          </View>
          <View style={styles.audioRow}>
            <Text style={[styles.audioLabel, { color: theme.colors.text }]}>Treble</Text>
            <Text style={[styles.audioValue, { color: theme.colors.text }]}>{audioSettings.treble}</Text>
          </View>
          <View style={styles.audioRow}>
            <Text style={[styles.audioLabel, { color: theme.colors.text }]}>Balance</Text>
            <Text style={[styles.audioValue, { color: theme.colors.text }]}>{audioSettings.balance}</Text>
          </View>
          <View style={styles.audioRow}>
            <Text style={[styles.audioLabel, { color: theme.colors.text }]}>Fade</Text>
            <Text style={[styles.audioValue, { color: theme.colors.text }]}>{audioSettings.fade}</Text>
          </View>
          <View style={[styles.audioRow, styles.audioToggleRow]}>
            <Text style={[styles.audioLabel, { color: theme.colors.text }]}>AI Auto-Adjust</Text>
            <Switch
              value={audioSettings.aiAutoAdjust}
              onValueChange={(value) => {
                setAudioSettings({ ...audioSettings, aiAutoAdjust: value });
                if (user?.userId) {
                  audioService.updatePageAudioSettings(user.userId, 'global', { aiAutoAdjust: value });
                }
              }}
              trackColor={{ false: '#767577', true: theme.colors.primary }}
            />
          </View>
          <Text style={[styles.audioNote, { color: theme.colors.textSecondary }]}>
            AI can auto-adjust audio based on your device and content
          </Text>
        </View>
      )}

      {/* Cost Breakdown */}
      {loadingCosts ? (
        <View style={styles.costSection}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={[styles.costLoadingText, { color: theme.colors.textSecondary }]}>
            Loading cost breakdown...
          </Text>
        </View>
      ) : costBreakdown ? (
        <ScrollView style={styles.costBreakdown} showsVerticalScrollIndicator={false}>
          {/* Platform Costs */}
          <View style={[styles.costCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.costCardHeader}>
              <Ionicons name="cloud" size={20} color={theme.colors.primary} />
              <Text style={[styles.costCardTitle, { color: theme.colors.text }]}>Platform</Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Storage:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.platform.storage)}
              </Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Compute:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.platform.compute)}
              </Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Bandwidth:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.platform.bandwidth)}
              </Text>
            </View>
            <View style={[styles.costRow, styles.costTotalRow]}>
              <Text style={[styles.costTotalLabel, { color: theme.colors.text }]}>Total:</Text>
              <Text style={[styles.costTotalValue, { color: theme.colors.primary }]}>
                {formatCost(costBreakdown.platform.total)}
              </Text>
            </View>
          </View>

          {/* Collab Sites Costs */}
          <View style={[styles.costCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.costCardHeader}>
              <Ionicons name="people" size={20} color={theme.colors.primary} />
              <Text style={[styles.costCardTitle, { color: theme.colors.text }]}>Collab Sites</Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Storage:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.collabSites.storage)}
              </Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Compute:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.collabSites.compute)}
              </Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Bandwidth:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.collabSites.bandwidth)}
              </Text>
            </View>
            <View style={[styles.costRow, styles.costTotalRow]}>
              <Text style={[styles.costTotalLabel, { color: theme.colors.text }]}>Total:</Text>
              <Text style={[styles.costTotalValue, { color: theme.colors.primary }]}>
                {formatCost(costBreakdown.collabSites.total)}
              </Text>
            </View>
          </View>

          {/* Nodes Costs */}
          <View style={[styles.costCard, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.costCardHeader}>
              <Ionicons name="server" size={20} color={theme.colors.primary} />
              <Text style={[styles.costCardTitle, { color: theme.colors.text }]}>Nodes</Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Storage:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.nodes.storage)}
              </Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Compute:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.nodes.compute)}
              </Text>
            </View>
            <View style={styles.costRow}>
              <Text style={[styles.costLabel, { color: theme.colors.textSecondary }]}>Bandwidth:</Text>
              <Text style={[styles.costValue, { color: theme.colors.text }]}>
                {formatCost(costBreakdown.nodes.bandwidth)}
              </Text>
            </View>
            <View style={[styles.costRow, styles.costTotalRow]}>
              <Text style={[styles.costTotalLabel, { color: theme.colors.text }]}>Total:</Text>
              <Text style={[styles.costTotalValue, { color: theme.colors.primary }]}>
                {formatCost(costBreakdown.nodes.total)}
              </Text>
            </View>
          </View>

          {/* Grand Total */}
          <View style={[styles.grandTotalCard, { backgroundColor: theme.colors.primary + '20' }]}>
            <Text style={[styles.grandTotalLabel, { color: theme.colors.text }]}>Grand Total:</Text>
            <Text style={[styles.grandTotalValue, { color: theme.colors.primary }]}>
              {formatCost(costBreakdown.grandTotal)}
            </Text>
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  loadingSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  freeNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    gap: 8,
  },
  freeNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  costSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  costLoadingText: {
    marginTop: 8,
    fontSize: 12,
  },
  costBreakdown: {
    flex: 1,
  },
  costCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  costCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  costCardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  costLabel: {
    fontSize: 14,
  },
  costValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  costTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
    paddingTop: 8,
  },
  costTotalLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  costTotalValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  grandTotalCard: {
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandTotalLabel: {
    fontSize: 18,
    fontWeight: '600',
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  audioConfigToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 8,
  },
  audioConfigTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  audioConfigSection: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  audioRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  audioToggleRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
    paddingTop: 12,
  },
  audioLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  audioValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  audioNote: {
    fontSize: 12,
    marginTop: 8,
    fontStyle: 'italic',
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

export default LoadingScreen;

