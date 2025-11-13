/**
 * Repos Section Component
 * Displays connected GitHub repositories next to Iagon section
 * Allows running repos on your own site (like Iagon)
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import RepoSyncService, { ConnectedRepo } from '../../services/RepoSyncService';
import RepoTradingModal from './RepoTradingModal';
import RepoCertificateService from '../../services/RepoCertificateService';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ReposSectionProps {
  onRepoPress?: (repo: ConnectedRepo) => void;
}

const ReposSection: React.FC<ReposSectionProps> = ({ onRepoPress }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [repos, setRepos] = useState<ConnectedRepo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGitHubConnected, setIsGitHubConnected] = useState(false);
  const [showTradingModal, setShowTradingModal] = useState(false);
  const [selectedRepo, setSelectedRepo] = useState<ConnectedRepo | null>(null);

  useEffect(() => {
    if (user?.userId) {
      checkGitHubConnection();
      loadRepos();
    }
  }, [user?.userId]);

  const checkGitHubConnection = async () => {
    try {
      const githubToken = await AsyncStorage.getItem('oauth_github_token');
      const githubConnected = await AsyncStorage.getItem('oauth_github_connected');
      setIsGitHubConnected(!!(githubToken || githubConnected === 'true'));
    } catch (error) {
      console.error('Error checking GitHub connection:', error);
    }
  };

  const loadRepos = async () => {
    if (!user?.userId) return;

    try {
      setIsLoading(true);
      const connectedRepos = await RepoSyncService.getConnectedRepos(user.userId);
      setRepos(connectedRepos);
    } catch (error) {
      console.error('Error loading repos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnectGitHub = () => {
    Alert.alert(
      'Connect GitHub',
      'Connect your GitHub account to access and manage repositories.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Connect',
          onPress: () => {
            // Navigate to GitHub OAuth
            Alert.alert('Coming Soon', 'GitHub connection will be available soon');
          },
        },
      ]
    );
  };

  const handleRunOnSite = (repo: ConnectedRepo) => {
    Alert.alert(
      'Run Repo on Your Site',
      `Run ${repo.name} on your own site (like Iagon). This allows you to host and deploy the repository.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deploy',
          onPress: () => {
            // Implementation: Deploy repo to user's site
            Alert.alert('Coming Soon', 'Repo deployment feature coming soon');
          },
        },
      ]
    );
  };

  const handleOpenRepo = (repo: ConnectedRepo) => {
    Linking.openURL(repo.url).catch(() => {
      Alert.alert('Error', 'Could not open repository');
    });
  };

  const handleForkRepo = async (repo: ConnectedRepo) => {
    if (!user?.userId) return;

    Alert.alert(
      'Fork Repository',
      `Fork ${repo.name} to create your own copy. You can start your own site whenever.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Fork',
          onPress: async () => {
            try {
              const result = await RepoSyncService.forkRepo(user.userId, repo.id);
              if (result.success) {
                Alert.alert('Success', 'Repository forked successfully');
                await loadRepos();
              } else {
                Alert.alert('Error', result.error || 'Failed to fork repository');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to fork repository');
            }
          },
        },
      ]
    );
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.card }]}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: '#181717' + '20' }]}>
          <Ionicons name="logo-github" size={24} color="#181717" />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Repositories</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            {repos.length} connected {repos.length === 1 ? 'repo' : 'repos'}
          </Text>
        </View>
      </View>

      {!isGitHubConnected && (
        <TouchableOpacity
          style={[styles.connectButton, { backgroundColor: '#181717' }]}
          onPress={handleConnectGitHub}
        >
          <Ionicons name="link-outline" size={18} color="#fff" />
          <Text style={styles.connectButtonText}>Connect GitHub</Text>
        </TouchableOpacity>
      )}

      {repos.length === 0 && isGitHubConnected && (
        <View style={styles.emptyState}>
          <Ionicons name="code-slash-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No repositories connected
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Connect GitHub to see your repositories
          </Text>
        </View>
      )}

      {repos.length > 0 && (
        <ScrollView style={styles.reposList} showsVerticalScrollIndicator={false}>
          {repos.map((repo) => (
            <View
              key={repo.id}
              style={[styles.repoCard, { backgroundColor: theme.colors.surface }]}
            >
              <TouchableOpacity
                onPress={() => onRepoPress?.(repo) || handleOpenRepo(repo)}
                style={styles.repoHeader}
              >
                <View style={styles.repoInfo}>
                  <Ionicons name="code-slash" size={20} color={theme.colors.primary} />
                  <View style={styles.repoDetails}>
                    <Text style={[styles.repoName, { color: theme.colors.text }]}>
                      {repo.name}
                    </Text>
                    <Text style={[styles.repoOwner, { color: theme.colors.textSecondary }]}>
                      {repo.owner}
                    </Text>
                  </View>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>

              {repo.description && (
                <Text
                  style={[styles.repoDescription, { color: theme.colors.textSecondary }]}
                  numberOfLines={2}
                >
                  {repo.description}
                </Text>
              )}

              <View style={styles.repoActions}>
                <TouchableOpacity
                  style={[styles.repoActionButton, { backgroundColor: theme.colors.primary + '20' }]}
                  onPress={() => handleRunOnSite(repo)}
                >
                  <Ionicons name="play-outline" size={16} color={theme.colors.primary} />
                  <Text style={[styles.repoActionText, { color: theme.colors.primary }]}>
                    Run on Site
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.repoActionButton, { backgroundColor: theme.colors.surface }]}
                  onPress={() => handleForkRepo(repo)}
                >
                  <Ionicons name="git-branch-outline" size={16} color={theme.colors.text} />
                  <Text style={[styles.repoActionText, { color: theme.colors.text }]}>
                    Fork
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.repoActionButton, { backgroundColor: '#F59E0B' + '20' }]}
                  onPress={() => {
                    setSelectedRepo(repo);
                    setShowTradingModal(true);
                  }}
                >
                  <Ionicons name="cash-outline" size={16} color="#F59E0B" />
                  <Text style={[styles.repoActionText, { color: '#F59E0B' }]}>
                    Trade
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
          💡 Fork repos to start your own site. Changes sync via voting (50%+ for 7 days).
        </Text>
        <Text style={[styles.footerText, { color: theme.colors.textSecondary, marginTop: 8 }]}>
          💰 List repos for sale, barter, or auction. Certificates control permissions.
        </Text>
      </View>

      {showTradingModal && selectedRepo && (
        <RepoTradingModal
          visible={showTradingModal}
          onClose={() => {
            setShowTradingModal(false);
            setSelectedRepo(null);
          }}
          repo={selectedRepo}
          onListed={() => {
            // Refresh listings or show success
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
  },
  connectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginBottom: 16,
  },
  connectButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 12,
    textAlign: 'center',
  },
  reposList: {
    maxHeight: 400,
  },
  repoCard: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  repoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  repoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  repoDetails: {
    flex: 1,
  },
  repoName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  repoOwner: {
    fontSize: 12,
  },
  repoDescription: {
    fontSize: 12,
    marginBottom: 12,
    lineHeight: 16,
  },
  repoActions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  repoActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 6,
    gap: 6,
  },
  repoActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  footerText: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});

export default ReposSection;


