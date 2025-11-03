import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DriveService from '../services/DriveService';

interface ServicesHubProps {
  visible: boolean;
  onClose: () => void;
}

const ServicesHub: React.FC<ServicesHubProps> = ({ visible, onClose }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showConverter, setShowConverter] = useState(false);
  const [fileData, setFileData] = useState('');
  const [fileName, setFileName] = useState('');
  const [convertTarget, setConvertTarget] = useState<'type' | 'spread' | 'show'>('type');
  const [convertId, setConvertId] = useState('');
  const [convertDirection, setConvertDirection] = useState<'export' | 'import'>('export');
  const [exportFormat, setExportFormat] = useState<'pdf' | 'docx' | 'xlsx' | 'pptx' | 'txt' | 'csv'>('pdf');
  const [isConverting, setIsConverting] = useState(false);

  const handleCloudDrivenConvert = async () => {
    if (!user?.userId) return;
    const drive = DriveService.getInstance();

    try {
      setIsConverting(true);
      const rate = await drive.checkAndConsumeRate(user.userId, 'convert');
      if (!rate.allowed) {
        Alert.alert('Rate Limit', rate.error || 'Please try again later.');
        return;
      }

      if (convertDirection === 'export') {
        if (!convertId) {
          Alert.alert('Missing ID', 'Enter a document/spreadsheet/presentation ID to export.');
          return;
        }
        const type = convertTarget === 'show' ? 'presentation' : convertTarget === 'spread' ? 'spreadsheet' : 'document';
        // Auto-select format based on type
        let format: 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'txt' | 'csv' = 'pdf';
        if (type === 'document') format = exportFormat === 'xlsx' || exportFormat === 'pptx' || exportFormat === 'csv' ? 'pdf' : exportFormat;
        else if (type === 'spreadsheet') format = exportFormat === 'docx' || exportFormat === 'pptx' ? 'xlsx' : (exportFormat === 'csv' ? 'csv' : 'xlsx');
        else if (type === 'presentation') format = exportFormat === 'docx' || exportFormat === 'xlsx' || exportFormat === 'csv' ? 'pptx' : (exportFormat === 'pptx' ? 'pptx' : 'pdf');
        
        const res = await drive.exportToStandardFormat(user.userId, convertId, type, format);
        if (!res.success || !res.fileData) {
          Alert.alert('Export Failed', res.error || 'Unknown error');
          return;
        }
        setFileData(res.fileData);
        setFileName(res.fileName || `export.${format}`);
        Alert.alert('Exported', `${res.fileName || `export.${format}`} generated. Copy or save to file.`);
      } else {
        if (!fileData.trim() || !fileName.trim()) {
          Alert.alert('Missing File', 'Paste file data and provide a file name.');
          return;
        }
        // Determine mime type from extension
        const extension = fileName.split('.').pop()?.toLowerCase() || '';
        let mimeType = 'application/octet-stream';
        if (extension === 'pdf') mimeType = 'application/pdf';
        else if (extension === 'docx' || extension === 'doc') mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        else if (extension === 'xlsx' || extension === 'xls') mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        else if (extension === 'pptx' || extension === 'ppt') mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
        else if (extension === 'txt') mimeType = 'text/plain';
        else if (extension === 'csv') mimeType = 'text/csv';
        
        const res = await drive.importFromStandardFormat(user.userId, fileData, fileName, mimeType);
        if (!res.success) {
          Alert.alert('Import Failed', res.error || 'Unknown error');
          return;
        }
        Alert.alert('Imported', `Created new ${res.type} with id ${res.newId}`);
        setFileData('');
        setFileName('');
        setConvertId('');
      }
    } catch (e) {
      Alert.alert('Error', 'Conversion failed.');
    } finally {
      await drive.finishRate(user!.userId, 'convert');
      setIsConverting(false);
    }
  };

  const services = [
    {
      id: 'file-converter',
      title: 'File Converter',
      description: 'Export/import using standard formats (PDF, DOCX, XLSX, PPTX)',
      icon: 'document-text',
      color: '#3154A5',
      onPress: () => setShowConverter(true),
    },
    {
      id: 'document-collaboration',
      title: 'Document Collaboration',
      description: 'Real-time document editing and sharing',
      icon: 'people',
      color: '#8B5CF6',
      onPress: () => Alert.alert('Coming Soon', 'Document collaboration features'),
    },
    {
      id: 'ai-services',
      title: 'AI Services',
      description: 'AI-powered content generation and analysis',
      icon: 'sparkles',
      color: '#F59E0B',
      onPress: () => Alert.alert('AI Services', 'AI-powered tools and services'),
    },
    {
      id: 'learning-tools',
      title: 'Learning Tools',
      description: 'Educational resources and interactive content',
      icon: 'school',
      color: '#EF4444',
      onPress: () => Alert.alert('Learning Tools', 'Educational resources and tools'),
    },
    {
      id: 'community-support',
      title: 'Community Support',
      description: 'Help and support from the community',
      icon: 'help-circle',
      color: '#06B6D4',
      onPress: () => Alert.alert('Community Support', 'Get help from the community'),
    },
  ];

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
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    servicesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    serviceCard: {
      width: '48%',
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    serviceIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    serviceTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      textAlign: 'center',
      marginBottom: 4,
    },
    serviceDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: 16,
    },
    taxNotice: {
      backgroundColor: '#F0FDF4',
      borderRadius: 8,
      padding: 12,
      marginTop: 16,
      borderLeftWidth: 4,
      borderLeftColor: '#10B981',
    },
    taxNoticeText: {
      fontSize: 14,
      color: '#059669',
      fontWeight: '600',
    },
    // Converter modal styles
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
    row: {
      flexDirection: 'row',
      gap: 8,
      marginVertical: 8,
    },
    toggle: {
      flex: 1,
      backgroundColor: '#F3F4F6',
      borderRadius: 8,
      paddingVertical: 10,
      alignItems: 'center',
    },
    toggleActive: {
      backgroundColor: '#3154A5',
    },
    toggleText: {
      fontSize: 13,
      color: '#6B7280',
      fontWeight: '600',
    },
    toggleTextActive: {
      color: '#fff',
    },
    textArea: {
      maxHeight: 240,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 8,
      backgroundColor: theme.colors.background,
    },
    inputMultiline: {
      minHeight: 120,
      padding: 12,
      color: theme.colors.text,
    },
  });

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
              <Text style={styles.modalTitle}>Community Services</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.servicesGrid}>
                {services.map((service) => (
                  <TouchableOpacity
                    key={service.id}
                    style={styles.serviceCard}
                    onPress={service.onPress}
                  >
                    <View style={[styles.serviceIcon, { backgroundColor: service.color + '20' }]}>
                      <Ionicons name={service.icon as any} size={24} color={service.color} />
                    </View>
                    <Text style={styles.serviceTitle}>{service.title}</Text>
                    <Text style={styles.serviceDescription}>{service.description}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.taxNotice}>
                <Text style={styles.taxNoticeText}>
                  💡 Tax-Free Notice: All dispensed coins are considered donations and are tax-free!
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* File Converter Modal */}
      <Modal visible={showConverter} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={styles.subModalContent}>
            <Text style={styles.subModalTitle}>File Converter</Text>
            <Text style={styles.modalSubtitle}>Export/import documents using standard formats (PDF, DOCX, XLSX, PPTX) - frictionless file on/off ramps</Text>

            <View style={styles.row}>
              <TouchableOpacity style={[styles.toggle, convertDirection==='export' && styles.toggleActive]} onPress={() => setConvertDirection('export')}>
                <Text style={[styles.toggleText, convertDirection==='export' && styles.toggleTextActive]}>Export</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.toggle, convertDirection==='import' && styles.toggleActive]} onPress={() => setConvertDirection('import')}>
                <Text style={[styles.toggleText, convertDirection==='import' && styles.toggleTextActive]}>Import</Text>
              </TouchableOpacity>
            </View>

            {convertDirection === 'export' && (
              <>
                <View style={styles.row}>
                  {(['type','spread','show'] as const).map(k => (
                    <TouchableOpacity key={k} style={[styles.toggle, convertTarget===k && styles.toggleActive]} onPress={() => setConvertTarget(k)}>
                      <Text style={[styles.toggleText, convertTarget===k && styles.toggleTextActive]}>{k.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Enter item ID to export"
                  value={convertId}
                  onChangeText={setConvertId}
                />
                <View style={styles.row}>
                  {(['pdf','docx','xlsx','pptx','txt','csv'] as const).map(f => (
                    <TouchableOpacity key={f} style={[styles.toggle, exportFormat===f && styles.toggleActive]} onPress={() => setExportFormat(f)}>
                      <Text style={[styles.toggleText, exportFormat===f && styles.toggleTextActive]}>{f.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {fileData && (
                  <ScrollView style={styles.textArea}>
                    <TextInput
                      style={styles.inputMultiline}
                      placeholder="Exported file data will appear here"
                      value={fileData}
                      onChangeText={setFileData}
                      multiline
                      editable={false}
                    />
                  </ScrollView>
                )}
              </>
            )}

            {convertDirection === 'import' && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="File name (e.g., document.pdf)"
                  value={fileName}
                  onChangeText={setFileName}
                />
                <ScrollView style={styles.textArea}>
                  <TextInput
                    style={styles.inputMultiline}
                    placeholder="Paste file data here (JSON/text/CSV)"
                    value={fileData}
                    onChangeText={setFileData}
                    multiline
                  />
                </ScrollView>
              </>
            )}

            <View style={styles.buttonRow}>
              <TouchableOpacity style={[styles.button, isConverting && { opacity: 0.6 }]} onPress={handleCloudDrivenConvert} disabled={isConverting}>
                <Text style={styles.buttonText}>{isConverting ? 'Working...' : (convertDirection==='export' ? `Export to ${exportFormat.toUpperCase()}` : 'Import File')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => {
                setShowConverter(false);
                setFileData('');
                setFileName('');
                setConvertId('');
              }}>
                <Text style={styles.buttonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

export default ServicesHub;
