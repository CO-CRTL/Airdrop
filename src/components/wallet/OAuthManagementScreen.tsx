import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  TextInput,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import OAuthTokenMintingService, {
  OAuthTokenMint,
  OAuthTokenMesh,
  FracturedToken,
} from '../../services/OAuthTokenMintingService';

interface OAuthManagementScreenProps {
  visible: boolean;
  onClose: () => void;
  oauthProvider: string;
  walletAddress: string;
}

const OAuthManagementScreen: React.FC<OAuthManagementScreenProps> = ({
  visible,
  onClose,
  oauthProvider,
  walletAddress,
}) => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<'overview' | 'tokens' | 'mesh' | 'settings'>('overview');
  const [tokens, setTokens] = useState<OAuthTokenMint[]>([]);
  const [meshes, setMeshes] = useState<OAuthTokenMesh[]>([]);
  const [fracturedTokens, setFracturedTokens] = useState<FracturedToken[]>([]);
  const [selectedToken, setSelectedToken] = useState<OAuthTokenMint | null>(null);
  const [selectedMesh, setSelectedMesh] = useState<OAuthTokenMesh | null>(null);
  const [showMeshModal, setShowMeshModal] = useState(false);
  const [showFractureModal, setShowFractureModal] = useState(false);
  const [meshName, setMeshName] = useState('');
  const [fractureCount, setFractureCount] = useState('1');

  const oauthService = OAuthTokenMintingService;

  useEffect(() => {
    if (visible && walletAddress) {
      loadData();
    }
  }, [visible, walletAddress]);

  const loadData = async () => {
    try {
      // Get all tokens for this wallet
      const allTokens = oauthService.getOAuthTokensForWallet(walletAddress);
      const providerTokens = allTokens.filter(t => t.oauthProvider === oauthProvider);
      setTokens(providerTokens);

      // Get tokens controlled by head wallet
      const headWalletData = oauthService.getTokensForHeadWallet(walletAddress);
      setMeshes(headWalletData.meshes);
      setFracturedTokens(headWalletData.fracturedTokens);
    } catch (error) {
      console.error('Error loading OAuth management data:', error);
    }
  };

  const handleCreateMesh = async () => {
    if (!meshName.trim() || tokens.length === 0) {
      Alert.alert('Error', 'Please enter a mesh name and ensure you have tokens');
      return;
    }

    const selectedTokenIds = tokens.filter(t => t.headWallet === walletAddress || t.issuerWallet === walletAddress)
      .map(t => t.tokenId)
      .slice(0, 3); // Limit to 3 tokens for demo

    if (selectedTokenIds.length === 0) {
      Alert.alert('Error', 'No tokens available to create mesh');
      return;
    }

    try {
      const result = await oauthService.createMesh({
        name: meshName,
        headWallet: walletAddress,
        oauthTokenIds: selectedTokenIds,
        levels: [
          {
            level: 1,
            wallets: [walletAddress],
            permissions: { drive: true, resources: true },
          },
          {
            level: 2,
            wallets: [],
            permissions: { resources: true },
          },
        ],
        soulBound: false,
        royaltiesEnabled: false,
      });

      if (result.success && result.meshId) {
        Alert.alert('Success', `Mesh "${meshName}" created successfully!`);
        setShowMeshModal(false);
        setMeshName('');
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to create mesh');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create mesh');
    }
  };

  const handleFractureToken = async () => {
    if (!selectedToken) {
      Alert.alert('Error', 'Please select a token to fracture');
      return;
    }

    const count = parseInt(fractureCount);
    if (isNaN(count) || count < 1 || count > 10) {
      Alert.alert('Error', 'Please enter a valid fracture count (1-10)');
      return;
    }

    try {
      const result = await oauthService.fractureToken({
        tokenId: selectedToken.tokenId,
        headWallet: walletAddress,
        fractureCount: count,
        permissions: selectedToken.permissions,
      });

      if (result.success) {
        Alert.alert('Success', `Token fractured into ${count} pieces!`);
        setShowFractureModal(false);
        setFractureCount('1');
        setSelectedToken(null);
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to fracture token');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to fracture token');
    }
  };

  const handleRevokeWallet = async (meshId: string, walletAddress: string, level?: number) => {
    try {
      const result = await oauthService.revokeWalletAccess({
        meshId,
        headWallet: walletAddress,
        walletAddress,
        level,
      });

      if (result.success) {
        Alert.alert('Success', 'Access revoked successfully');
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to revoke access');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to revoke access');
    }
  };

  const handleRevokeLevel = async (meshId: string, level: number) => {
    try {
      const result = await oauthService.revokeLevelAccess({
        meshId,
        headWallet: walletAddress,
        level,
      });

      if (result.success) {
        Alert.alert('Success', `Level ${level} access revoked`);
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to revoke level access');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to revoke level access');
    }
  };

  const handleSetTimer = async (meshId: string, level: number, enabled: boolean, hours?: number) => {
    let expiresAt: Date | undefined;
    if (enabled && hours) {
      expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + hours);
    }

    try {
      const result = await oauthService.setMeshLevelTimer({
        meshId,
        headWallet: walletAddress,
        level,
        enabled,
        expiresAt,
      });

      if (result.success) {
        Alert.alert('Success', `Timer ${enabled ? 'enabled' : 'disabled'}`);
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to set timer');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to set timer');
    }
  };

  const handleSetSoulBound = async (tokenId: string, soulBound: boolean) => {
    try {
      const result = await oauthService.setSoulBound({
        tokenId,
        headWallet: walletAddress,
        soulBound,
      });

      if (result.success) {
        Alert.alert('Success', `Token ${soulBound ? 'set as' : 'removed from'} soul-bound`);
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to set soul-bound');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to set soul-bound');
    }
  };

  const handleConfigureMinting = async (
    tokenId: string,
    allowMinting: boolean,
    royaltiesEnabled?: boolean,
    royaltyPercentage?: number
  ) => {
    try {
      const result = await oauthService.configureMinting({
        tokenId,
        headWallet: walletAddress,
        allowMinting,
        royaltiesEnabled,
        royaltyPercentage,
      });

      if (result.success) {
        Alert.alert('Success', 'Minting configuration updated');
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to configure minting');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to configure minting');
    }
  };

  const renderOverview = () => {
    const stats = {
      totalTokens: tokens.length,
      activeMeshes: meshes.length,
      fracturedTokens: fracturedTokens.length,
      sharedTokens: tokens.filter(t => t.sharedWith.length > 0).length,
    };

    return (
      <ScrollView style={styles.content}>
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="key" size={24} color="#3154A5" />
            <Text style={[styles.statValue, { color: theme.colors.text }]}>{stats.totalTokens}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Total Tokens</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="git-network" size={24} color="#10B981" />
            <Text style={[styles.statValue, { color: theme.colors.text }]}>{stats.activeMeshes}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Active Meshes</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="cut" size={24} color="#F59E0B" />
            <Text style={[styles.statValue, { color: theme.colors.text }]}>{stats.fracturedTokens}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Fractured</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="share" size={24} color="#8B5CF6" />
            <Text style={[styles.statValue, { color: theme.colors.text }]}>{stats.sharedTokens}</Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Shared</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Recent Activity</Text>
          {tokens.slice(0, 5).map((token) => {
            const stats = oauthService.getTokenStatistics(token.tokenId);
            return (
              <View key={token.tokenId} style={[styles.activityItem, { backgroundColor: theme.colors.surface }]}>
                <Ionicons name="key" size={20} color="#3154A5" />
                <View style={styles.activityContent}>
                  <Text style={[styles.activityTitle, { color: theme.colors.text }]}>
                    {token.oauthProvider} Token
                  </Text>
                  <Text style={[styles.activitySub, { color: theme.colors.textSecondary }]}>
                    {stats.shares} shares • {stats.fracturedTokens} fractured
                    {token.meshId && ` • Mesh Level ${token.meshLevel}`}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
              </View>
            );
          })}
        </View>
      </ScrollView>
    );
  };

  const renderTokens = () => {
    return (
      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Active Tokens</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => Alert.alert('Mint Token', 'Minting functionality coming soon')}
            >
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.addButtonText}>Mint</Text>
            </TouchableOpacity>
          </View>

          {tokens.map((token) => {
            const stats = oauthService.getTokenStatistics(token.tokenId);
            return (
              <View key={token.tokenId} style={[styles.tokenCard, { backgroundColor: theme.colors.surface }]}>
                <View style={styles.tokenHeader}>
                  <View style={styles.tokenIcon}>
                    <Ionicons name="key" size={24} color="#3154A5" />
                  </View>
                  <View style={styles.tokenInfo}>
                    <Text style={[styles.tokenTitle, { color: theme.colors.text }]}>
                      {token.oauthProvider} Token
                    </Text>
                    <Text style={[styles.tokenSub, { color: theme.colors.textSecondary }]}>
                      {token.mintedAs.toUpperCase()} • {token.headWallet === walletAddress ? 'Head' : 'Issued'}
                    </Text>
                  </View>
                  {token.soulBound && (
                    <View style={styles.soulBoundBadge}>
                      <Ionicons name="lock-closed" size={16} color="#EF4444" />
                    </View>
                  )}
                </View>

                <View style={styles.tokenStats}>
                  <View style={styles.tokenStat}>
                    <Text style={[styles.tokenStatValue, { color: theme.colors.text }]}>{stats.shares}</Text>
                    <Text style={[styles.tokenStatLabel, { color: theme.colors.textSecondary }]}>Shares</Text>
                  </View>
                  <View style={styles.tokenStat}>
                    <Text style={[styles.tokenStatValue, { color: theme.colors.text }]}>
                      {stats.fracturedTokens}
                    </Text>
                    <Text style={[styles.tokenStatLabel, { color: theme.colors.textSecondary }]}>Fractured</Text>
                  </View>
                  {token.meshId && (
                    <View style={styles.tokenStat}>
                      <Text style={[styles.tokenStatValue, { color: theme.colors.text }]}>Level {token.meshLevel}</Text>
                      <Text style={[styles.tokenStatLabel, { color: theme.colors.textSecondary }]}>Mesh</Text>
                    </View>
                  )}
                </View>

                <View style={styles.tokenActions}>
                  {token.headWallet === walletAddress && (
                    <>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => {
                          setSelectedToken(token);
                          setShowFractureModal(true);
                        }}
                      >
                        <Ionicons name="cut" size={16} color="#F59E0B" />
                        <Text style={[styles.actionButtonText, { color: '#F59E0B' }]}>Fracture</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleSetSoulBound(token.tokenId, !token.soulBound)}
                      >
                        <Ionicons name={token.soulBound ? 'lock-open' : 'lock-closed'} size={16} color="#EF4444" />
                        <Text style={[styles.actionButtonText, { color: '#EF4444' }]}>
                          {token.soulBound ? 'Unbind' : 'Soul-Bound'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => {
                          Alert.prompt(
                            'Configure Minting',
                            'Allow others to mint copies?',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Yes (No Royalties)',
                                onPress: () => handleConfigureMinting(token.tokenId, true, false),
                              },
                              {
                                text: 'Yes (With Royalties)',
                                onPress: () => {
                                  Alert.prompt(
                                    'Royalty Percentage',
                                    'Enter royalty percentage (0-100)',
                                    [
                                      { text: 'Cancel', style: 'cancel' },
                                      {
                                        text: 'Set',
                                        onPress: (percentage) => {
                                          const pct = parseFloat(percentage || '0');
                                          if (!isNaN(pct) && pct >= 0 && pct <= 100) {
                                            handleConfigureMinting(token.tokenId, true, true, pct);
                                          }
                                        },
                                      },
                                    ],
                                    'plain-text',
                                    '5'
                                  );
                                },
                              },
                              {
                                text: 'No',
                                onPress: () => handleConfigureMinting(token.tokenId, false),
                              },
                            ]
                          );
                        }}
                      >
                        <Ionicons name="copy" size={16} color="#8B5CF6" />
                        <Text style={[styles.actionButtonText, { color: '#8B5CF6' }]}>Minting</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    );
  };

  const renderMesh = () => {
    return (
      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Active Meshes</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => setShowMeshModal(true)}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.addButtonText}>Create Mesh</Text>
            </TouchableOpacity>
          </View>

          {meshes.map((mesh) => (
            <View key={mesh.meshId} style={[styles.meshCard, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.meshHeader}>
                <Ionicons name="git-network" size={24} color="#10B981" />
                <View style={styles.meshInfo}>
                  <Text style={[styles.meshTitle, { color: theme.colors.text }]}>{mesh.name}</Text>
                  <Text style={[styles.meshSub, { color: theme.colors.textSecondary }]}>
                    {mesh.oauthTokenIds.length} tokens • {mesh.levels.length} levels
                  </Text>
                </View>
              </View>

              {mesh.levels.map((level) => (
                <View key={level.level} style={styles.levelCard}>
                  <View style={styles.levelHeader}>
                    <Text style={[styles.levelTitle, { color: theme.colors.text }]}>Level {level.level}</Text>
                    <View style={styles.levelActions}>
                      <TouchableOpacity
                        style={styles.levelActionButton}
                        onPress={() => {
                          Alert.prompt(
                            'Set Timer',
                            'Enter hours until expiration',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Disable',
                                onPress: () => handleSetTimer(mesh.meshId, level.level, false),
                              },
                              {
                                text: 'Set',
                                onPress: (hours) => {
                                  const h = parseInt(hours || '0');
                                  if (!isNaN(h) && h > 0) {
                                    handleSetTimer(mesh.meshId, level.level, true, h);
                                  }
                                },
                              },
                            ],
                            'plain-text',
                            '24'
                          );
                        }}
                      >
                        <Ionicons name="time" size={16} color="#F59E0B" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.levelActionButton}
                        onPress={() => {
                          Alert.alert(
                            'Revoke Level',
                            `Revoke access for all wallets in Level ${level.level}?`,
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Revoke',
                                style: 'destructive',
                                onPress: () => handleRevokeLevel(mesh.meshId, level.level),
                              },
                            ]
                          );
                        }}
                      >
                        <Ionicons name="close-circle" size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text style={[styles.levelWallets, { color: theme.colors.textSecondary }]}>
                    {level.wallets.length} wallet{level.wallets.length !== 1 ? 's' : ''}
                  </Text>
                  {level.timerEnabled && level.timerExpiresAt && (
                    <Text style={[styles.timerText, { color: '#F59E0B' }]}>
                      Expires: {new Date(level.timerExpiresAt).toLocaleString()}
                    </Text>
                  )}
                  {level.wallets.map((wallet) => (
                    <View key={wallet} style={styles.walletItem}>
                      <Text style={[styles.walletAddress, { color: theme.colors.text }]}>
                        {wallet.slice(0, 8)}...{wallet.slice(-6)}
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          Alert.alert(
                            'Revoke Access',
                            `Revoke access for this wallet?`,
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Revoke',
                                style: 'destructive',
                                onPress: () => handleRevokeWallet(mesh.meshId, wallet, level.level),
                              },
                            ]
                          );
                        }}
                      >
                        <Ionicons name="close" size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ))}

          {meshes.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="git-network" size={48} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
                No meshes yet. Create one to combine multiple OAuth tokens!
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            {oauthProvider} Management
          </Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
            onPress={() => setActiveTab('overview')}
          >
            <Ionicons
              name="stats-chart"
              size={20}
              color={activeTab === 'overview' ? '#3154A5' : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'overview' ? '#3154A5' : theme.colors.textSecondary },
              ]}
            >
              Overview
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'tokens' && styles.activeTab]}
            onPress={() => setActiveTab('tokens')}
          >
            <Ionicons
              name="key"
              size={20}
              color={activeTab === 'tokens' ? '#3154A5' : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'tokens' ? '#3154A5' : theme.colors.textSecondary },
              ]}
            >
              Tokens
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'mesh' && styles.activeTab]}
            onPress={() => setActiveTab('mesh')}
          >
            <Ionicons
              name="git-network"
              size={20}
              color={activeTab === 'mesh' ? '#3154A5' : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'mesh' ? '#3154A5' : theme.colors.textSecondary },
              ]}
            >
              Mesh
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'tokens' && renderTokens()}
        {activeTab === 'mesh' && renderMesh()}

        {/* Create Mesh Modal */}
        <Modal visible={showMeshModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Create Mesh</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                placeholder="Mesh name"
                placeholderTextColor={theme.colors.textSecondary}
                value={meshName}
                onChangeText={setMeshName}
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalButton} onPress={() => setShowMeshModal(false)}>
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, styles.modalButtonPrimary]} onPress={handleCreateMesh}>
                  <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>Create</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Fracture Token Modal */}
        <Modal visible={showFractureModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Fracture Token</Text>
              <Text style={[styles.modalSubtitle, { color: theme.colors.textSecondary }]}>
                Split token into multiple pieces controlled by head wallet
              </Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                placeholder="Number of pieces (1-10)"
                placeholderTextColor={theme.colors.textSecondary}
                value={fractureCount}
                onChangeText={setFractureCount}
                keyboardType="numeric"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalButton} onPress={() => setShowFractureModal(false)}>
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonPrimary]}
                  onPress={handleFractureToken}
                >
                  <Text style={[styles.modalButtonText, styles.modalButtonTextPrimary]}>Fracture</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  placeholder: {
    width: 32,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statCard: {
    width: '47%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  activitySub: {
    fontSize: 12,
    marginTop: 2,
  },
  tokenCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  tokenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tokenIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F9FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  tokenInfo: {
    flex: 1,
  },
  tokenTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  tokenSub: {
    fontSize: 12,
    marginTop: 2,
  },
  soulBoundBadge: {
    padding: 4,
  },
  tokenStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  tokenStat: {
    alignItems: 'center',
  },
  tokenStatValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  tokenStatLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  tokenActions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  meshCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  meshHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  meshInfo: {
    flex: 1,
    marginLeft: 12,
  },
  meshTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  meshSub: {
    fontSize: 12,
    marginTop: 2,
  },
  levelCard: {
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  levelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  levelTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  levelActions: {
    flexDirection: 'row',
    gap: 8,
  },
  levelActionButton: {
    padding: 4,
  },
  levelWallets: {
    fontSize: 12,
    marginBottom: 8,
  },
  timerText: {
    fontSize: 11,
    marginBottom: 8,
  },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  walletAddress: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
  },
  emptyStateText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    padding: 24,
    borderRadius: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  modalButtonPrimary: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalButtonTextPrimary: {
    color: '#fff',
  },
});

export default OAuthManagementScreen;























