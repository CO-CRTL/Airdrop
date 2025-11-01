import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import DriveService from '../services/DriveService';
import { CloudDrivenFile } from '../types/driveSystem';
import Terminal from '../components/terminal/Terminal';

const DeveloperScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showConverter, setShowConverter] = useState(false);
  const [convertDirection, setConvertDirection] = useState<'export' | 'import'>('export');
  const [convertTarget, setConvertTarget] = useState<'type' | 'spread' | 'show'>('type');
  const [convertId, setConvertId] = useState('');
  const [cdJson, setCdJson] = useState('');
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
        const res = await drive.exportToCloudDriven(user.userId, convertId, convertTarget === 'show' ? 'presentation' : convertTarget === 'spread' ? 'spreadsheet' : 'document');
        if (!res.success || !res.file) {
          Alert.alert('Export Failed', res.error || 'Unknown error');
          return;
        }
        setCdJson(JSON.stringify(res.file, null, 2));
        Alert.alert('Exported', '.cd JSON generated below.');
      } else {
        if (!cdJson.trim()) {
          Alert.alert('Missing .cd JSON', 'Paste a valid .cd JSON.');
          return;
        }
        let parsed: CloudDrivenFile;
        try { parsed = JSON.parse(cdJson); } catch { Alert.alert('Invalid JSON', 'Please provide a valid .cd JSON.'); return; }
        const res = await drive.importFromCloudDriven(user.userId, parsed);
        if (!res.success) { Alert.alert('Import Failed', res.error || 'Unknown error'); return; }
        Alert.alert('Imported', `Created new item with id ${res.newId}`);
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
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Developer Tools</Text>
        <TouchableOpacity onPress={() => setShowConverter(true)}>
          <Ionicons name="document-text" size={22} color={theme.colors.text} />
        </TouchableOpacity>
      </View>
      <ScrollView>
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
            <Text style={styles.title}>Cloud Driven Converter</Text>
            <Text>Convert documents to/from .cd format (free converter)</Text>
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
              </>
            )}
            {convertDirection==='import' && (
              <TextInput style={styles.textArea} placeholder="Paste .cd JSON here" value={cdJson} onChangeText={setCdJson} multiline/>
            )}
            <TouchableOpacity style={[styles.button, isConverting && { opacity: 0.6 }]} onPress={handleConvert} disabled={isConverting}>
              <Text style={styles.buttonText}>{isConverting ? 'Working...' : (convertDirection==='export' ? 'Export to .cd' : 'Import .cd')}</Text>
            </TouchableOpacity>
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

