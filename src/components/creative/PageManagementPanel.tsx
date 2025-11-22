/**
 * Page Management Panel
 * Left bar with: +, Projects, Components, Run/Stop, Import, Export
 * Ordered in Folders similar to navigation bar
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { Flow } from '../../services/CreativeAIService';
import { useAuth } from '../../context/UnifiedAuthContext';
import FolderManagementService, { FolderItem, FolderStatus } from '../../services/FolderManagementService';
import ExpandableFolder from './ExpandableFolder';
import OAuthAutoSaveService from '../../services/OAuthAutoSaveService';

interface PageManagementPanelProps {
  onCreateFlow: () => void;
  onRunStop: (action: 'run' | 'stop') => void;
  currentFlow: Flow | null;
}

const PageManagementPanel: React.FC<PageManagementPanelProps> = ({
  onCreateFlow,
  onRunStop,
  currentFlow,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showNewPageModal, setShowNewPageModal] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [projects, setProjects] = useState<FolderItem[]>([]);
  const [components, setComponents] = useState<FolderItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const folderService = FolderManagementService.getInstance();
  const oauthService = OAuthAutoSaveService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadFolders();
      // Load OAuth auto-save config
      oauthService.loadAutoSaveConfig(user.userId);
    }
  }, [user?.userId]);

  const loadFolders = async () => {
    if (!user?.userId) return;
    
    const structure = await folderService.loadFolderStructure(user.userId);
    if (structure) {
      setProjects(structure.rootFolders.filter(f => f.type === 'folder' || f.type === 'flow'));
      setComponents(structure.rootFolders.filter(f => f.type === 'prompt' || f.type === 'page'));
    }
  };

  const handleCreatePage = () => {
    setShowNewPageModal(true);
  };

  const handlePageNameSubmit = async () => {
    if (newPageName.trim() && user?.userId) {
      // Create folder for new page/project
      const folder = await folderService.createFolder(user.userId, newPageName);
      await loadFolders();
      setShowNewPageModal(false);
      setNewPageName('');
    }
  };

  const handleFolderExpand = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  const handleItemSelect = (item: FolderItem) => {
    // Handle item selection (could open editor, show details, etc.)
    console.log('Selected item:', item);
  };

  const getStatusColor = (status: FolderStatus): string => {
    switch (status) {
      case 'done': return '#10B981';
      case 'warning': return '#F59E0B';
      case 'error': return '#EF4444';
      case 'processing': return '#6B7280';
      case 'pending': return '#9CA3AF';
      default: return theme.colors.textSecondary;
    }
  };

  const handleRunStop = () => {
    const action = isRunning ? 'stop' : 'run';
    setIsRunning(!isRunning);
    onRunStop(action);
  };

  return (
    <View style={[styles.panel, { backgroundColor: theme.colors.surface, borderRightColor: theme.colors.border }]}>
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
              <ExpandableFolder
                key={project.id}
                folder={project}
                onItemSelect={handleItemSelect}
                onFolderExpand={handleFolderExpand}
              />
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
              <ExpandableFolder
                key={component.id}
                folder={component}
                onItemSelect={handleItemSelect}
                onFolderExpand={handleFolderExpand}
              />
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
          <TouchableOpacity
            style={styles.actionButton}
            onPress={async () => {
              if (user?.userId) {
                // Export to all configured OAuth providers
                const results = await oauthService.autoSave(user.userId);
                console.log('Export results:', results);
              }
            }}
          >
            <Ionicons name="upload" size={16} color={theme.colors.text} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>Export to OAuth</Text>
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


