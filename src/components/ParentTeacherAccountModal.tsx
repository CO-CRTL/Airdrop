import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AccountCodeService, { AccountCode, ChildAccountLink, TimeoutSettings } from '../services/AccountCodeService';

interface ParentTeacherAccountModalProps {
  visible: boolean;
  onClose: () => void;
  userType: 'parent' | 'teacher';
  userId: string;
}

const ParentTeacherAccountModal: React.FC<ParentTeacherAccountModalProps> = ({
  visible,
  onClose,
  userType,
  userId,
}) => {
  const [accountCodes, setAccountCodes] = useState<AccountCode[]>([]);
  const [linkedChildren, setLinkedChildren] = useState<ChildAccountLink[]>([]);
  const [activeTab, setActiveTab] = useState<'codes' | 'children'>('codes');
  const [showGenerateCode, setShowGenerateCode] = useState(false);
  const [newCodeDescription, setNewCodeDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      loadData();
    }
  }, [visible]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const codes = await AccountCodeService.getInstance().getAccountCodes(userId);
      const children = await AccountCodeService.getInstance().getLinkedChildren(userId);
      
      setAccountCodes(codes);
      setLinkedChildren(children);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateCode = async () => {
    if (!newCodeDescription.trim()) {
      Alert.alert('Error', 'Please enter a description for the code');
      return;
    }

    try {
      const newCode = await AccountCodeService.getInstance().generateAccountCode(
        userId,
        userType,
        undefined, // Use default max uses (10 for parent, 30 for teacher)
        30, // expires in 30 days
        newCodeDescription
      );

      Alert.alert(
        'Code Generated',
        `Your ${userType} verification code is: ${newCode.code}\n\nThis code can be used up to ${newCode.maxUses} times and expires on ${newCode.expiresAt.toLocaleDateString()}.`,
        [{ text: 'OK' }]
      );

      setNewCodeDescription('');
      setShowGenerateCode(false);
      loadData();
    } catch (error) {
      console.error('Error generating code:', error);
      Alert.alert('Error', 'Failed to generate account code');
    }
  };

  const handleRefreshCode = async (codeId: string) => {
    try {
      const refreshedCode = await AccountCodeService.getInstance().refreshAccountCode(codeId, userId);
      if (refreshedCode) {
        Alert.alert(
          'Code Refreshed',
          `Your new ${userType} verification code is: ${refreshedCode.code}`,
          [{ text: 'OK' }]
        );
        loadData();
      }
    } catch (error) {
      console.error('Error refreshing code:', error);
      Alert.alert('Error', 'Failed to refresh account code');
    }
  };

  const handleDeactivateCode = async (codeId: string) => {
    Alert.alert(
      'Deactivate Code',
      'Are you sure you want to deactivate this code? It will no longer be usable.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              await AccountCodeService.getInstance().deactivateAccountCode(codeId, userId);
              loadData();
            } catch (error) {
              console.error('Error deactivating code:', error);
              Alert.alert('Error', 'Failed to deactivate account code');
            }
          },
        },
      ]
    );
  };

  const handleSetTimeout = async (childId: string) => {
    Alert.alert(
      'Set Timeout',
      'Choose timeout duration:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '24 Hours',
          onPress: async () => {
            try {
              await AccountCodeService.getInstance().setTimeoutForChild(
                childId,
                '24h',
                undefined,
                'Timeout set by parent/teacher'
              );
              Alert.alert('Success', '24-hour timeout has been set');
              loadData();
            } catch (error) {
              console.error('Error setting timeout:', error);
              Alert.alert('Error', 'Failed to set timeout');
            }
          },
        },
        {
          text: '7 Days',
          onPress: async () => {
            try {
              await AccountCodeService.getInstance().setTimeoutForChild(
                childId,
                '7d',
                undefined,
                'Timeout set by parent/teacher'
              );
              Alert.alert('Success', '7-day timeout has been set');
              loadData();
            } catch (error) {
              console.error('Error setting timeout:', error);
              Alert.alert('Error', 'Failed to set timeout');
            }
          },
        },
      ]
    );
  };

  const handleRemoveTimeout = async (childId: string) => {
    Alert.alert(
      'Remove Timeout',
      'Are you sure you want to remove the timeout for this child?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          onPress: async () => {
            try {
              await AccountCodeService.getInstance().removeTimeout(childId);
              Alert.alert('Success', 'Timeout has been removed');
              loadData();
            } catch (error) {
              console.error('Error removing timeout:', error);
              Alert.alert('Error', 'Failed to remove timeout');
            }
          },
        },
      ]
    );
  };

  const renderAccountCodes = () => (
    <View style={styles.tabContent}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Account Codes</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowGenerateCode(true)}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Generate Code</Text>
        </TouchableOpacity>
      </View>

      {accountCodes.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="key-outline" size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No account codes yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Generate a code to allow children to verify their accounts
          </Text>
        </View>
      ) : (
        accountCodes.map((code) => (
          <View key={code.id} style={styles.codeItem}>
            <View style={styles.codeHeader}>
              <View style={styles.codeInfo}>
                <Text style={styles.codeText}>{code.code}</Text>
                <View style={styles.codeMeta}>
                  <Text style={styles.codeDescription}>{code.description}</Text>
                  <Text style={styles.codeExpiry}>
                    Expires: {code.expiresAt.toLocaleDateString()}
                  </Text>
                </View>
              </View>
              <View style={styles.codeStatus}>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: code.isActive ? '#10B981' : '#EF4444' }
                ]}>
                  <Text style={styles.statusText}>
                    {code.isActive ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.codeStats}>
              <Text style={styles.codeStatsText}>
                Uses: {code.currentUses}/{code.maxUses}
              </Text>
              <Text style={styles.codeStatsText}>
                Created: {code.createdAt.toLocaleDateString()}
              </Text>
            </View>

            <View style={styles.codeActions}>
              {code.isActive && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleRefreshCode(code.id)}
                >
                  <Ionicons name="refresh" size={16} color="#3154A5" />
                  <Text style={styles.actionButtonText}>Refresh</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.actionButton, styles.dangerButton]}
                onPress={() => handleDeactivateCode(code.id)}
              >
                <Ionicons name="close-circle" size={16} color="#EF4444" />
                <Text style={[styles.actionButtonText, styles.dangerText]}>
                  {code.isActive ? 'Deactivate' : 'Deleted'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderLinkedChildren = () => (
    <View style={styles.tabContent}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Linked Children</Text>
        <Text style={styles.sectionSubtitle}>
          {linkedChildren.length} child{linkedChildren.length !== 1 ? 'ren' : ''} linked
        </Text>
      </View>

      {linkedChildren.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No children linked yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Children will appear here after they use your verification code
          </Text>
        </View>
      ) : (
        linkedChildren.map((link) => (
          <View key={`${link.childId}-${link.linkedAt.getTime()}`} style={styles.childItem}>
            <View style={styles.childHeader}>
              <View style={styles.childInfo}>
                <Text style={styles.childId}>Child ID: {link.childId}</Text>
                <Text style={styles.childLinked}>
                  Linked: {link.linkedAt.toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.childPermissions}>
                <View style={[
                  styles.permissionBadge,
                  { backgroundColor: link.permissions.canWithdraw ? '#10B981' : '#F59E0B' }
                ]}>
                  <Text style={styles.permissionText}>
                    {link.permissions.canWithdraw ? 'Can Withdraw' : 'Restricted'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.childActions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleSetTimeout(link.childId)}
              >
                <Ionicons name="time" size={16} color="#F59E0B" />
                <Text style={styles.actionButtonText}>Set Timeout</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleRemoveTimeout(link.childId)}
              >
                <Ionicons name="time-outline" size={16} color="#10B981" />
                <Text style={styles.actionButtonText}>Remove Timeout</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {userType === 'parent' ? 'Parent' : 'Teacher'} Account
          </Text>
          <View style={styles.placeholder} />
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'codes' && styles.activeTab]}
            onPress={() => setActiveTab('codes')}
          >
            <Ionicons 
              name="key" 
              size={20} 
              color={activeTab === 'codes' ? '#FFFFFF' : '#6B7280'} 
            />
            <Text style={[styles.tabText, activeTab === 'codes' && styles.activeTabText]}>
              Account Codes
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'children' && styles.activeTab]}
            onPress={() => setActiveTab('children')}
          >
            <Ionicons 
              name="people" 
              size={20} 
              color={activeTab === 'children' ? '#FFFFFF' : '#6B7280'} 
            />
            <Text style={[styles.tabText, activeTab === 'children' && styles.activeTabText]}>
              Linked Children
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          {activeTab === 'codes' ? renderAccountCodes() : renderLinkedChildren()}
        </ScrollView>

        {/* Generate Code Modal */}
        <Modal
          visible={showGenerateCode}
          transparent
          animationType="fade"
          onRequestClose={() => setShowGenerateCode(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Generate New Code</Text>
              <Text style={styles.modalDescription}>
                Enter a description for this {userType} verification code:
              </Text>
              
              <TextInput
                style={styles.modalInput}
                value={newCodeDescription}
                onChangeText={setNewCodeDescription}
                placeholder="e.g., Johnny's account verification"
                placeholderTextColor="#9CA3AF"
                multiline
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelButton}
                  onPress={() => {
                    setShowGenerateCode(false);
                    setNewCodeDescription('');
                  }}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalConfirmButton}
                  onPress={handleGenerateCode}
                >
                  <Text style={styles.modalConfirmText}>Generate</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  placeholder: {
    width: 32,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    gap: 8,
  },
  activeTab: {
    backgroundColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 4,
  },
  codeItem: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  codeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  codeInfo: {
    flex: 1,
  },
  codeText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 2,
    marginBottom: 4,
  },
  codeMeta: {
    gap: 2,
  },
  codeDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  codeExpiry: {
    fontSize: 12,
    color: '#6B7280',
  },
  codeStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  codeStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  codeStatsText: {
    fontSize: 12,
    color: '#6B7280',
  },
  codeActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    gap: 4,
  },
  dangerButton: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
  },
  dangerText: {
    color: '#EF4444',
  },
  childItem: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  childHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  childInfo: {
    flex: 1,
  },
  childId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  childLinked: {
    fontSize: 12,
    color: '#6B7280',
  },
  childPermissions: {
    alignItems: 'flex-end',
  },
  permissionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  permissionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  childActions: {
    flexDirection: 'row',
    gap: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 20,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#3154A5',
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default ParentTeacherAccountModal;
