/**
 * Analytics Mode Toggle
 * - Two modes: standard and prediction
 * - Doubles the data sets
 * - Toggle data sets or ask AI
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AnalyticsTwoModeService from '../services/AnalyticsTwoModeService';

interface AnalyticsModeToggleProps {
  onModeChange?: (mode: 'standard' | 'prediction') => void;
  onDataSetsChange?: (dataSets: string[]) => void;
}

const AnalyticsModeToggle: React.FC<AnalyticsModeToggleProps> = ({
  onModeChange,
  onDataSetsChange,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [mode, setMode] = useState<'standard' | 'prediction'>('standard');
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiQuery, setAiQuery] = useState('');
  const analyticsService = AnalyticsTwoModeService;

  const handleModeChange = async (newMode: 'standard' | 'prediction') => {
    setMode(newMode);
    onModeChange?.(newMode);
  };

  const askAI = async () => {
    if (!user || !aiQuery.trim()) return;

    try {
      const recommendation = await analyticsService.askAIForDataSets(user.userId, aiQuery);
      onDataSetsChange?.(recommendation.recommended);
      setShowAIModal(false);
      setAiQuery('');
    } catch (error) {
      console.error('Error asking AI:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.modeSelector}>
        <TouchableOpacity
          onPress={() => handleModeChange('standard')}
          style={[
            styles.modeButton,
            {
              backgroundColor: mode === 'standard' ? theme.colors.primary + '20' : theme.colors.surface,
              borderColor: mode === 'standard' ? theme.colors.primary : theme.colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.modeText,
              { color: mode === 'standard' ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            Standard
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleModeChange('prediction')}
          style={[
            styles.modeButton,
            {
              backgroundColor: mode === 'prediction' ? theme.colors.primary + '20' : theme.colors.surface,
              borderColor: mode === 'prediction' ? theme.colors.primary : theme.colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.modeText,
              { color: mode === 'prediction' ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            Prediction
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => setShowAIModal(true)}
        style={[styles.aiButton, { backgroundColor: theme.colors.surface }]}
      >
        <Ionicons name="sparkles" size={16} color={theme.colors.primary} />
        <Text style={[styles.aiButtonText, { color: theme.colors.primary }]}>Ask AI</Text>
      </TouchableOpacity>

      {/* AI Modal */}
      {showAIModal && (
        <Modal visible={showAIModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                  Ask AI for Data Sets
                </Text>
                <TouchableOpacity onPress={() => setShowAIModal(false)}>
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>

              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                placeholder="What data sets do you need?"
                placeholderTextColor={theme.colors.textSecondary}
                value={aiQuery}
                onChangeText={setAiQuery}
                multiline
              />

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                onPress={askAI}
              >
                <Text style={styles.submitButtonText}>Get AI Recommendation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  modeSelector: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
  },
  modeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  aiButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '90%',
    maxWidth: 500,
    padding: 24,
    borderRadius: 16,
    gap: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AnalyticsModeToggle;

