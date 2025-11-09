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
  TextInput,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Linking } from 'expo-linking';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DriveService from '../services/DriveService';
import { 
  DriveFile, 
  DriveDocument, 
  DriveSpreadsheet, 
  DrivePresentation, 
  DriveStorage,
  DriveDownload,
  DriveHandIn
} from '../types/driveSystem';

interface EnhancedDriveModalProps {
  visible: boolean;
  onClose: () => void;
  onFileSelect?: (file: DriveFile | DriveDocument | DriveSpreadsheet | DrivePresentation) => void;
}

const EnhancedDriveModal: React.FC<EnhancedDriveModalProps> = ({
  visible,
  onClose,
  onFileSelect,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'shows' | 'type' | 'spread' | 'files'>('shows');
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [documents, setDocuments] = useState<DriveDocument[]>([]);
  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheet[]>([]);
  const [presentations, setPresentations] = useState<DrivePresentation[]>([]);
  const [storage, setStorage] = useState<DriveStorage | null>(null);
  const [downloads, setDownloads] = useState<DriveDownload[]>([]);
  const [handIns, setHandIns] = useState<DriveHandIn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showHandInModal, setShowHandInModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<any>(null);
  const [shareEmail, setShareEmail] = useState('');
  const [assignmentId, setAssignmentId] = useState('');
  const [teacherId, setTeacherId] = useState('');

  useEffect(() => {
    if (visible && user?.userId) {
      loadDriveData();
    }
  }, [visible, user?.userId]);

  const loadDriveData = async () => {
    try {
      setIsLoading(true);
      const driveService = DriveService.getInstance();
      
      const [
        filesData, 
        documentsData, 
        spreadsheetsData, 
        presentationsData, 
        storageData,
        downloadsData,
        handInsData
      ] = await Promise.all([
        driveService.getDriveFiles(user!.userId),
        driveService.getDriveDocuments(user!.userId),
        driveService.getDriveSpreadsheets(user!.userId),
        driveService.getDrivePresentations(user!.userId),
        driveService.getDriveStorage(user!.userId),
        driveService.getDriveDownloads(user!.userId),
        driveService.getDriveHandIns(user!.userId),
      ]);
      
      setFiles(filesData);
      setDocuments(documentsData);
      setSpreadsheets(spreadsheetsData);
      setPresentations(presentationsData);
      setStorage(storageData);
      setDownloads(downloadsData);
      setHandIns(handInsData);
    } catch (error) {
      console.error('Error loading drive data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateDocument = async (type: 'document' | 'spreadsheet' | 'presentation') => {
    try {
      const driveService = DriveService.getInstance();
      let result;
      
      switch (type) {
        case 'document':
          result = await driveService.createDocument(user!.userId, 'New Document');
          break;
        case 'spreadsheet':
          result = await driveService.createSpreadsheet(user!.userId, 'New Spreadsheet');
          break;
        case 'presentation':
          result = await driveService.createPresentation(user!.userId, 'New Presentation');
          break;
      }
      
      if (result?.success) {
        Alert.alert('Success', `${type.charAt(0).toUpperCase() + type.slice(1)} created successfully!`);
        await loadDriveData();
      } else {
        Alert.alert('Error', result?.error || `Failed to create ${type}`);
      }
    } catch (error) {
      console.error(`Error creating ${type}:`, error);
      Alert.alert('Error', `Failed to create ${type}`);
    }
  };

  const handleDownload = async (document: any, format: string) => {
    try {
      const driveService = DriveService.getInstance();
      const documentType = document.slides ? 'presentation' : document.data ? 'spreadsheet' : 'document';
      
      const result = await driveService.createDownload(
        user!.userId,
        document.id,
        documentType,
        format
      );
      
      if (result.success) {
        // Share the download URL
        await Share.share({
          message: `Download link: ${result.downloadUrl}`,
          url: result.downloadUrl,
        });
        Alert.alert('Success', 'Download link generated and shared!');
      } else {
        Alert.alert('Error', result.error || 'Failed to create download');
      }
    } catch (error) {
      console.error('Error creating download:', error);
      Alert.alert('Error', 'Failed to create download');
    }
  };

  const handleShare = async () => {
    if (!selectedDocument || !shareEmail) return;
    
    try {
      const driveService = DriveService.getInstance();
      const documentType = selectedDocument.slides ? 'presentation' : 
                          selectedDocument.data ? 'spreadsheet' : 'document';
      
      const result = await driveService.shareDocument(
        user!.userId,
        selectedDocument.id,
        documentType,
        [shareEmail],
        'view',
        'comment'
      );
      
      if (result.success) {
        Alert.alert('Success', 'Document shared successfully!');
        setShowShareModal(false);
        setShareEmail('');
        setSelectedDocument(null);
      } else {
        Alert.alert('Error', result.error || 'Failed to share document');
      }
    } catch (error) {
      console.error('Error sharing document:', error);
      Alert.alert('Error', 'Failed to share document');
    }
  };

  const handleHandIn = async () => {
    if (!selectedDocument || !assignmentId || !teacherId) return;
    
    try {
      const driveService = DriveService.getInstance();
      const documentType = selectedDocument.slides ? 'presentation' : 
                          selectedDocument.data ? 'spreadsheet' : 'document';
      
      const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
      
      const result = await driveService.handInWork(
        user!.userId,
        selectedDocument.id,
        documentType,
        assignmentId,
        teacherId,
        deadline
      );
      
      if (result.success) {
        Alert.alert('Success', 'Work handed in successfully!');
        setShowHandInModal(false);
        setAssignmentId('');
        setTeacherId('');
        setSelectedDocument(null);
        await loadDriveData();
      } else {
        Alert.alert('Error', result.error || 'Failed to hand in work');
      }
    } catch (error) {
      console.error('Error handing in work:', error);
      Alert.alert('Error', 'Failed to hand in work');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getHandInStatusColor = (status?: string) => {
    switch (status) {
      case 'draft': return '#FFA500';
      case 'submitted': return '#007AFF';
      case 'graded': return '#34C759';
      default: return theme.colors.textSecondary;
    }
  };

  const renderShows = () => (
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
                {pres.handInStatus && (
                  <Text style={[styles.handInStatus, { color: getHandInStatusColor(pres.handInStatus) }]}>
                    {' • ' + pres.handInStatus.toUpperCase()}
                  </Text>
                )}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(pres);
                  setShowDownloadModal(true);
                }}
              >
                <Ionicons name="download-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(pres);
                  setShowShareModal(true);
                }}
              >
                <Ionicons name="share-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(pres);
                  setShowHandInModal(true);
                }}
              >
                <Ionicons name="school-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderType = () => (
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
              <Text style={styles.fileIconText}>
                {doc.type === 'website' ? '🌐' : '📄'}
              </Text>
            </View>
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>{doc.title}</Text>
              <Text style={styles.fileMeta}>
                {doc.type.toUpperCase()} • {doc.createdAt.toLocaleDateString()}
                {doc.handInStatus && (
                  <Text style={[styles.handInStatus, { color: getHandInStatusColor(doc.handInStatus) }]}>
                    {' • ' + doc.handInStatus.toUpperCase()}
                  </Text>
                )}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              {doc.type === 'website' && (doc.websiteUrl || doc.content) && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={async () => {
                    const url = doc.websiteUrl || doc.content;
                    if (url) {
                      try {
                        let formattedUrl = url;
                        if (!url.startsWith('http://') && !url.startsWith('https://')) {
                          formattedUrl = `https://${url}`;
                        }
                        const canOpen = await Linking.canOpenURL(formattedUrl);
                        if (canOpen) {
                          await Linking.openURL(formattedUrl);
                        } else {
                          Alert.alert('Error', 'Cannot open this URL');
                        }
                      } catch (error) {
                        console.error('Error opening website:', error);
                        Alert.alert('Error', 'Failed to open website');
                      }
                    }
                  }}
                >
                  <Ionicons name="open-outline" size={16} color={theme.colors.primary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(doc);
                  setShowDownloadModal(true);
                }}
              >
                <Ionicons name="download-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(doc);
                  setShowShareModal(true);
                }}
              >
                <Ionicons name="share-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(doc);
                  setShowHandInModal(true);
                }}
              >
                <Ionicons name="school-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderSpread = () => (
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
                {sheet.handInStatus && (
                  <Text style={[styles.handInStatus, { color: getHandInStatusColor(sheet.handInStatus) }]}>
                    {' • ' + sheet.handInStatus.toUpperCase()}
                  </Text>
                )}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(sheet);
                  setShowDownloadModal(true);
                }}
              >
                <Ionicons name="download-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(sheet);
                  setShowShareModal(true);
                }}
              >
                <Ionicons name="share-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedDocument(sheet);
                  setShowHandInModal(true);
                }}
              >
                <Ionicons name="school-outline" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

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
              <Text style={styles.fileIconText}>
                {file.type === 'website' ? '🌐' : '📁'}
              </Text>
            </View>
            <View style={styles.fileInfo}>
              <Text style={styles.fileName}>{file.name}</Text>
              <Text style={styles.fileMeta}>
                {file.type.toUpperCase()} • {formatFileSize(file.size)} • {file.createdAt.toLocaleDateString()}
              </Text>
            </View>
            {file.type === 'website' && (file.websiteUrl || file.content) ? (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={async () => {
                  const url = file.websiteUrl || file.content;
                  if (url) {
                    try {
                      let formattedUrl = url;
                      if (!url.startsWith('http://') && !url.startsWith('https://')) {
                        formattedUrl = `https://${url}`;
                      }
                      const canOpen = await Linking.canOpenURL(formattedUrl);
                      if (canOpen) {
                        await Linking.openURL(formattedUrl);
                      } else {
                        Alert.alert('Error', 'Cannot open this URL');
                      }
                    } catch (error) {
                      console.error('Error opening website:', error);
                      Alert.alert('Error', 'Failed to open website');
                    }
                  }
                }}
              >
                <Ionicons name="open-outline" size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            ) : (
              <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
            )}
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderCurrentContent = () => {
    switch (activeTab) {
      case 'shows': return renderShows();
      case 'type': return renderType();
      case 'spread': return renderSpread();
      case 'files': return renderFiles();
      default: return renderShows();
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
    handInStatus: {
      fontWeight: '600',
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 8,
    },
    actionButton: {
      padding: 8,
      borderRadius: 6,
      backgroundColor: theme.colors.background,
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
    // Modal styles
    subModalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    subModalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '90%',
      maxWidth: 400,
    },
    subModalTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 16,
    },
    input: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: theme.colors.text,
      backgroundColor: theme.colors.background,
      marginBottom: 16,
    },
    buttonRow: {
      flexDirection: 'row',
      gap: 12,
    },
    button: {
      flex: 1,
      backgroundColor: theme.colors.primary,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    cancelButton: {
      backgroundColor: theme.colors.textSecondary,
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
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Documents & Drive</Text>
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
                style={[styles.tab, activeTab === 'shows' && styles.activeTab]}
                onPress={() => setActiveTab('shows')}
              >
                <Text style={[styles.tabText, activeTab === 'shows' && styles.activeTabText]}>
                  Shows
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'type' && styles.activeTab]}
                onPress={() => setActiveTab('type')}
              >
                <Text style={[styles.tabText, activeTab === 'type' && styles.activeTabText]}>
                  Type
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'spread' && styles.activeTab]}
                onPress={() => setActiveTab('spread')}
              >
                <Text style={[styles.tabText, activeTab === 'spread' && styles.activeTabText]}>
                  Spread
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'files' && styles.activeTab]}
                onPress={() => setActiveTab('files')}
              >
                <Text style={[styles.tabText, activeTab === 'files' && styles.activeTabText]}>
                  Files
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.createButtons}>
              <TouchableOpacity 
                style={styles.createButton} 
                onPress={() => handleCreateDocument('presentation')}
              >
                <Text style={styles.createButtonText}>New Show</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.createButton} 
                onPress={() => handleCreateDocument('document')}
              >
                <Text style={styles.createButtonText}>New Type</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.createButton} 
                onPress={() => handleCreateDocument('spreadsheet')}
              >
                <Text style={styles.createButtonText}>New Spread</Text>
              </TouchableOpacity>
            </View>

            {renderCurrentContent()}
          </View>
        </View>
      </Modal>

      {/* Download Modal */}
      <Modal visible={showDownloadModal} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={styles.subModalContent}>
            <Text style={styles.subModalTitle}>Download Format</Text>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.button}
                onPress={() => {
                  handleDownload(selectedDocument, 'pdf');
                  setShowDownloadModal(false);
                }}
              >
                <Text style={styles.buttonText}>PDF</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.button}
                onPress={() => {
                  const format = selectedDocument?.slides ? 'pptx' : 
                               selectedDocument?.data ? 'xlsx' : 'docx';
                  handleDownload(selectedDocument, format);
                  setShowDownloadModal(false);
                }}
              >
                <Text style={styles.buttonText}>Original</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton, { marginTop: 12 }]}
              onPress={() => setShowDownloadModal(false)}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Share Modal */}
      <Modal visible={showShareModal} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={styles.subModalContent}>
            <Text style={styles.subModalTitle}>Share Document</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter email address"
              value={shareEmail}
              onChangeText={setShareEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.button} onPress={handleShare}>
                <Text style={styles.buttonText}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setShowShareModal(false)}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Hand-in Modal */}
      <Modal visible={showHandInModal} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={styles.subModalContent}>
            <Text style={styles.subModalTitle}>Hand In Work</Text>
            <TextInput
              style={styles.input}
              placeholder="Assignment ID"
              value={assignmentId}
              onChangeText={setAssignmentId}
            />
            <TextInput
              style={styles.input}
              placeholder="Teacher ID"
              value={teacherId}
              onChangeText={setTeacherId}
            />
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.button} onPress={handleHandIn}>
                <Text style={styles.buttonText}>Hand In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setShowHandInModal(false)}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default EnhancedDriveModal;

