import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DiscordWidgetService from '../../services/DiscordWidgetService';

interface WidgetTabProps {
  projectName: string;
}

const WidgetTab: React.FC<WidgetTabProps> = ({ projectName }) => {
  const [widgetConfig, setWidgetConfig] = useState({
    theme: 'snek-blue',
    size: 'medium',
    showWatermark: false
  });

  const widgetService = DiscordWidgetService.getInstance();

  const themes = [
    { id: 'snek-blue', name: 'SNEK Blue', color: '#007DFF' },
    { id: 'rainbow-1', name: 'Rainbow 1', color: '#FF6B6B' },
    { id: 'rainbow-2', name: 'Rainbow 2', color: '#4ECDC4' },
    { id: 'rainbow-3', name: 'Rainbow 3', color: '#45B7D1' },
    { id: 'rainbow-4', name: 'Rainbow 4', color: '#96CEB4' },
    { id: 'rainbow-5', name: 'Rainbow 5', color: '#FFEAA7' },
    { id: 'rainbow-6', name: 'Rainbow 6', color: '#DDA0DD' },
    { id: 'rainbow-7', name: 'Rainbow 7', color: '#98D8C8' }
  ];

  const generateWidgetCode = () => {
    const config = {
      projectName,
      theme: widgetConfig.theme,
      size: widgetConfig.size,
      showWatermark: widgetConfig.showWatermark,
      userId: 'current_user'
    };
    
    return widgetService.generateWidgetCode(config);
  };

  const getThemeColor = (theme: string) => {
    const themeObj = themes.find(t => t.id === theme);
    return themeObj?.color || '#007DFF';
  };

  const copyToClipboard = (text: string, type: string) => {
    // In real implementation, use Clipboard API
    console.log(`Copied ${type}:`, text);
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Widget Customization</Text>
      
      <View style={styles.widgetPreview}>
        <Text style={styles.previewTitle}>Live Preview</Text>
        <View style={[styles.widgetPreviewBox, { backgroundColor: getThemeColor(widgetConfig.theme) }]}>
          <View style={styles.playButtonContainer}>
            <TouchableOpacity style={[styles.playButton, { backgroundColor: getThemeColor(widgetConfig.theme) }]}>
              <Ionicons name="play" size={24} color="#FFF" />
              <Text style={styles.playButtonText}>Play</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.verificationSteps}>
            Start (Login) → Play (AD) → Sign (Connect) → Play → Sign (Active)
          </Text>
          <Text style={styles.widgetPreviewSubtext}>Verification Widget • Interactive</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Theme Options</Text>
      <View style={styles.themeGrid}>
        {themes.map((theme) => (
          <TouchableOpacity
            key={theme.id}
            style={[
              styles.themeOption,
              widgetConfig.theme === theme.id && styles.themeOptionSelected
            ]}
            onPress={() => setWidgetConfig({...widgetConfig, theme: theme.id})}
          >
            <View style={[styles.themeColor, { backgroundColor: theme.color }]} />
            <Text style={styles.themeName}>{theme.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.switchContainer}>
        <Text style={styles.switchLabel}>Show Watermark</Text>
        <Switch
          value={widgetConfig.showWatermark}
          onValueChange={(value) => setWidgetConfig({...widgetConfig, showWatermark: value})}
        />
      </View>

      <Text style={styles.sectionTitle}>Generated Code</Text>
      
      <View style={styles.codeContainer}>
        <Text style={styles.codeTitle}>HTML Code</Text>
        <Text style={styles.codeText}>{generateWidgetCode().html}</Text>
        <TouchableOpacity 
          style={styles.copyButton}
          onPress={() => copyToClipboard(generateWidgetCode().html, 'HTML')}
        >
          <Ionicons name="copy" size={16} color="#007AFF" />
          <Text style={styles.copyButtonText}>Copy HTML</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.codeContainer}>
        <Text style={styles.codeTitle}>Direct Link</Text>
        <Text style={styles.codeText}>{generateWidgetCode().iframe}</Text>
        <TouchableOpacity 
          style={styles.copyButton}
          onPress={() => copyToClipboard(generateWidgetCode().iframe, 'Link')}
        >
          <Ionicons name="copy" size={16} color="#007AFF" />
          <Text style={styles.copyButtonText}>Copy Link</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.cleanButton}>
        <Ionicons name="refresh" size={16} color="#007AFF" />
        <Text style={styles.cleanButtonText}>Clean & Reset</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  widgetPreview: {
    marginBottom: 24,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    marginBottom: 12,
  },
  widgetPreviewBox: {
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  widgetPreviewText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  widgetPreviewSubtext: {
    color: '#FFF',
    fontSize: 12,
    opacity: 0.8,
  },
  playButtonContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  playButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  verificationSteps: {
    color: '#FFF',
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 8,
    opacity: 0.9,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 24,
  },
  themeOption: {
    width: '23%',
    alignItems: 'center',
    marginBottom: 16,
    marginHorizontal: '1%',
  },
  themeOptionSelected: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 8,
  },
  themeColor: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginBottom: 8,
  },
  themeName: {
    fontSize: 12,
    color: '#000',
    textAlign: 'center',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 12,
  },
  switchLabel: {
    fontSize: 16,
    color: '#000',
  },
  codeContainer: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  codeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  codeText: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  copyButtonText: {
    color: '#007AFF',
    fontSize: 14,
    marginLeft: 4,
  },
  cleanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  cleanButtonText: {
    color: '#007AFF',
    fontSize: 14,
    marginLeft: 4,
  },
});

export default WidgetTab;
