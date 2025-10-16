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
import { CloudDrivenFile } from '../types/driveSystem';

interface ServicesHubProps {
  visible: boolean;
  onClose: () => void;
}

const ServicesHub: React.FC<ServicesHubProps> = ({ visible, onClose }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showConverter, setShowConverter] = useState(false);
  const [cdJson, setCdJson] = useState('');
  const [convertTarget, setConvertTarget] = useState<'type' | 'spread' | 'show'>('type');
  const [convertId, setConvertId] = useState('');
  const [convertDirection, setConvertDirection] = useState<'export' | 'import'>('export');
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
        const res = await drive.exportToCloudDriven(user.userId, convertId, convertTarget === 'show' ? 'presentation' : convertTarget === 'spread' ? 'spreadsheet' : 'document');
        if (!res.success || !res.file) {
          Alert.alert('Export Failed', res.error || 'Unknown error');
          return;
        }
        setCdJson(JSON.stringify(res.file, null, 2));
        Alert.alert('Exported', '.cd JSON generated below. You can copy/save it.');
      } else {
        if (!cdJson.trim()) {
          Alert.alert('Missing .cd JSON', 'Paste a valid Cloud Driven file JSON.');
          return;
        }
        let parsed: CloudDrivenFile;
        try {
          parsed = JSON.parse(cdJson);
        } catch {
          Alert.alert('Invalid JSON', 'Please provide a valid .cd JSON.');
          return;
        }
        const res = await drive.importFromCloudDriven(user.userId, parsed);
        if (!res.success) {
          Alert.alert('Import Failed', res.error || 'Unknown error');
          return;
        }
        Alert.alert('Imported', `Created new item with id ${res.newId}`);
        setCdJson('');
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
      id: 'cloud-driven-converter',
      title: 'Cloud Driven Converter',
      description: 'Convert documents to/from .cd format',
      icon: 'document-text',
      color: '#3154A5',
      onPress: () => setShowConverter(true),
    },
    {
      id: 'ai-tax-bot',
      title: 'AI Tax Bot',
      description: 'Tax assistance (dispensed coins are tax-free)',
      icon: 'calculator',
      color: '#10B981',
      onPress: () => Alert.alert('Tax Bot', 'Dispensed coins are tax-free donations!'),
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

      {/* Cloud Driven Converter Modal */}
      <Modal visible={showConverter} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={styles.subModalContent}>
            <Text style={styles.subModalTitle}>Cloud Driven Converter</Text>
            <Text style={styles.modalSubtitle}>Export your items to .cd or import from .cd JSON.</Text>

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
              </>
            )}

            {convertDirection === 'import' && (
              <ScrollView style={styles.textArea}>
                <TextInput
                  style={styles.inputMultiline}
                  placeholder="Paste .cd JSON here"
                  value={cdJson}
                  onChangeText={setCdJson}
                  multiline
                />
              </ScrollView>
            )}

            <View style={styles.buttonRow}>
              <TouchableOpacity style={[styles.button, isConverting && { opacity: 0.6 }]} onPress={handleCloudDrivenConvert} disabled={isConverting}>
                <Text style={styles.buttonText}>{isConverting ? 'Working...' : (convertDirection==='export' ? 'Export to .cd' : 'Import .cd')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => setShowConverter(false)}>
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
