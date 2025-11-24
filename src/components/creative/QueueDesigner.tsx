/**
 * Queue Designer
 * 
 * Creative tool for designing queues
 * Tabs: Queue, Custom, Wallet-Display, Showcase, Temp
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CustomQueueService, { CustomQueue } from '../../services/CustomQueueService';
import QueueButtonCustomizationEditor from '../queue/QueueButtonCustomizationEditor';
import QueueCustomRolesEditor from '../queue/QueueCustomRolesEditor';
import CustomizableQueueButton from '../queue/CustomizableQueueButton';

type DesignerTab = 'queue' | 'custom' | 'wallet_display' | 'showcase' | 'temp';

interface QueueDesignerProps {
  visible: boolean;
  onClose: () => void;
  queueId?: string; // If editing existing queue
}

const QueueDesigner: React.FC<QueueDesignerProps> = ({
  visible,
  onClose,
  queueId,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<DesignerTab>('queue');
  const [selectedQueue, setSelectedQueue] = useState<CustomQueue | null>(null);
  const [showButtonEditor, setShowButtonEditor] = useState(false);
  const [showRolesEditor, setShowRolesEditor] = useState(false);
  const [queues, setQueues] = useState<CustomQueue[]>([]);

  const customQueueService = CustomQueueService.getInstance();

  React.useEffect(() => {
    if (visible && user?.userId) {
      loadQueues();
      if (queueId) {
        const queue = customQueueService.getQueue(queueId);
        if (queue) {
          setSelectedQueue(queue);
        }
      }
    }
  }, [visible, queueId, user?.userId]);

  const loadQueues = () => {
    if (user?.userId) {
      const userQueues = customQueueService.getUserQueues(user.userId);
      setQueues(userQueues);
    }
  };

  const handleCreateQueue = () => {
    // Navigate to queue creation
    // This would open a queue creation modal/screen
  };

  const handleEditQueue = (queue: CustomQueue) => {
    setSelectedQueue(queue);
    setActiveTab('queue');
  };

  const renderQueueTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Queue Management
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Design and customize your queues. Set up requirements, buffs, and button customization.
        </Text>

        {selectedQueue ? (
          <View style={styles.queueCard}>
            <View style={styles.queueHeader}>
              <Text style={[styles.queueName, { color: theme.colors.text }]}>
                {selectedQueue.name}
              </Text>
              <TouchableOpacity
                onPress={() => setShowButtonEditor(true)}
                style={[styles.editButton, { backgroundColor: theme.colors.primary }]}
              >
                <Ionicons name="create" size={16} color="#FFFFFF" />
                <Text style={styles.editButtonText}>Edit Button</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.queueDescription, { color: theme.colors.textSecondary }]}>
              {selectedQueue.description || 'No description'}
            </Text>
            
            {/* Preview Button */}
            <View style={styles.previewSection}>
              <Text style={[styles.previewLabel, { color: theme.colors.text }]}>
                Button Preview
              </Text>
              <CustomizableQueueButton
                customization={selectedQueue.buttonCustomization}
                onPress={() => {}}
                queueId={selectedQueue.queueId}
                walletAddress={user?.walletAddress}
              />
            </View>

            <TouchableOpacity
              onPress={() => setShowRolesEditor(true)}
              style={[styles.actionButton, { backgroundColor: theme.colors.surface }]}
            >
              <Ionicons name="people" size={20} color={theme.colors.primary} />
              <Text style={[styles.actionButtonText, { color: theme.colors.text }]}>
                Manage Roles
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={handleCreateQueue}
            style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
          >
            <Ionicons name="add-circle" size={24} color="#FFFFFF" />
            <Text style={styles.createButtonText}>Create New Queue</Text>
          </TouchableOpacity>
        )}

        {/* Queue List */}
        {queues.length > 0 && (
          <View style={styles.queueList}>
            <Text style={[styles.listTitle, { color: theme.colors.text }]}>
              Your Queues
            </Text>
            {queues.map((queue) => (
              <TouchableOpacity
                key={queue.queueId}
                onPress={() => handleEditQueue(queue)}
                style={[
                  styles.queueListItem,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: selectedQueue?.queueId === queue.queueId
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}
              >
                <Text style={[styles.queueListItemName, { color: theme.colors.text }]}>
                  {queue.name}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderCustomTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Custom Widgets
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Design custom widget screens with cursor effects and interactions.
        </Text>
        {/* Custom widget designer would go here */}
      </View>
    </ScrollView>
  );

  const renderWalletDisplayTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Wallet Display
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Customize wallet displays with cursor effects and layouts.
        </Text>
        {/* Wallet display designer would go here */}
      </View>
    </ScrollView>
  );

  const renderShowcaseTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Showcase
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Showcase your designed queues, widgets, and displays.
        </Text>
        {/* Showcase gallery would go here */}
      </View>
    </ScrollView>
  );

  const renderTempTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Temporary Designs
        </Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Temporary designs that don't persist. Test and experiment freely.
        </Text>
        {/* Temp designer would go here */}
      </View>
    </ScrollView>
  );

  const styles = createStyles(theme);

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent={false}
        onRequestClose={onClose}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
              Queue Designer
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Tabs */}
          <View style={styles.tabs}>
            {(['queue', 'custom', 'wallet_display', 'showcase', 'temp'] as DesignerTab[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tab,
                  activeTab === tab && styles.tabActive,
                  activeTab === tab && { backgroundColor: theme.colors.primary },
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: activeTab === tab ? '#FFFFFF' : theme.colors.textSecondary },
                  ]}
                >
                  {tab === 'wallet_display' ? 'Wallet-Display' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tab Content */}
          {activeTab === 'queue' && renderQueueTab()}
          {activeTab === 'custom' && renderCustomTab()}
          {activeTab === 'wallet_display' && renderWalletDisplayTab()}
          {activeTab === 'showcase' && renderShowcaseTab()}
          {activeTab === 'temp' && renderTempTab()}
        </View>
      </Modal>

      {/* Button Customization Editor */}
      {showButtonEditor && selectedQueue && (
        <QueueButtonCustomizationEditor
          visible={showButtonEditor}
          onClose={() => setShowButtonEditor(false)}
          onSave={async (customization) => {
            if (user?.userId && selectedQueue) {
              await customQueueService.updateButtonCustomization(
                selectedQueue.queueId,
                user.userId,
                customization
              );
              loadQueues();
              setShowButtonEditor(false);
            }
          }}
          initialCustomization={selectedQueue.buttonCustomization}
          canFullCustomize={true}
        />
      )}

      {/* Roles Editor */}
      {showRolesEditor && selectedQueue && user && (
        <QueueCustomRolesEditor
          visible={showRolesEditor}
          onClose={() => setShowRolesEditor(false)}
          onSave={async (roles) => {
            // Save roles logic
            setShowRolesEditor(false);
          }}
          initialRoles={selectedQueue.customRoles}
          creatorId={selectedQueue.creatorId}
          currentUserId={user.userId}
        />
      )}
    </>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '700',
    },
    tabs: {
      flexDirection: 'row',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      gap: 8,
    },
    tab: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
    },
    tabActive: {
      backgroundColor: theme.colors.primary,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '600',
    },
    tabContent: {
      flex: 1,
      padding: 16,
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      marginBottom: 8,
    },
    sectionDescription: {
      fontSize: 14,
      marginBottom: 16,
    },
    queueCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
    },
    queueHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    queueName: {
      fontSize: 18,
      fontWeight: '700',
    },
    queueDescription: {
      fontSize: 14,
      marginBottom: 16,
    },
    editButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    editButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
    previewSection: {
      marginVertical: 16,
      padding: 16,
      backgroundColor: theme.colors.background,
      borderRadius: 8,
    },
    previewLabel: {
      fontSize: 12,
      fontWeight: '600',
      marginBottom: 8,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 12,
      borderRadius: 8,
      marginTop: 8,
    },
    actionButtonText: {
      fontSize: 14,
      fontWeight: '600',
    },
    createButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      padding: 16,
      borderRadius: 12,
      marginBottom: 16,
    },
    createButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
    },
    queueList: {
      marginTop: 16,
    },
    listTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 12,
    },
    queueListItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
      borderRadius: 8,
      marginBottom: 8,
      borderWidth: 1,
    },
    queueListItemName: {
      fontSize: 14,
      fontWeight: '600',
    },
  });

export default QueueDesigner;

