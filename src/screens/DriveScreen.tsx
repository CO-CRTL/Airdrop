import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Drive - Cloud storage with 7+ node replication

interface DriveFile {
  id: string;
  name: string;
  type: 'file' | 'folder' | 'realm' | 'model';
  size?: number;
  replicationNodes: number; // 7+ for public items
  encrypted: boolean;
  createdAt: string;
  modifiedAt: string;
  sharedWith?: string[];
}

interface StorageQuota {
  used: number;
  total: number;
  realmStorage: number;
  modelStorage: number;
  fileStorage: number;
}

const DriveScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [quota, setQuota] = useState<StorageQuota>({
    used: 2.5 * 1024 * 1024 * 1024, // 2.5 GB
    total: 15 * 1024 * 1024 * 1024, // 15 GB
    realmStorage: 1 * 1024 * 1024 * 1024,
    modelStorage: 500 * 1024 * 1024,
    fileStorage: 1 * 1024 * 1024 * 1024,
  });
  const [currentPath, setCurrentPath] = useState('/');

  useEffect(() => {
    loadFiles();
  }, [currentPath]);

  const loadFiles = async () => {
    setLoading(true);
    try {
      // Load files from storage
      const mockFiles: DriveFile[] = [
        {
          id: '1',
          name: 'My Realms',
          type: 'folder',
          replicationNodes: 7,
          encrypted: false,
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
        },
        {
          id: '2',
          name: 'Graphic Models',
          type: 'folder',
          replicationNodes: 7,
          encrypted: false,
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
        },
        {
          id: '3',
          name: 'wallet_backup.enc',
          type: 'file',
          size: 1024 * 50, // 50 KB
          replicationNodes: 7,
          encrypted: true,
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
        },
        {
          id: '4',
          name: 'Coin Realm Export',
          type: 'realm',
          size: 1024 * 1024 * 100, // 100 MB
          replicationNodes: 7,
          encrypted: false,
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
        },
      ];
      setFiles(mockFiles);
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const getFileIcon = (type: DriveFile['type']): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'folder': return 'folder';
      case 'realm': return 'planet';
      case 'model': return 'cube';
      default: return 'document';
    }
  };

  const getFileColor = (type: DriveFile['type']): string => {
    switch (type) {
      case 'folder': return '#F59E0B';
      case 'realm': return '#8B5CF6';
      case 'model': return '#10B981';
      default: return '#3B82F6';
    }
  };

  const handleFilePress = (file: DriveFile) => {
    if (file.type === 'folder') {
      setCurrentPath(`${currentPath}${file.name}/`);
    } else {
      Alert.alert(file.name, `Size: ${file.size ? formatSize(file.size) : 'N/A'}\nNodes: ${file.replicationNodes}\nEncrypted: ${file.encrypted ? 'Yes' : 'No'}`);
    }
  };

  const renderQuotaBar = () => {
    const usedPercent = (quota.used / quota.total) * 100;
    
    return (
      <View style={[styles.quotaContainer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.quotaHeader}>
          <Text style={[styles.quotaTitle, { color: theme.colors.text }]}>Storage</Text>
          <Text style={[styles.quotaText, { color: theme.colors.textSecondary }]}>
            {formatSize(quota.used)} of {formatSize(quota.total)}
          </Text>
        </View>
        <View style={[styles.quotaBar, { backgroundColor: theme.colors.background }]}>
          <View 
            style={[
              styles.quotaFill, 
              { 
                width: `${usedPercent}%`,
                backgroundColor: usedPercent > 90 ? '#EF4444' : theme.colors.primary,
              }
            ]} 
          />
        </View>
        <View style={styles.quotaBreakdown}>
          <View style={styles.quotaItem}>
            <View style={[styles.quotaDot, { backgroundColor: '#8B5CF6' }]} />
            <Text style={[styles.quotaLabel, { color: theme.colors.textSecondary }]}>
              Realms: {formatSize(quota.realmStorage)}
            </Text>
          </View>
          <View style={styles.quotaItem}>
            <View style={[styles.quotaDot, { backgroundColor: '#10B981' }]} />
            <Text style={[styles.quotaLabel, { color: theme.colors.textSecondary }]}>
              Models: {formatSize(quota.modelStorage)}
            </Text>
          </View>
          <View style={styles.quotaItem}>
            <View style={[styles.quotaDot, { backgroundColor: '#3B82F6' }]} />
            <Text style={[styles.quotaLabel, { color: theme.colors.textSecondary }]}>
              Files: {formatSize(quota.fileStorage)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderFileItem = (file: DriveFile) => (
    <TouchableOpacity
      key={file.id}
      style={[styles.fileItem, { backgroundColor: theme.colors.surface }]}
      onPress={() => handleFilePress(file)}
    >
      <View style={[styles.fileIcon, { backgroundColor: getFileColor(file.type) + '20' }]}>
        <Ionicons name={getFileIcon(file.type)} size={24} color={getFileColor(file.type)} />
      </View>
      <View style={styles.fileInfo}>
        <Text style={[styles.fileName, { color: theme.colors.text }]}>{file.name}</Text>
        <View style={styles.fileMeta}>
          {file.size && (
            <Text style={[styles.fileSize, { color: theme.colors.textSecondary }]}>
              {formatSize(file.size)}
            </Text>
          )}
          <View style={styles.nodesBadge}>
            <Ionicons name="server" size={10} color={theme.colors.textSecondary} />
            <Text style={[styles.nodesText, { color: theme.colors.textSecondary }]}>
              {file.replicationNodes} nodes
            </Text>
          </View>
          {file.encrypted && (
            <Ionicons name="lock-closed" size={12} color="#10B981" />
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Drive" userPYBalance={0} />

      {/* Breadcrumb */}
      <View style={[styles.breadcrumb, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity onPress={() => setCurrentPath('/')}>
          <Ionicons name="home" size={20} color={theme.colors.primary} />
        </TouchableOpacity>
        {currentPath !== '/' && (
          <>
            <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
            <Text style={[styles.breadcrumbText, { color: theme.colors.text }]}>
              {currentPath.replace(/\//g, ' / ')}
            </Text>
          </>
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Storage Quota */}
        {renderQuotaBar()}

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}>
            <Ionicons name="cloud-upload" size={20} color="#fff" />
            <Text style={styles.actionText}>Upload</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="folder-open" size={20} color={theme.colors.primary} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>New Folder</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="planet" size={20} color={theme.colors.primary} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>New Realm</Text>
          </TouchableOpacity>
        </View>

        {/* Files */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <View style={styles.filesList}>
            {files.map(renderFileItem)}
          </View>
        )}

        {/* Replication Info */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            All items in Realms are stored 7+ times across nodes. Cloud hosts the Coin Realm, 
            or rented compute can also be used to host your own realms.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  breadcrumbText: {
    fontSize: 14,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  quotaContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  quotaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  quotaTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  quotaText: {
    fontSize: 14,
  },
  quotaBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  quotaFill: {
    height: '100%',
    borderRadius: 4,
  },
  quotaBreakdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quotaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quotaDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  quotaLabel: {
    fontSize: 12,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
  },
  filesList: {
    gap: 8,
  },
  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
  },
  fileIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '500',
  },
  fileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 12,
  },
  fileSize: {
    fontSize: 12,
  },
  nodesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  nodesText: {
    fontSize: 11,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});

export default DriveScreen;

