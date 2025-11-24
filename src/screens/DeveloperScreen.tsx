import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DriveService from '../services/DriveService';
import Terminal from '../components/terminal/Terminal';
import DeveloperTabs from '../components/developer/DeveloperTabs';
import SmartOAuthRouter from '../components/SmartOAuthRouter';

const DeveloperScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showConverter, setShowConverter] = useState(false);
  const [convertDirection, setConvertDirection] = useState<'export' | 'import'>('export');
  const [convertTarget, setConvertTarget] = useState<'type' | 'spread' | 'show'>('type');
  const [convertId, setConvertId] = useState('');
  const [exportFormat, setExportFormat] = useState<'pdf' | 'docx' | 'xlsx' | 'pptx' | 'txt' | 'csv'>('pdf');
  const [fileData, setFileData] = useState('');
  const [fileName, setFileName] = useState('');
  const [isConverting, setIsConverting] = useState(false);

  const handleConvert = async () => {
    if (!user?.userId) return;
    const drive = DriveService.getInstance();
    try {
      setIsConverting(true);
      if (convertDirection === 'export') {
        if (!convertId) {
          Alert.alert('Missing ID', 'Enter an ID to export.');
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
        Alert.alert('Exported', `${res.fileName || `export.${format}`} generated below. Copy or save to file.`);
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
        if (!res.success) { Alert.alert('Import Failed', res.error || 'Unknown error'); return; }
        Alert.alert('Imported', `Created new ${res.type} with id ${res.newId}`);
        setFileData('');
        setFileName('');
      }
    } catch (e) {
      Alert.alert('Error', 'Conversion failed.');
    } finally {
      setIsConverting(false);
    }
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    header: { padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { fontSize: 20, fontWeight: '700', color: theme.colors.text },
    description: { fontSize: 14, color: theme.colors.textSecondary, marginBottom: 12 },
    section: { padding: 16, gap: 12 },
    card: { backgroundColor: theme.colors.card, borderRadius: 12, padding: 16 },
    button: { backgroundColor: theme.colors.primary, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: '600' },
    row: { flexDirection: 'row', gap: 8, marginVertical: 8 },
    toggle: { flex: 1, backgroundColor: '#F3F4F6', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
    toggleActive: { backgroundColor: '#3154A5' },
    toggleText: { fontSize: 13, color: '#6B7280', fontWeight: '600' },
    toggleTextActive: { color: '#fff' },
    input: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, padding: 12, fontSize: 16, color: theme.colors.text, backgroundColor: theme.colors.background },
    textArea: { minHeight: 160, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, backgroundColor: theme.colors.background, padding: 12 },
    modal: { padding: 16, gap: 12 },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 16 },
    emptyText: { fontSize: 20, fontWeight: '700' },
    emptySubtext: { fontSize: 14, textAlign: 'center', maxWidth: 300 },
    connectButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12 },
    connectButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  });

  // Show OAuth router if not authenticated
  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Developer Tools</Text>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="code-slash" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>
            Connect GitHub
          </Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            Connect your GitHub account to access developer features
          </Text>
          {showOAuthRouter ? (
            <SmartOAuthRouter
              targetFeature="developer"
              onComplete={() => {
                setShowOAuthRouter(false);
              }}
              onCancel={() => setShowOAuthRouter(false)}
            />
          ) : (
            <TouchableOpacity
              onPress={() => setShowOAuthRouter(true)}
              style={[styles.connectButton, { backgroundColor: theme.colors.primary }]}
            >
              <Ionicons name="log-in" size={20} color="#FFFFFF" />
              <Text style={styles.connectButtonText}>Set Up OAuth</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Developer Tools</Text>
        <TouchableOpacity onPress={() => setShowConverter(true)}>
          <Ionicons name="document-text" size={22} color={theme.colors.text} />
        </TouchableOpacity>
      </View>
      <DeveloperTabs
            onCOPress={() => {
              // Navigate to CO page or show CO details
              Alert.alert('CO', 'CO balance and details');
            }}
          />
      <ScrollView style={{ flex: 1 }}>
        <View style={styles.section}>

          <View style={styles.card}>
            <Text style={styles.title}>Remove Your Data Online</Text>
            <Text>Protect your privacy & remove personal data from the internet</Text>
            <View style={styles.row}>
              <TouchableOpacity style={[styles.button, { backgroundColor: '#4680FF' }]} onPress={async () => { try { const can = await Linking.canOpenURL('https://nordvpn.com/'); if (can) await Linking.openURL('https://nordvpn.com/'); else Alert.alert('Unavailable', 'Cannot open NordVPN link.'); } catch { Alert.alert('Error', 'Failed to open NordVPN.'); } }}>
                <Text style={styles.buttonText}>NordVPN + Data Removal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button, { backgroundColor: '#00D4AA' }]} onPress={async () => { try { const can = await Linking.canOpenURL('https://surfshark.com/'); if (can) await Linking.openURL('https://surfshark.com/'); else Alert.alert('Unavailable', 'Cannot open Surfshark link.'); } catch { Alert.alert('Error', 'Failed to open Surfshark.'); } }}>
                <Text style={styles.buttonText}>Surfshark + Incogni</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.row}>
              <TouchableOpacity style={[styles.button]} onPress={async () => { try { const can = await Linking.canOpenURL('https://mullvad.net/'); if (can) await Linking.openURL('https://mullvad.net/'); else Alert.alert('Unavailable', 'Cannot open Mullvad link.'); } catch { Alert.alert('Error', 'Failed to open Mullvad.'); } }}>
                <Text style={styles.buttonText}>Mullvad</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button]} onPress={async () => { try { const can = await Linking.canOpenURL('https://protonvpn.com/'); if (can) await Linking.openURL('https://protonvpn.com/'); else Alert.alert('Unavailable', 'Cannot open Proton link.'); } catch { Alert.alert('Error', 'Failed to open Proton VPN.'); } }}>
                <Text style={styles.buttonText}>Proton VPN</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.button]} onPress={async () => { try { const can = await Linking.canOpenURL('https://www.ivpn.net/'); if (can) await Linking.openURL('https://www.ivpn.net/'); else Alert.alert('Unavailable', 'Cannot open IVPN link.'); } catch { Alert.alert('Error', 'Failed to open IVPN.'); } }}>
                <Text style={styles.buttonText}>IVPN</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.card}>
            <Text style={styles.title}>File Converter</Text>
            <Text style={styles.description}>Export/import documents using standard formats (PDF, DOCX, XLSX, PPTX) - frictionless file on/off ramps</Text>
            <View style={styles.row}>
              <TouchableOpacity style={[styles.toggle, convertDirection==='export' && styles.toggleActive]} onPress={() => setConvertDirection('export')}>
                <Text style={[styles.toggleText, convertDirection==='export' && styles.toggleTextActive]}>Export</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.toggle, convertDirection==='import' && styles.toggleActive]} onPress={() => setConvertDirection('import')}>
                <Text style={[styles.toggleText, convertDirection==='import' && styles.toggleTextActive]}>Import</Text>
              </TouchableOpacity>
            </View>
            {convertDirection==='export' && (
              <>
                <View style={styles.row}>
                  {(['type','spread','show'] as const).map(k => (
                    <TouchableOpacity key={k} style={[styles.toggle, convertTarget===k && styles.toggleActive]} onPress={() => setConvertTarget(k)}>
                      <Text style={[styles.toggleText, convertTarget===k && styles.toggleTextActive]}>{k.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput style={styles.input} placeholder="Enter item ID to export" value={convertId} onChangeText={setConvertId}/>
                <View style={styles.row}>
                  {(['pdf','docx','xlsx','pptx','txt','csv'] as const).map(f => (
                    <TouchableOpacity key={f} style={[styles.toggle, exportFormat===f && styles.toggleActive]} onPress={() => setExportFormat(f)}>
                      <Text style={[styles.toggleText, exportFormat===f && styles.toggleTextActive]}>{f.toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
            {convertDirection==='import' && (
              <>
                <TextInput style={styles.input} placeholder="File name (e.g., document.pdf)" value={fileName} onChangeText={setFileName}/>
                <TextInput style={styles.textArea} placeholder="Paste file data here (JSON/text/CSV)" value={fileData} onChangeText={setFileData} multiline/>
              </>
            )}
            <TouchableOpacity style={[styles.button, isConverting && { opacity: 0.6 }]} onPress={handleConvert} disabled={isConverting}>
              <Text style={styles.buttonText}>{isConverting ? 'Working...' : (convertDirection==='export' ? `Export to ${exportFormat.toUpperCase()}` : 'Import File')}</Text>
            </TouchableOpacity>
            {convertDirection==='export' && fileData && (
              <TextInput style={styles.textArea} placeholder="Exported file data will appear here" value={fileData} onChangeText={setFileData} multiline editable={false}/>
            )}
          </View>
          
          {/* Terminal Section */}
          <View style={styles.card}>
            <Text style={styles.title}>Terminal</Text>
            <Text style={styles.description}>Execute commands and interact with cloud services</Text>
            {user?.userId && (
              <Terminal 
                userId={user.userId} 
                context={{ screen: 'Developer' }}
                height={400}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default DeveloperScreen;

