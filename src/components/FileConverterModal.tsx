import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import FileFormatService, { FileFormatInfo, ConversionResult } from '../services/FileFormatService';
import OAuthFileConverterService from '../services/OAuthFileConverterService';

interface FileConverterModalProps {
  visible: boolean;
  onClose: () => void;
  filePath?: string;
  onConversionComplete?: (result: ConversionResult) => void;
}

const FileConverterModal: React.FC<FileConverterModalProps> = ({
  visible,
  onClose,
  filePath,
  onConversionComplete,
}) => {
  const { theme } = useTheme();
  const [fileFormatService] = useState(() => FileFormatService.getInstance());
  const [oauthConverterService] = useState(() => OAuthFileConverterService.getInstance());
  const [sourceFormat, setSourceFormat] = useState<FileFormatInfo | null>(null);
  const [conversionOptions, setConversionOptions] = useState<FileFormatInfo[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<FileFormatInfo | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string>('google');
  const [availableProviders, setAvailableProviders] = useState<any[]>([]);
  const [useOAuth, setUseOAuth] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [conversionResult, setConversionResult] = useState<ConversionResult | null>(null);

  useEffect(() => {
    if (visible && filePath) {
      loadFileInfo();
      loadOAuthProviders();
    }
  }, [visible, filePath]);

  const loadOAuthProviders = () => {
    const providers = oauthConverterService.getAvailableProviders();
    setAvailableProviders(providers);
  };

  const loadFileInfo = () => {
    if (!filePath) return;

    const extension = filePath.split('.').pop() || '';
    const formatInfo = fileFormatService.getFileFormatInfo(extension);
    
    if (formatInfo) {
      setSourceFormat(formatInfo);
      const options = fileFormatService.getConversionOptions(extension);
      setConversionOptions(options);
    }
  };

  const handleConvert = async () => {
    if (!filePath || !selectedTarget || !sourceFormat) return;

    try {
      setIsConverting(true);
      
      let result: ConversionResult;
      
      // Use OAuth converter if enabled and provider supports the format
      if (useOAuth && selectedProvider) {
        const userId = 'current-user-id'; // Would get from auth context
        const supportedFormats = oauthConverterService.getSupportedFormats(selectedProvider);
        
        if (supportedFormats.includes(selectedTarget.extension)) {
          // Use OAuth converter
          // Note: This requires fileId from Drive, not local filePath
          // For now, fall back to local conversion
          result = await fileFormatService.convertFile(filePath, selectedTarget.extension);
          setConversionResult(result);
        } else {
          Alert.alert('Format Not Supported', `Provider ${selectedProvider} does not support ${selectedTarget.extension} format. Using local conversion instead.`);
          result = await fileFormatService.convertFile(filePath, selectedTarget.extension);
          setConversionResult(result);
        }
      } else {
        // Use local conversion
        result = await fileFormatService.convertFile(filePath, selectedTarget.extension);
        setConversionResult(result);
      }
      
      if (result.success) {
        Alert.alert(
          'Conversion Successful',
          `File converted to ${selectedTarget.extension.toUpperCase()} format${
            result.sizeReduction ? ` with ${result.sizeReduction}% size reduction` : ''
          }`,
          [
            {
              text: 'OK',
              onPress: () => {
                onConversionComplete?.(result);
                onClose();
              },
            },
          ]
        );
      } else {
        Alert.alert('Conversion Failed', result.error || 'Unknown error occurred');
      }
    } catch (error) {
      Alert.alert('Conversion Error', 'An error occurred during conversion');
    } finally {
      setIsConverting(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const iconMap: { [key: string]: string } = {
      document: 'document-text',
      image: 'image',
      video: 'videocam',
      audio: 'musical-notes',
      spreadsheet: 'grid',
      presentation: 'easel',
      archive: 'archive',
      other: 'document',
    };
    return iconMap[category] || 'document';
  };

  const getCategoryColor = (category: string) => {
    const colorMap: { [key: string]: string } = {
      document: '#3B82F6',
      image: '#10B981',
      video: '#F59E0B',
      audio: '#8B5CF6',
      spreadsheet: '#EF4444',
      presentation: '#06B6D4',
      archive: '#6B7280',
      other: '#9CA3AF',
    };
    return colorMap[category] || theme.colors.primary;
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
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    sourceFileSection: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
    },
    sourceFileTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    sourceFileInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    sourceFileIcon: {
      marginRight: 12,
    },
    sourceFileDetails: {
      flex: 1,
    },
    sourceFileName: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 4,
    },
    sourceFileFormat: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    conversionOptionsSection: {
      marginBottom: 20,
    },
    conversionOptionsTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 16,
    },
    conversionOptionsList: {
      gap: 8,
    },
    conversionOption: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    selectedOption: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary + '10',
    },
    optionIcon: {
      marginRight: 12,
    },
    optionDetails: {
      flex: 1,
    },
    optionName: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 2,
    },
    optionDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    optionBadge: {
      backgroundColor: theme.colors.primary,
      borderRadius: 4,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    optionBadgeText: {
      fontSize: 10,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    disabledButton: {
      backgroundColor: theme.colors.textSecondary,
      opacity: 0.5,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
      marginLeft: 8,
    },
    convertingContainer: {
      alignItems: 'center',
      padding: 32,
    },
    convertingText: {
      fontSize: 16,
      color: theme.colors.text,
      marginTop: 12,
      textAlign: 'center',
    },
    noOptionsContainer: {
      alignItems: 'center',
      padding: 32,
    },
    noOptionsText: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      marginBottom: 8,
    },
    noOptionsSubtext: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    oauthSection: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    oauthHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    oauthTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    toggle: {
      width: 44,
      height: 24,
      borderRadius: 12,
      backgroundColor: theme.colors.textSecondary + '40',
      padding: 2,
      justifyContent: 'center',
    },
    toggleActive: {
      backgroundColor: theme.colors.primary,
    },
    toggleThumb: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: '#FFFFFF',
    },
    toggleThumbActive: {
      alignSelf: 'flex-end',
    },
    providerList: {
      gap: 8,
      marginTop: 12,
    },
    providerOption: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 12,
      backgroundColor: theme.colors.surface,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    providerOptionSelected: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary + '10',
    },
    providerName: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
      flex: 1,
    },
    providerFormats: {
      fontSize: 11,
      color: theme.colors.textSecondary,
      marginRight: 8,
    },
  });

  if (isConverting) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.convertingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.convertingText}>
                Converting to {selectedTarget?.extension.toUpperCase()}...
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  if (!sourceFormat) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.noOptionsContainer}>
              <Ionicons name="warning" size={48} color={theme.colors.textSecondary} />
              <Text style={styles.noOptionsText}>Unsupported File Format</Text>
              <Text style={styles.noOptionsSubtext}>
                This file format cannot be converted
              </Text>
              <TouchableOpacity
                style={[styles.actionButton, styles.secondaryButton, { marginTop: 16 }]}
                onPress={onClose}
              >
                <Text style={styles.buttonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  if (conversionOptions.length === 0) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.noOptionsContainer}>
              <Ionicons name="information-circle" size={48} color={theme.colors.textSecondary} />
              <Text style={styles.noOptionsText}>No Conversion Options</Text>
              <Text style={styles.noOptionsSubtext}>
                This file format cannot be converted to other formats
              </Text>
              <TouchableOpacity
                style={[styles.actionButton, styles.secondaryButton, { marginTop: 16 }]}
                onPress={onClose}
              >
                <Text style={styles.buttonText}>Close</Text>
              </TouchableOpacity>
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
            <Text style={styles.modalTitle}>Convert File</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.sourceFileSection}>
              <Text style={styles.sourceFileTitle}>Source File</Text>
              <View style={styles.sourceFileInfo}>
                <Ionicons
                  name={getCategoryIcon(sourceFormat.category) as any}
                  size={32}
                  color={getCategoryColor(sourceFormat.category)}
                  style={styles.sourceFileIcon}
                />
                <View style={styles.sourceFileDetails}>
                  <Text style={styles.sourceFileName}>
                    {filePath?.split('/').pop() || 'Unknown file'}
                  </Text>
                  <Text style={styles.sourceFileFormat}>
                    {sourceFormat.description} • Max {sourceFormat.maxSize}MB
                  </Text>
                </View>
              </View>
            </View>

            {/* OAuth Provider Selection */}
            {availableProviders.length > 0 && (
              <View style={styles.oauthSection}>
                <View style={styles.oauthHeader}>
                  <Text style={styles.oauthTitle}>Use OAuth Converter (Optional)</Text>
                  <TouchableOpacity
                    style={[styles.toggle, useOAuth && styles.toggleActive]}
                    onPress={() => setUseOAuth(!useOAuth)}
                  >
                    <View style={[styles.toggleThumb, useOAuth && styles.toggleThumbActive]} />
                  </TouchableOpacity>
                </View>
                {useOAuth && (
                  <View style={styles.providerList}>
                    {availableProviders.map((provider) => (
                      <TouchableOpacity
                        key={provider.id}
                        style={[
                          styles.providerOption,
                          selectedProvider === provider.id && styles.providerOptionSelected,
                        ]}
                        onPress={() => setSelectedProvider(provider.id)}
                      >
                        <Text style={styles.providerName}>{provider.name}</Text>
                        <Text style={styles.providerFormats}>
                          {provider.supportedFormats.join(', ').toUpperCase()}
                        </Text>
                        {selectedProvider === provider.id && (
                          <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}

            <View style={styles.conversionOptionsSection}>
              <Text style={styles.conversionOptionsTitle}>Convert To</Text>
              <View style={styles.conversionOptionsList}>
                {conversionOptions.map((option) => (
                  <TouchableOpacity
                    key={option.extension}
                    style={[
                      styles.conversionOption,
                      selectedTarget?.extension === option.extension && styles.selectedOption,
                    ]}
                    onPress={() => setSelectedTarget(option)}
                  >
                    <Ionicons
                      name={getCategoryIcon(option.category) as any}
                      size={24}
                      color={getCategoryColor(option.category)}
                      style={styles.optionIcon}
                    />
                    <View style={styles.optionDetails}>
                      <Text style={styles.optionName}>
                        {option.extension.toUpperCase()}
                      </Text>
                      <Text style={styles.optionDescription}>
                        {option.description} • Max {option.maxSize}MB
                      </Text>
                    </View>
                    <View style={styles.optionBadge}>
                      <Text style={styles.optionBadgeText}>CONVERT</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.primaryButton,
                !selectedTarget && styles.disabledButton,
              ]}
              onPress={handleConvert}
              disabled={!selectedTarget}
            >
              <Ionicons name="refresh" size={20} color="#FFFFFF" />
              <Text style={styles.buttonText}>Convert</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default FileConverterModal;
