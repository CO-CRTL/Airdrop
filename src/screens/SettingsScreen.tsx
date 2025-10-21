import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import OAuthContentPreferencesToggle from '../components/OAuthContentPreferencesToggle';
import ContentPreferencesModal from '../components/ContentPreferencesModal';

const SettingsScreen: React.FC = () => {
  const { theme } = useTheme();
  const [showContentPrefs, setShowContentPrefs] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Content</Text>
          <TouchableOpacity
            style={[styles.item, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => setShowContentPrefs(true)}
          >
            <Ionicons name="tune" size={20} color={theme.colors.primary} />
            <Text style={[styles.itemText, { color: theme.colors.text }]}>Content Preferences</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Platforms</Text>
          {/* OAuth platform settings with algorithm weights */}
          <OAuthContentPreferencesToggle visible={true} onClose={() => {}} />
        </View>
      </ScrollView>

      <ContentPreferencesModal visible={showContentPrefs} onClose={() => setShowContentPrefs(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 54,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  content: {
    padding: 16,
    gap: 16 as any,
  },
  section: {
    gap: 10 as any,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10 as any,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  itemText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default SettingsScreen;


