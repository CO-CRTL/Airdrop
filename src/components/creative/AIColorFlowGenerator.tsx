/**
 * AI Color Flow Generator
 * Ask AI to generate and apply color flows to pages
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import ColorFlowService, { AIColorFlowRequest } from '../../services/ColorFlowService';
import ColorPaletteService from '../../services/ColorPaletteService';

interface AIColorFlowGeneratorProps {
  visible: boolean;
  onClose: () => void;
  pageId: string;
  onFlowGenerated?: (flowId: string) => void;
}

const AIColorFlowGenerator: React.FC<AIColorFlowGeneratorProps> = ({
  visible,
  onClose,
  pageId,
  onFlowGenerated,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [description, setDescription] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<'cursor_dark' | 'snek_bright' | 'custom'>('snek_bright');
  const [selectedFlowType, setSelectedFlowType] = useState<'cycle' | 'layer' | 'block'>('cycle');
  const [generating, setGenerating] = useState(false);

  const colorFlowService = ColorFlowService.getInstance();
  const colorPaletteService = ColorPaletteService.getInstance();

  const handleGenerate = async () => {
    if (!description.trim()) {
      Alert.alert('Error', 'Please describe the color flow you want');
      return;
    }

    if (!user?.userId) {
      Alert.alert('Error', 'Please log in to generate flows');
      return;
    }

    setGenerating(true);
    try {
      const request: AIColorFlowRequest = {
        pageId,
        description,
        flowType: selectedFlowType,
        theme: selectedTheme,
      };

      const result = await colorFlowService.generateFlowFromAI(user.userId, request);

      if (result.success && result.flow) {
        // Set as active flow
        await colorFlowService.applyFlowToPage(pageId, result.flow.id);
        await colorPaletteService.setActiveFlow(result.flow, pageId);

        Alert.alert('Success', 'Color flow generated and applied!');
        setDescription('');
        onFlowGenerated?.(result.flow.id);
        onClose();
      } else {
        Alert.alert('Error', result.error || 'Failed to generate flow');
      }
    } catch (error) {
      console.error('Error generating flow:', error);
      Alert.alert('Error', 'Failed to generate color flow');
    } finally {
      setGenerating(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            AI Color Flow Generator
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.label, { color: theme.colors.text }]}>
              Describe the color flow you want:
            </Text>
            <TextInput
              style={[styles.textInput, {
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                borderColor: theme.colors.border,
              }]}
              value={description}
              onChangeText={setDescription}
              placeholder="e.g., 'Create a rainbow flow that cycles through all buttons'"
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.label, { color: theme.colors.text }]}>
              Flow Type:
            </Text>
            <View style={styles.flowTypeGrid}>
              {(['cycle', 'layer', 'block'] as const).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.flowTypeButton,
                    selectedFlowType === type && { backgroundColor: theme.colors.primary }
                  ]}
                  onPress={() => setSelectedFlowType(type)}
                >
                  <Text style={[
                    styles.flowTypeText,
                    { color: selectedFlowType === type ? '#FFFFFF' : theme.colors.text }
                  ]}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.label, { color: theme.colors.text }]}>
              Theme:
            </Text>
            <View style={styles.themeGrid}>
              {(['cursor_dark', 'snek_bright', 'custom'] as const).map((themeOption) => (
                <TouchableOpacity
                  key={themeOption}
                  style={[
                    styles.themeButton,
                    selectedTheme === themeOption && { backgroundColor: theme.colors.primary }
                  ]}
                  onPress={() => setSelectedTheme(themeOption)}
                >
                  <Text style={[
                    styles.themeText,
                    { color: selectedTheme === themeOption ? '#FFFFFF' : theme.colors.text }
                  ]}>
                    {themeOption.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.generateButton,
              { backgroundColor: theme.colors.primary },
              generating && styles.generateButtonDisabled
            ]}
            onPress={handleGenerate}
            disabled={generating}
          >
            {generating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="sparkles" size={20} color="#FFFFFF" />
                <Text style={styles.generateButtonText}>Generate & Apply Flow</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  flowTypeGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  flowTypeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  flowTypeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  themeGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  themeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  themeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 32,
  },
  generateButtonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default AIColorFlowGenerator;

