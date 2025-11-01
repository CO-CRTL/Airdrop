import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, TextInput, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import CommunityOAuthRegistryService, { CommunityOAuthProvider } from '../services/CommunityOAuthRegistryService';

type CommunityTab = 'SHOUTOUTS' | 'OAUTH+';

const sources = [
  { label: 'API Docs', url: 'https://example.com/api-docs' },
  { label: 'Security & Terms', url: 'https://example.com/security' },
  { label: 'Extension', url: 'https://chrome.google.com/webstore' },
];

const CommunityScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [active, setActive] = useState<CommunityTab>('SHOUTOUTS');
  const [shoutText, setShoutText] = useState('');
  const [shoutouts, setShoutouts] = useState<Array<{ id: string; user: string; text: string; at: Date }>>([]);

  const registry = useMemo(() => CommunityOAuthRegistryService.getInstance(), []);
  const [providers, setProviders] = useState<CommunityOAuthProvider[]>([]);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [newProviderName, setNewProviderName] = useState('');
  const [newProviderUrl, setNewProviderUrl] = useState('');
  const [newProviderDesc, setNewProviderDesc] = useState('');

  useEffect(() => {
    const loadProviders = async () => {
      const list = await registry.listProviders();
      setProviders(list);
    };
    loadProviders();
  }, [registry]);

  const tabs: Array<{ key: CommunityTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = useMemo(() => ([
    { key: 'SHOUTOUTS', label: 'Shoutouts', icon: 'megaphone' },
    { key: 'OAUTH+', label: 'OAuth+', icon: 'extension-puzzle' },
  ]), []);

  const renderTabs = () => (
    <View style={[styles.tabRow, { backgroundColor: theme.colors.surface }]}>
      {tabs.map(t => (
        <TouchableOpacity key={t.key} style={[styles.tabBtn, active === t.key && { borderBottomColor: theme.colors.primary, borderBottomWidth: 2 }]} onPress={() => setActive(t.key)}>
          <Ionicons name={t.icon} size={18} color={active === t.key ? theme.colors.primary : theme.colors.textSecondary} />
          <Text style={[styles.tabText, { color: active === t.key ? theme.colors.primary : theme.colors.textSecondary }]}>{t.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderSources = () => (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Sources & Integrations</Text>
      <View style={styles.sourceList}>
        {sources.map(s => (
          <TouchableOpacity key={s.label} style={styles.sourceItem} onPress={() => Linking.openURL(s.url)}>
            <Ionicons name="link" size={16} color={theme.colors.primary} />
            <Text style={[styles.sourceText, { color: theme.colors.primary }]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderShoutouts = () => (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Shoutouts</Text>
      <Text style={[styles.muted, { color: theme.colors.textSecondary }]}>Share a quick shoutout to the community.</Text>
      <View style={styles.shoutComposer}>
        <TextInput
          style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.border }]}
          placeholder="Type your shoutout..."
          placeholderTextColor={theme.colors.textSecondary}
          value={shoutText}
          onChangeText={setShoutText}
        />
        <TouchableOpacity
          style={[styles.postBtn, { backgroundColor: theme.colors.primary }]}
          onPress={() => {
            if (!shoutText.trim()) return;
            setShoutouts(prev => [{ id: `s_${Date.now()}`, user: user?.username || 'User', text: shoutText.trim(), at: new Date() }, ...prev]);
            setShoutText('');
          }}
        >
          <Ionicons name="send" size={16} color="#fff" />
          <Text style={styles.postBtnText}>Post</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.shoutList}>
        {shoutouts.map(s => (
          <View key={s.id} style={styles.shoutItem}>
            <Text style={[styles.shoutUser, { color: theme.colors.text }]}>{s.user}</Text>
            <Text style={[styles.shoutText, { color: theme.colors.text }]}>{s.text}</Text>
            <Text style={[styles.shoutTime, { color: theme.colors.textSecondary }]}>{s.at.toLocaleString()}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const handleAddProvider = async () => {
    if (!user?.userId) {
      Alert.alert('Login required', 'Please log in to register a provider.');
      return;
    }
    try {
      const rec = await registry.registerProvider(user.userId, {
        name: newProviderName.trim() || 'Custom Provider',
        displayName: newProviderName.trim() || 'Custom Provider',
        description: newProviderDesc.trim() || undefined,
        icon: undefined,
        color: undefined,
        category: 'education',
        oauthUrl: newProviderUrl.trim() || undefined,
        redirectUri: undefined,
        scopes: [],
        hasOAuth: !!newProviderUrl.trim(),
      });
      setProviders(prev => [rec, ...prev]);
      setShowAddProvider(false);
      setNewProviderName('');
      setNewProviderUrl('');
      setNewProviderDesc('');
    } catch (e) {
      Alert.alert('Error', 'Failed to register provider');
    }
  };

  const renderOAuthPlus = () => (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>OAuth+</Text>
      <Text style={[styles.muted, { color: theme.colors.textSecondary }]}>Anyone can add a provider via the Connect Widget.</Text>

      <View style={styles.oauthActions}>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.colors.primary }]} onPress={() => setShowAddProvider(true)}>
          <Ionicons name="add-circle" size={18} color="#fff" />
          <Text style={styles.actionBtnText}>Add Provider</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#10B981' }]} onPress={() => Linking.openURL('https://chrome.google.com/webstore')}>
          <Ionicons name="extension-puzzle" size={18} color="#fff" />
          <Text style={styles.actionBtnText}>Open Extension</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.providerList}>
        {providers.length === 0 ? (
          <Text style={[styles.muted, { color: theme.colors.textSecondary }]}>No community providers yet.</Text>
        ) : (
          providers.map(p => (
            <View key={p.id} style={styles.providerItem}>
              <View style={styles.providerHeader}>
                <Text style={[styles.providerName, { color: theme.colors.text }]}>{p.displayName}</Text>
                {p.oauthUrl ? (
                  <TouchableOpacity onPress={() => Linking.openURL(p.oauthUrl!)}>
                    <Text style={[styles.providerLink, { color: theme.colors.primary }]}>Connect</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              {p.description ? (
                <Text style={[styles.providerDesc, { color: theme.colors.textSecondary }]}>{p.description}</Text>
              ) : null}
            </View>
          ))
        )}
      </View>

      {/* Add Provider Modal */}
      <Modal visible={showAddProvider} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface }]}> 
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Add Provider</Text>
            <TextInput
              style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.border }]}
              placeholder="Provider Name"
              placeholderTextColor={theme.colors.textSecondary}
              value={newProviderName}
              onChangeText={setNewProviderName}
            />
            <TextInput
              style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.border }]}
              placeholder="OAuth URL (optional)"
              placeholderTextColor={theme.colors.textSecondary}
              value={newProviderUrl}
              onChangeText={setNewProviderUrl}
            />
            <TextInput
              style={[styles.textArea, { color: theme.colors.text, borderColor: theme.colors.border }]}
              placeholder="Description (optional)"
              placeholderTextColor={theme.colors.textSecondary}
              value={newProviderDesc}
              onChangeText={setNewProviderDesc}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.colors.primary }]} onPress={handleAddProvider}>
                <Text style={styles.actionBtnText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#6B7280' }]} onPress={() => setShowAddProvider(false)}>
                <Text style={styles.actionBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );


  return (
    <View style={styles.container}>
      {renderTabs()}
      <ScrollView contentContainerStyle={styles.content}>
        {active === 'SHOUTOUTS' && renderShoutouts()}
        {active === 'OAUTH+' && renderOAuthPlus()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabRow: { flexDirection: 'row', paddingHorizontal: 12, gap: 16, paddingVertical: 8 },
  tabBtn: { paddingVertical: 8, alignItems: 'center' },
  tabText: { fontSize: 12, marginTop: 4 },
  content: { padding: 12, gap: 12 },
  card: { borderRadius: 12, padding: 12 },
  cardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  muted: { fontSize: 12 },
  sourceList: { gap: 8 },
  sourceItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Shoutouts
  shoutComposer: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 },
  input: { flex: 1, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  postBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8 },
  postBtnText: { color: '#fff', fontWeight: '600' },
  shoutList: { marginTop: 12, gap: 10 },
  shoutItem: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 10 },
  shoutUser: { fontWeight: '700', marginBottom: 4 },
  shoutText: { fontSize: 14 },
  shoutTime: { fontSize: 12, marginTop: 6 },
  // OAuth+
  oauthActions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8 },
  actionBtnText: { color: '#fff', fontWeight: '600' },
  providerList: { gap: 10 },
  providerItem: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 10 },
  providerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  providerName: { fontSize: 14, fontWeight: '700' },
  providerLink: { fontSize: 13, fontWeight: '700' },
  providerDesc: { fontSize: 12, marginTop: 6 },
  // Modal
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalCard: { width: '100%', maxWidth: 520, borderRadius: 12, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  textArea: { borderWidth: 1, borderRadius: 8, padding: 12, minHeight: 80, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 8, marginTop: 12, justifyContent: 'flex-end' },
});

export default CommunityScreen;


