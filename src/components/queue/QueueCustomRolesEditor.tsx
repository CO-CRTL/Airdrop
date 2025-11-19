/**
 * Queue Custom Roles Editor
 * 
 * Allows queue creator to manage custom roles with permissions
 * Creator role can be edited to control Interactions and Creation
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { QueueCustomRole } from '../../services/CustomQueueService';

interface QueueCustomRolesEditorProps {
  visible: boolean;
  onClose: () => void;
  onSave: (roles: QueueCustomRole[]) => void;
  initialRoles?: QueueCustomRole[];
  creatorId: string;
  currentUserId: string;
}

const QueueCustomRolesEditor: React.FC<QueueCustomRolesEditorProps> = ({
  visible,
  onClose,
  onSave,
  initialRoles = [],
  creatorId,
  currentUserId,
}) => {
  const { theme } = useTheme();
  const [roles, setRoles] = useState<QueueCustomRole[]>(initialRoles);
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<QueueCustomRole | null>(null);

  const isCreator = currentUserId === creatorId;

  const handleAddRole = () => {
    setEditingRole(null);
    setShowAddRoleModal(true);
  };

  const handleEditRole = (role: QueueCustomRole) => {
    setEditingRole(role);
    setShowAddRoleModal(true);
  };

  const handleDeleteRole = (roleId: string) => {
    Alert.alert(
      'Delete Role',
      'Are you sure you want to delete this role?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setRoles(roles.filter((r) => r.roleId !== roleId));
          },
        },
      ]
    );
  };

  const handleSaveRole = (role: Omit<QueueCustomRole, 'roleId' | 'createdAt'>) => {
    if (editingRole) {
      // Update existing role
      setRoles(
        roles.map((r) =>
          r.roleId === editingRole.roleId
            ? { ...r, ...role, roleId: editingRole.roleId, createdAt: editingRole.createdAt }
            : r
        )
      );
    } else {
      // Add new role
      const newRole: QueueCustomRole = {
        roleId: `role_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...role,
        createdAt: new Date(),
      };
      setRoles([...roles, newRole]);
    }
    setShowAddRoleModal(false);
    setEditingRole(null);
  };

  const handleSave = () => {
    onSave(roles);
    onClose();
  };

  const handleEditCreatorRole = () => {
    // Creator role is implicit but can be edited for permissions display
    Alert.alert(
      'Creator Role',
      'Creator has full permissions by default. You can assign custom roles to other users with specific permissions.',
      [{ text: 'OK' }]
    );
  };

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
            <Text style={styles.headerTitle}>Custom Roles</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.saveButton}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Creator Role (Implicit) */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Creator Role</Text>
              <View style={styles.creatorRoleCard}>
                <View style={styles.roleHeader}>
                  <Ionicons name="star" size={20} color="#F59E0B" />
                  <Text style={styles.roleName}>Creator</Text>
                  {isCreator && (
                    <TouchableOpacity
                      style={styles.editButton}
                      onPress={handleEditCreatorRole}
                    >
                      <Ionicons name="create" size={16} color={theme.colors.primary} />
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={styles.roleDescription}>
                  Full permissions: Can control Interactions, Creation, Button, Queue, and Roles
                </Text>
                <View style={styles.permissionsList}>
                  <View style={styles.permissionItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.permissionText}>Control Interactions (Placed Components)</Text>
                  </View>
                  <View style={styles.permissionItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.permissionText}>Control Creation (Future Placing)</Text>
                  </View>
                  <View style={styles.permissionItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.permissionText}>Edit Button</Text>
                  </View>
                  <View style={styles.permissionItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.permissionText}>Edit Queue</Text>
                  </View>
                  <View style={styles.permissionItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.permissionText}>Manage Roles</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Custom Roles */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Custom Roles</Text>
                {isCreator && (
                  <TouchableOpacity style={styles.addButton} onPress={handleAddRole}>
                    <Ionicons name="add-circle" size={20} color={theme.colors.primary} />
                    <Text style={styles.addButtonText}>Add Role</Text>
                  </TouchableOpacity>
                )}
              </View>

              {roles.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="people-outline" size={48} color={theme.colors.textSecondary} />
                  <Text style={styles.emptyText}>No custom roles yet</Text>
                  <Text style={styles.emptySubtext}>
                    Add roles to grant specific permissions to users
                  </Text>
                </View>
              ) : (
                roles.map((role) => (
                  <View key={role.roleId} style={styles.roleCard}>
                    <View style={styles.roleHeader}>
                      <View style={styles.roleLeft}>
                        <Text style={styles.roleName}>{role.roleName}</Text>
                        <Text style={styles.roleUser}>User: {role.userId}</Text>
                      </View>
                      {isCreator && (
                        <View style={styles.roleActions}>
                          <TouchableOpacity
                            onPress={() => handleEditRole(role)}
                            style={styles.actionButton}
                          >
                            <Ionicons name="create" size={18} color={theme.colors.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteRole(role.roleId)}
                            style={styles.actionButton}
                          >
                            <Ionicons name="trash" size={18} color={theme.colors.error} />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                    <View style={styles.permissionsList}>
                      {Object.entries(role.permissions).map(([key, value]) => (
                        <View key={key} style={styles.permissionItem}>
                          <Ionicons
                            name={value ? 'checkmark-circle' : 'close-circle'}
                            size={16}
                            color={value ? '#10B981' : '#EF4444'}
                          />
                          <Text style={styles.permissionText}>
                            {key.replace('can', '').replace(/([A-Z])/g, ' $1').trim()}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Add/Edit Role Modal */}
      {showAddRoleModal && (
        <RoleFormModal
          visible={showAddRoleModal}
          onClose={() => {
            setShowAddRoleModal(false);
            setEditingRole(null);
          }}
          onSave={handleSaveRole}
          initialRole={editingRole}
          theme={theme}
        />
      )}
    </>
  );
};

// Role Form Modal Component
interface RoleFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (role: Omit<QueueCustomRole, 'roleId' | 'createdAt'>) => void;
  initialRole?: QueueCustomRole | null;
  theme: any;
}

const RoleFormModal: React.FC<RoleFormModalProps> = ({
  visible,
  onClose,
  onSave,
  initialRole,
  theme,
}) => {
  const [roleName, setRoleName] = useState(initialRole?.roleName || '');
  const [userId, setUserId] = useState(initialRole?.userId || '');
  const [permissions, setPermissions] = useState(
    initialRole?.permissions || {
      canEditInteractions: false,
      canEditCreation: false,
      canEditButton: false,
      canEditQueue: false,
      canManageRoles: false,
    }
  );

  const handleSave = () => {
    if (!roleName || !userId) {
      Alert.alert('Error', 'Please fill in role name and user ID');
      return;
    }

    onSave({
      roleName,
      userId,
      permissions,
      createdBy: initialRole?.createdBy || userId,
    });
  };

  const togglePermission = (key: keyof typeof permissions) => {
    setPermissions({
      ...permissions,
      [key]: !permissions[key],
    });
  };

  const styles = createStyles(theme);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {initialRole ? 'Edit Role' : 'Add Role'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Role Name *</Text>
              <TextInput
                style={styles.input}
                value={roleName}
                onChangeText={setRoleName}
                placeholder="e.g., Creative Designer"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>User ID *</Text>
              <TextInput
                style={styles.input}
                value={userId}
                onChangeText={setUserId}
                placeholder="User ID to assign this role"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Permissions</Text>
              
              {Object.entries(permissions).map(([key, value]) => (
                <TouchableOpacity
                  key={key}
                  style={styles.permissionToggle}
                  onPress={() => togglePermission(key as keyof typeof permissions)}
                >
                  <View style={styles.permissionInfo}>
                    <Text style={styles.permissionLabel}>
                      {key.replace('can', '').replace(/([A-Z])/g, ' $1').trim()}
                    </Text>
                    <Text style={styles.permissionDescription}>
                      {key === 'canEditInteractions'
                        ? 'Control placed components (Interactions)'
                        : key === 'canEditCreation'
                        ? 'Control future placing (Creation)'
                        : key === 'canEditButton'
                        ? 'Can edit button customization'
                        : key === 'canEditQueue'
                        ? 'Can edit queue settings'
                        : 'Can manage other roles'}
                    </Text>
                  </View>
                  <Ionicons
                    name={value ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={value ? theme.colors.primary : theme.colors.textSecondary}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Save Role</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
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
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    saveButton: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    content: {
      flex: 1,
      padding: 16,
    },
    section: {
      marginBottom: 24,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 12,
    },
    creatorRoleCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 16,
      borderWidth: 2,
      borderColor: '#F59E0B',
    },
    roleCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
    },
    roleHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    roleLeft: {
      flex: 1,
    },
    roleName: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
    },
    roleUser: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 4,
    },
    roleDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginBottom: 12,
    },
    roleActions: {
      flexDirection: 'row',
      gap: 8,
    },
    actionButton: {
      padding: 8,
    },
    permissionsList: {
      gap: 8,
    },
    permissionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    permissionText: {
      fontSize: 12,
      color: theme.colors.text,
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 6,
      backgroundColor: theme.colors.primary + '20',
      borderRadius: 8,
    },
    addButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    editButton: {
      padding: 4,
    },
    emptyState: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 48,
    },
    emptyText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginTop: 16,
    },
    emptySubtext: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 8,
      textAlign: 'center',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      width: '90%',
      maxHeight: '80%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    modalBody: {
      padding: 16,
    },
    inputGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    input: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 14,
      color: theme.colors.text,
    },
    permissionToggle: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    permissionInfo: {
      flex: 1,
    },
    permissionLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    permissionDescription: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 4,
    },
    saveButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 8,
      padding: 16,
      alignItems: 'center',
      marginTop: 16,
    },
    saveButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
  });

export default QueueCustomRolesEditor;

