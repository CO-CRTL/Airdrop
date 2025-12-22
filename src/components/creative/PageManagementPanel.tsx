/**
 * Page Management Panel
 * Left bar with: +, Projects, Components, Run/Stop, Import, Export
 * Ordered in Folders similar to navigation bar
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Flow } from '../../services/CreativeAIService';

interface PageManagementPanelProps {
  onCreateFlow: () => void;
  onRunStop: (action: 'run' | 'stop') => void;
  currentFlow: Flow | null;
  onPageModeChange?: (mode: 'quick' | 'chats') => void;
  currentPageMode?: 'quick' | 'chats';
}

const PageManagementPanel: React.FC<PageManagementPanelProps> = ({
  onCreateFlow,
  onRunStop,
  currentFlow,
  onPageModeChange,
  currentPageMode = 'quick',
}) => {
  const { theme } = useTheme();
  const [showNewPageModal, setShowNewPageModal] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [projects, setProjects] = useState<any[]>([]);
  const [components, setComponents] = useState<any[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const handleCreatePage = () => {
    setShowNewPageModal(true);
  };

  const handlePageNameSubmit = () => {
    if (newPageName.trim()) {
      // Create page logic here
      setShowNewPageModal(false);
      setNewPageName('');
    }
  };

  const handleRunStop = () => {
    const action = isRunning ? 'stop' : 'run';
    setIsRunning(!isRunning);
    onRunStop(action);
  };

  return (
    <View style={[styles.panel, { backgroundColor: theme.colors.surface, borderRightColor: theme.colors.border }]}>
      {/* Page Button */}
      {onPageModeChange && (
        <TouchableOpacity
          style={[styles.pageButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
          onPress={() => onPageModeChange(currentPageMode === 'quick' ? 'chats' : 'quick')}
        >
          <Ionicons 
            name={currentPageMode === 'quick' ? 'flash' : 'chatbubbles'} 
            size={18} 
            color={theme.colors.primary} 
          />
          <Text style={[styles.pageButtonText, { color: theme.colors.text }]}>Page</Text>
        </TouchableOpacity>
      )}

      {/* + Button at top */}
      <TouchableOpacity
        style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
        onPress={handleCreatePage}
      >
        <Ionicons name="add" size={24} color="#fff" />
      </TouchableOpacity>

      <ScrollView style={styles.scrollContent}>
        {/* Projects */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Projects</Text>
          {projects.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No projects
            </Text>
          ) : (
            projects.map((project) => (
              <TouchableOpacity key={project.id} style={styles.item}>
                <Ionicons name="folder" size={16} color={theme.colors.textSecondary} />
                <Text style={[styles.itemText, { color: theme.colors.text }]}>{project.name}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Components */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Components</Text>
          {components.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No components
            </Text>
          ) : (
            components.map((component) => (
              <TouchableOpacity key={component.id} style={styles.item}>
                <Ionicons name="cube" size={16} color={theme.colors.textSecondary} />
                <Text style={[styles.itemText, { color: theme.colors.text }]}>{component.name}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Run/Stop */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[
              styles.runStopButton,
              { backgroundColor: isRunning ? '#EF4444' : '#10B981' },
            ]}
            onPress={handleRunStop}
          >
            <Ionicons name={isRunning ? 'stop' : 'play'} size={20} color="#fff" />
            <Text style={styles.runStopText}>{isRunning ? 'Stop' : 'Run'}</Text>
          </TouchableOpacity>
          {currentFlow && (
            <Text style={[styles.flowInfo, { color: theme.colors.textSecondary }]}>
              Flow: {currentFlow.name}
            </Text>
          )}
        </View>

        {/* Import/Export */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="download" size={16} color={theme.colors.text} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>Import</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="upload" size={16} color={theme.colors.text} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>Export</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* New Page Modal */}
      <Modal
        visible={showNewPageModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNewPageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Create New Page</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              placeholder="Page name"
              value={newPageName}
              onChangeText={setNewPageName}
              onSubmitEditing={handlePageNameSubmit}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.border }]}
                onPress={() => setShowNewPageModal(false)}
              >
                <Text style={{ color: theme.colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
                onPress={handlePageNameSubmit}
              >
                <Text style={{ color: '#fff' }}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  panel: {
    width: 200,
    borderRightWidth: 1,
  },
  pageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
    borderWidth: 1,
    gap: 6,
    minWidth: 100,
  },
  pageButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginVertical: 12,
  },
  scrollContent: {
    flex: 1,
  },
  section: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  emptyText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  itemText: {
    fontSize: 14,
  },
  runStopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  runStopText: {
    color: '#fff',
    fontWeight: '600',
  },
  flowInfo: {
    fontSize: 11,
    marginTop: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 6,
    marginBottom: 6,
  },
  actionText: {
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
});

export default PageManagementPanel;


