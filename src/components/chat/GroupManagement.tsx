import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChatGroup, User } from '../../types/chat';
import { RoleService } from '../../services/RoleService';
import SubscriptionService from '../../services/SubscriptionService';
import { SubscriptionPurchaseModal } from '../SubscriptionPurchaseModal';

interface GroupManagementProps {
  groups: ChatGroup[];
  announcements: ChatGroup[];
  currentUser: User;
  onCreateGroup: (groupData: Partial<ChatGroup>) => void;
  onCreateAnnouncement: (announcementData: Partial<ChatGroup>) => void;
  onEditGroup: (groupId: string, updates: Partial<ChatGroup>) => void;
  onDeleteGroup: (groupId: string) => void;
  onAssignCoreCo: (groupId: string, userId: string) => void;
  onRemoveCoreCo: (groupId: string, userId: string) => void;
}

const GroupManagement: React.FC<GroupManagementProps> = ({
  groups,
  announcements,
  currentUser,
  onCreateGroup,
  onCreateAnnouncement,
  onEditGroup,
  onDeleteGroup,
  onAssignCoreCo,
  onRemoveCoreCo,
}) => {
  const [activeModal, setActiveModal] = useState<'createGroup' | 'createAnnouncement' | 'manageGroup' | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<ChatGroup | null>(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState<boolean>(false);
  const [subscriptionLoading, setSubscriptionLoading] = useState<boolean>(true);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isPrivate: false,
  });

  // Check subscription status on component mount
  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      try {
        setSubscriptionLoading(true);
        const subscriptionService = SubscriptionService.getInstance();
        const hasSubscription = await subscriptionService.hasActiveSubscription(currentUser.id);
        setHasActiveSubscription(hasSubscription);
      } catch (error) {
        console.error('Error checking subscription status:', error);
        setHasActiveSubscription(false);
      } finally {
        setSubscriptionLoading(false);
      }
    };

    checkSubscriptionStatus();
  }, [currentUser.id]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isPrivate: false,
    });
    setSelectedGroup(null);
    setActiveModal(null);
  };

  const handleCreateGroup = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a group name');
      return;
    }

    onCreateGroup({
      name: formData.name.trim(),
      description: formData.description.trim(),
      isPrivate: formData.isPrivate,
      isAnnouncement: false,
      createdBy: currentUser.id,
      createdAt: new Date(),
      memberCount: 1,
      coreCoIds: [currentUser.id],
    });

    resetForm();
    Alert.alert('Success', 'Group created successfully!');
  };

  const handleCreateAnnouncement = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter an announcement name');
      return;
    }

    if (currentUser.role !== 'core-co') {
      Alert.alert('Error', 'Only core-co members can create announcements');
      return;
    }

    // Check if user has active subscription
    const subscriptionService = SubscriptionService.getInstance();
    const hasActiveSubscription = await subscriptionService.hasActiveSubscription(currentUser.id);
    
    if (!hasActiveSubscription) {
      Alert.alert(
        'Subscription Required', 
        'You need an active subscription to create announcements. Please upgrade your account to continue.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => {
            // Navigate to subscription page or show upgrade modal
            console.log('Navigate to subscription upgrade');
          }}
        ]
      );
      return;
    }

    onCreateAnnouncement({
      name: formData.name.trim(),
      description: formData.description.trim(),
      isPrivate: false,
      isAnnouncement: true,
      createdBy: currentUser.id,
      createdAt: new Date(),
      memberCount: 1,
      coreCoIds: [currentUser.id],
    });

    resetForm();
    Alert.alert('Success', 'Announcement created successfully!');
  };

  const handleEditGroup = () => {
    if (!selectedGroup || !formData.name.trim()) {
      Alert.alert('Error', 'Please enter a valid name');
      return;
    }

    const permissions = RoleService.getPermissions(currentUser.id, selectedGroup);
    if (!permissions.canEdit) {
      Alert.alert('Error', 'You do not have permission to edit this group');
      return;
    }

    onEditGroup(selectedGroup.id, {
      name: formData.name.trim(),
      description: formData.description.trim(),
    });

    resetForm();
    Alert.alert('Success', 'Group updated successfully!');
  };

  const handleDeleteGroup = () => {
    if (!selectedGroup) return;

    const permissions = RoleService.getPermissions(currentUser.id, selectedGroup);
    if (!permissions.canDelete) {
      Alert.alert('Error', 'Only the creator can delete this group');
      return;
    }

    Alert.alert(
      'Delete Group',
      `Are you sure you want to delete "${selectedGroup.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDeleteGroup(selectedGroup.id);
            resetForm();
          },
        },
      ]
    );
  };

  const handleAssignCoreCo = (userId: string) => {
    if (!selectedGroup) return;

    if (!RoleService.canAssignCoreCo(currentUser.id, selectedGroup)) {
      Alert.alert('Error', 'You cannot assign more core-co members');
      return;
    }

    onAssignCoreCo(selectedGroup.id, userId);
    Alert.alert('Success', 'Core-co member assigned successfully!');
  };

  const renderGroupItem = (group: ChatGroup, isAnnouncement: boolean = false) => {
    const permissions = RoleService.getPermissions(currentUser.id, group);
    const isCreator = RoleService.isCreator(currentUser.id, group);

    return (
      <TouchableOpacity
        key={group.id}
        style={styles.groupItem}
        onPress={() => {
          setSelectedGroup(group);
          setFormData({
            name: group.name,
            description: group.description,
            isPrivate: group.isPrivate || false,
          });
          setActiveModal('manageGroup');
        }}
      >
        <View style={styles.groupInfo}>
          <Text style={styles.groupName}>{group.name}</Text>
          <Text style={styles.groupDescription} numberOfLines={2}>
            {group.description}
          </Text>
          <View style={styles.groupMeta}>
            <Text style={styles.groupMetaText}>
              {group.memberCount} members
            </Text>
            {isCreator && (
              <Text style={styles.creatorBadge}>Creator</Text>
            )}
            {isAnnouncement && (
              <Text style={styles.announcementBadge}>Announcement</Text>
            )}
          </View>
        </View>
        
        <View style={styles.groupActions}>
          {permissions.canEdit && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                setSelectedGroup(group);
                setFormData({
                  name: group.name,
                  description: group.description,
                  isPrivate: group.isPrivate || false,
                });
                setActiveModal('manageGroup');
              }}
            >
              <Ionicons name="create-outline" size={20} color="#3154A5" />
            </TouchableOpacity>
          )}
          
          {permissions.canDelete && (
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={() => {
                setSelectedGroup(group);
                handleDeleteGroup();
              }}
            >
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Group & Announcement Management</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => setActiveModal('createGroup')}
          >
            <Ionicons name="people-outline" size={20} color="#FFFFFF" />
            <Text style={styles.createButtonText}>Create Group</Text>
          </TouchableOpacity>
          
          {currentUser.role === 'core-co' && (
            <TouchableOpacity
              style={[
                styles.createButton,
                !hasActiveSubscription && styles.createButtonDisabled
              ]}
              onPress={() => {
                if (!hasActiveSubscription) {
                  Alert.alert(
                    'Subscription Required',
                    'You need an active subscription to create announcements. Please upgrade your account to continue.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Upgrade', onPress: () => {
                        // Navigate to subscription page or show upgrade modal
                        console.log('Navigate to subscription upgrade');
                      }}
                    ]
                  );
                } else {
                  setActiveModal('createAnnouncement');
                }
              }}
              disabled={subscriptionLoading}
            >
              <Ionicons 
                name={hasActiveSubscription ? "megaphone-outline" : "lock-closed-outline"} 
                size={20} 
                color="#FFFFFF" 
              />
              <Text style={styles.createButtonText}>
                {subscriptionLoading ? 'Loading...' : 
                 hasActiveSubscription ? 'Create Announcement' : 
                 'Create Announcement (Subscription Required)'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Groups</Text>
          {groups.length > 0 ? (
            groups.map(group => renderGroupItem(group))
          ) : (
            <Text style={styles.emptyText}>No groups created yet</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Announcements</Text>
          {announcements.length > 0 ? (
            announcements.map(announcement => renderGroupItem(announcement, true))
          ) : (
            <Text style={styles.emptyText}>No announcements created yet</Text>
          )}
        </View>
      </ScrollView>

      {/* Create Group Modal */}
      <Modal
        visible={activeModal === 'createGroup'}
        transparent={true}
        animationType="fade"
        onRequestClose={resetForm}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Group</Text>
              <TouchableOpacity onPress={resetForm}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.input}
              placeholder="Group name"
              value={formData.name}
              onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
            />
            
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Group description"
              value={formData.description}
              onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Private Group</Text>
              <Switch
                value={formData.isPrivate}
                onValueChange={(value) => setFormData(prev => ({ ...prev, isPrivate: value }))}
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitButton} onPress={handleCreateGroup}>
                <Text style={styles.submitButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Announcement Modal */}
      <Modal
        visible={activeModal === 'createAnnouncement'}
        transparent={true}
        animationType="fade"
        onRequestClose={resetForm}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Announcement</Text>
              <TouchableOpacity onPress={resetForm}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.input}
              placeholder="Announcement name"
              value={formData.name}
              onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
            />
            
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Announcement description"
              value={formData.description}
              onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitButton} onPress={handleCreateAnnouncement}>
                <Text style={styles.submitButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Manage Group Modal */}
      <Modal
        visible={activeModal === 'manageGroup'}
        transparent={true}
        animationType="fade"
        onRequestClose={resetForm}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage Group</Text>
              <TouchableOpacity onPress={resetForm}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.input}
              placeholder="Group name"
              value={formData.name}
              onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
            />
            
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Group description"
              value={formData.description}
              onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelButton} onPress={resetForm}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitButton} onPress={handleEditGroup}>
                <Text style={styles.submitButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  createButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  groupItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  groupDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  groupMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupMetaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  creatorBadge: {
    fontSize: 12,
    color: '#3154A5',
    fontWeight: '600',
    backgroundColor: '#EBF5FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  announcementBadge: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  groupActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    backgroundColor: '#FEF2F2',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333333',
    backgroundColor: '#F9FAFB',
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  switchLabel: {
    fontSize: 16,
    color: '#333333',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  createButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.6,
  },
  createButtonTextDisabled: {
    color: '#6B7280',
  },
});

export default GroupManagement;


