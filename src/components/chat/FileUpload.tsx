import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PerformanceService } from '../../services/PerformanceService';

interface FileUploadProps {
  isVisible: boolean;
  onClose: () => void;
  onFileSelected: (fileUri: string, fileName: string, fileSize: number, fileType: string) => void;
  performanceService: PerformanceService;
}

interface FileUploadProgress {
  fileName: string;
  fileSize: number;
  uploadedBytes: number;
  progress: number;
  status: 'uploading' | 'compressing' | 'completed' | 'error';
  error?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  isVisible,
  onClose,
  onFileSelected,
  performanceService,
}) => {
  const [selectedFile, setSelectedFile] = useState<{
    uri: string;
    name: string;
    size: number;
    type: string;
  } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<FileUploadProgress | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const { width } = Dimensions.get('window');

  const fileTypes = [
    { type: 'image', icon: 'image', label: 'Photos', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] },
    { type: 'document', icon: 'document', label: 'Documents', extensions: ['pdf', 'doc', 'docx', 'txt', 'rtf'] },
    { type: 'video', icon: 'videocam', label: 'Videos', extensions: ['mp4', 'mov', 'avi', 'mkv'] },
    { type: 'audio', icon: 'musical-notes', label: 'Audio', extensions: ['mp3', 'wav', 'm4a', 'aac'] },
    { type: 'archive', icon: 'archive', label: 'Archives', extensions: ['zip', 'rar', '7z', 'tar'] },
  ];

  const handleFileTypeSelect = async (fileType: typeof fileTypes[0]) => {
    try {
      // In a real app, you would use a file picker library like expo-document-picker
      // For now, we'll simulate file selection
      const mockFile = generateMockFile(fileType);
      setSelectedFile(mockFile);
      
      // Start upload process
      await handleFileUpload(mockFile);
    } catch (error) {
      console.error('Error selecting file:', error);
      Alert.alert('Error', 'Failed to select file. Please try again.');
    }
  };

  const generateMockFile = (fileType: typeof fileTypes[0]) => {
    const extensions = fileType.extensions;
    const randomExtension = extensions[Math.floor(Math.random() * extensions.length)];
    const fileName = `file_${Date.now()}.${randomExtension}`;
    const fileSize = Math.floor(Math.random() * 10000000) + 100000; // 100KB to 10MB
    
    return {
      uri: `file://${fileName}`,
      name: fileName,
      size: fileSize,
      type: fileType.type,
    };
  };

  const handleFileUpload = async (file: typeof selectedFile) => {
    if (!file) return;

    setIsCompressing(true);
    setUploadProgress({
      fileName: file.name,
      fileSize: file.size,
      uploadedBytes: 0,
      progress: 0,
      status: 'compressing',
    });

    try {
      // Simulate compression for images
      if (file.type === 'image') {
        const compressedUri = await performanceService.compressImage(file.uri, {
          quality: 0.8,
          maxWidth: 1920,
          maxHeight: 1920,
          format: 'jpeg',
        });
        file.uri = compressedUri;
      }

      setIsCompressing(false);
      setUploadProgress({
        fileName: file.name,
        fileSize: file.size,
        uploadedBytes: 0,
        progress: 0,
        status: 'uploading',
      });

      // Simulate upload progress
      await simulateUpload(file);

    } catch (error) {
      console.error('Upload error:', error);
      setUploadProgress(prev => prev ? {
        ...prev,
        status: 'error',
        error: 'Upload failed. Please try again.',
      } : null);
    }
  };

  const simulateUpload = async (file: typeof selectedFile) => {
    const uploadDuration = 3000; // 3 seconds
    const updateInterval = 100; // Update every 100ms
    const totalUpdates = uploadDuration / updateInterval;
    const bytesPerUpdate = file!.size / totalUpdates;

    for (let i = 0; i <= totalUpdates; i++) {
      const uploadedBytes = Math.min(i * bytesPerUpdate, file!.size);
      const progress = (uploadedBytes / file!.size) * 100;

      setUploadProgress(prev => prev ? {
        ...prev,
        uploadedBytes,
        progress,
      } : null);

      // Animate progress bar
      Animated.timing(progressAnimation, {
        toValue: progress / 100,
        duration: updateInterval,
        useNativeDriver: false,
      }).start();

      await new Promise(resolve => setTimeout(resolve, updateInterval));
    }

    // Upload completed
    setUploadProgress(prev => prev ? {
      ...prev,
      status: 'completed',
      progress: 100,
      uploadedBytes: file!.size,
    } : null);

    // Call the callback after a short delay
    setTimeout(() => {
      onFileSelected(file!.uri, file!.name, file!.size, file!.type);
      handleClose();
    }, 1000);
  };

  const handleClose = () => {
    setSelectedFile(null);
    setUploadProgress(null);
    setIsCompressing(false);
    progressAnimation.setValue(0);
    onClose();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const renderFileTypeGrid = () => (
    <View style={styles.fileTypeGrid}>
      {fileTypes.map((fileType, index) => (
        <TouchableOpacity
          key={index}
          style={styles.fileTypeItem}
          onPress={() => handleFileTypeSelect(fileType)}
        >
          <View style={styles.fileTypeIcon}>
            <Ionicons name={fileType.icon as any} size={32} color="#3154A5" />
          </View>
          <Text style={styles.fileTypeLabel}>{fileType.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderUploadProgress = () => {
    if (!uploadProgress) return null;

    return (
      <View style={styles.uploadContainer}>
        <View style={styles.uploadHeader}>
          <Ionicons
            name={uploadProgress.status === 'error' ? 'alert-circle' : 'cloud-upload'}
            size={24}
            color={uploadProgress.status === 'error' ? '#EF4444' : '#3154A5'}
          />
          <Text style={styles.uploadTitle}>
            {uploadProgress.status === 'compressing' ? 'Compressing...' :
             uploadProgress.status === 'uploading' ? 'Uploading...' :
             uploadProgress.status === 'completed' ? 'Upload Complete' :
             'Upload Failed'}
          </Text>
        </View>

        <Text style={styles.fileName} numberOfLines={1}>
          {uploadProgress.fileName}
        </Text>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(uploadProgress.progress)}%
          </Text>
        </View>

        <View style={styles.fileInfo}>
          <Text style={styles.fileSize}>
            {formatFileSize(uploadProgress.uploadedBytes)} / {formatFileSize(uploadProgress.fileSize)}
          </Text>
          {uploadProgress.status === 'uploading' && (
            <Text style={styles.uploadSpeed}>
              {formatFileSize((uploadProgress.uploadedBytes / 3000) * 1000)}/s
            </Text>
          )}
        </View>

        {uploadProgress.error && (
          <Text style={styles.errorText}>{uploadProgress.error}</Text>
        )}

        {uploadProgress.status === 'error' && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => selectedFile && handleFileUpload(selectedFile)}
          >
            <Ionicons name="refresh" size={16} color="#FFFFFF" />
            <Text style={styles.retryButtonText}>Retry Upload</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Upload File</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {uploadProgress ? renderUploadProgress() : renderFileTypeGrid()}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  fileTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  fileTypeItem: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  fileTypeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  fileTypeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
  },
  uploadContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  uploadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginLeft: 8,
  },
  fileName: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginRight: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
    minWidth: 40,
    textAlign: 'right',
  },
  fileInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fileSize: {
    fontSize: 12,
    color: '#6B7280',
  },
  uploadSpeed: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 8,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    marginTop: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
});

export default FileUpload;
