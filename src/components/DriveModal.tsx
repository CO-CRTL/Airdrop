import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DriveService from '../services/DriveService';
import { DriveFile, DriveDocument, DriveSpreadsheet, DrivePresentation, DriveStorage } from '../types/driveSystem';

interface DriveModalProps {
  visible: boolean;
  onClose: () => void;
  onFileSelect?: (file: DriveFile | DriveDocument | DriveSpreadsheet | DrivePresentation) => void;
}

const DriveModal: React.FC<DriveModalProps> = ({
  visible,
  onClose,
  onFileSelect,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'files' | 'documents' | 'spreadsheets' | 'presentations'>('files');
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [documents, setDocuments] = useState<DriveDocument[]>([]);
  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheet[]>([]);
  const [presentations, setPresentations] = useState<DrivePresentation[]>([]);
  const [storage, setStorage] = useState<DriveStorage | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (visible && user?.userId) {
      loadDriveData();
    }
  }, [visible, user?.userId]);

  const loadDriveData = async () => {
    try {
      setIsLoading(true);
      const driveService = DriveService.getInstance();
      
      const [filesData, documentsData, spreadsheetsData, presentationsData, storageData] = await Promise.all([
        driveService.getDriveFiles(user!.userId),
        driveService.getDriveDocuments(user!.userId),
        driveService.getDriveSpreadsheets(user!.userId),
        driveService.getDrivePresentations(user!.userId),
        driveService.getDriveStorage(user!.userId),
      ]);
      
      setFiles(filesData);
      setDocuments(documentsData);
      setSpreadsheets(spreadsheetsData);
      setPresentations(presentationsData);
      setStorage(storageData);
    } catch (error) {
      console.error('Error loading drive data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateDocument = async () => {
    try {
      const driveService = DriveService.getInstance();
      const result = await driveService.createDocument(user!.userId, 'New Document');
      
      if (result.success) {
        Alert.alert('Success', 'Document created successfully!');
        await loadDriveData();
      } else {
        Alert.alert('Error', result.error || 'Failed to create document');
      }
    } catch (error) {
      console.error('Error creating document:', error);
      Alert.alert('Error', 'Failed to create document');
    }
  };

  const handleCreateSpreadsheet = async () => {
    try {
      const driveService = DriveService.getInstance();
      const result = await driveService.createSpreadsheet(user!.userId, 'New Spreadsheet');
      
      if (result.success) {
        Alert.alert('Success', 'Spreadsheet created successfully!');
        await loadDriveData();
      } else {
        Alert.alert('Error', result.error || 'Failed to create spreadsheet');
      }
    } catch (error) {
      console.error('Error creating spreadsheet:', error);
      Alert.alert('Error', 'Failed to create spreadsheet');
    }
  };

  const handleCreatePresentation = async () => {
    try {
      const driveService = DriveService.getInstance();
      const result = await driveService.createPresentation(user!.userId, 'New Presentation');
      
      if (result.success) {
        Alert.alert('Success', 'Presentation created successfully!');
        await loadDriveData();
      } else {
        Alert.alert('Error', result.error || 'Failed to create presentation');
      }
    } catch (error) {
      console.error('Error creating presentation:', error);
      Alert.alert('Error', 'Failed to create presentation');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (type: string): string => {
    switch (type) {
      case 'document': return '📄';
      case 'spreadsheet': return '📊';
      case 'presentation': return '📽️';
      case 'image': return '🖼️';
      case 'video': return '🎥';
      case 'audio': return '🎵';
      case 'pdf': return '📕';
      default: return '📁';
    }
  };

  const renderFiles = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {files.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="cloud-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateText}>No files uploaded yet</Text>
        </View>
      ) : (
        files.map((file) => (
          <TouchableOpacity
            key={file.id}
            style={styles.fileItem}
            onPress={() => onFileSelect?.(file)}
          >
            <View style={styles.fileIcon}>
              <Text style={styles.fileIconText}>{getFileIcon(file.type)}</Text>
            </View>
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>{file.name}</Text>
              <Text style={styles.fileMeta}>
                {formatFileSize(file.size)} • {file.createdAt.toLocaleDateString()}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderDocuments = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {documents.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateText}>No documents created yet</Text>
        </View>
      ) : (
        documents.map((doc) => (
          <TouchableOpacity
            key={doc.id}
            style={styles.fileItem}
            onPress={() => onFileSelect?.(doc)}
          >
            <View style={styles.fileIcon}>
              <Text style={styles.fileIconText}>📄</Text>
            </View>
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>{doc.title}</Text>
              <Text style={styles.fileMeta}>
                {doc.type.toUpperCase()} • {doc.createdAt.toLocaleDateString()}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderSpreadsheets = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {spreadsheets.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="grid-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateText}>No spreadsheets created yet</Text>
        </View>
      ) : (
        spreadsheets.map((sheet) => (
          <TouchableOpacity
            key={sheet.id}
            style={styles.fileItem}
            onPress={() => onFileSelect?.(sheet)}
          >
            <View style={styles.fileIcon}>
              <Text style={styles.fileIconText}>📊</Text>
            </View>
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>{sheet.name}</Text>
              <Text style={styles.fileMeta}>
                SPREADSHEET • {sheet.createdAt.toLocaleDateString()}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderPresentations = () => (
    <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {presentations.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="easel-outline" size={48} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateText}>No presentations created yet</Text>
        </View>
      ) : (
        presentations.map((pres) => (
          <TouchableOpacity
            key={pres.id}
            style={styles.fileItem}
            onPress={() => onFileSelect?.(pres)}
          >
            <View style={styles.fileIcon}>
              <Text style={styles.fileIconText}>📽️</Text>
            </View>
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>{pres.title}</Text>
              <Text style={styles.fileMeta}>
                {pres.slides.length} slides • {pres.createdAt.toLocaleDateString()}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderCurrentContent = () => {
    switch (activeTab) {
      case 'files': return renderFiles();
      case 'documents': return renderDocuments();
      case 'spreadsheets': return renderSpreadsheets();
      case 'presentations': return renderPresentations();
      default: return renderFiles();
    }
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 600,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    storageInfo: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      marginBottom: 16,
    },
    storageText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    storageBar: {
      height: 6,
      backgroundColor: theme.colors.border,
      borderRadius: 3,
      marginTop: 8,
    },
    storageFill: {
      height: '100%',
      backgroundColor: theme.colors.primary,
      borderRadius: 3,
    },
    tabContainer: {
      flexDirection: 'row',
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 4,
      marginBottom: 16,
    },
    tab: {
      flex: 1,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 6,
      alignItems: 'center',
    },
    activeTab: {
      backgroundColor: theme.colors.primary,
    },
    tabText: {
      fontSize: 12,
      fontWeight: '500',
      color: theme.colors.textSecondary,
    },
    activeTabText: {
      color: '#FFFFFF',
    },
    createButtons: {
      flexDirection: 'row',
      marginBottom: 16,
      gap: 8,
    },
    createButton: {
      flex: 1,
      backgroundColor: theme.colors.secondary,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
    },
    createButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    contentContainer: {
      flex: 1,
    },
    fileItem: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      marginBottom: 8,
    },
    fileIcon: {
      width: 40,
      height: 40,
      borderRadius: 8,
      backgroundColor: theme.colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    fileIconText: {
      fontSize: 20,
    },
    fileInfo: {
      flex: 1,
    },
    fileName: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 2,
    },
    fileMeta: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    emptyState: {
      alignItems: 'center',
      padding: 32,
    },
    emptyStateText: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      marginTop: 16,
      textAlign: 'center',
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 32,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  if (isLoading) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading Drive...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Drive</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          {storage && (
            <View style={styles.storageInfo}>
              <Text style={styles.storageText}>
                {formatFileSize(storage.usedSpace)} of {formatFileSize(storage.totalSpace)} used
              </Text>
              <View style={styles.storageBar}>
                <View
                  style={[
                    styles.storageFill,
                    {
                      width: `${(storage.usedSpace / storage.totalSpace) * 100}%`,
                    },
                  ]}
                />
              </View>
            </View>
          )}

          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'files' && styles.activeTab]}
              onPress={() => setActiveTab('files')}
            >
              <Text style={[styles.tabText, activeTab === 'files' && styles.activeTabText]}>
                Files
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'documents' && styles.activeTab]}
              onPress={() => setActiveTab('documents')}
            >
              <Text style={[styles.tabText, activeTab === 'documents' && styles.activeTabText]}>
                Docs
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'spreadsheets' && styles.activeTab]}
              onPress={() => setActiveTab('spreadsheets')}
            >
              <Text style={[styles.tabText, activeTab === 'spreadsheets' && styles.activeTabText]}>
                Sheets
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'presentations' && styles.activeTab]}
              onPress={() => setActiveTab('presentations')}
            >
              <Text style={[styles.tabText, activeTab === 'presentations' && styles.activeTabText]}>
                Slides
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.createButtons}>
            <TouchableOpacity style={styles.createButton} onPress={handleCreateDocument}>
              <Text style={styles.createButtonText}>New Doc</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.createButton} onPress={handleCreateSpreadsheet}>
              <Text style={styles.createButtonText}>New Sheet</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.createButton} onPress={handleCreatePresentation}>
              <Text style={styles.createButtonText}>New Slide</Text>
            </TouchableOpacity>
          </View>

          {renderCurrentContent()}
        </View>
      </View>
    </Modal>
  );
};

export default DriveModal;

