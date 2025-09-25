import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ChatGroup {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  image?: string;
  isAnnouncement?: boolean;
  createdBy: string;
  createdAt: Date;
  coreCoIds: string[];
}

interface User {
  id: string;
  username: string;
  avatar?: string;
  role: string;
  isOnline: boolean;
}

interface GroupInfoModalProps {
  visible: boolean;
  onClose: () => void;
  group: ChatGroup | null;
  members: User[];
  currentUser: User;
  onEditGroup: (group: ChatGroup) => void;
  onDeleteGroup: (groupId: string) => void;
  onAssignCoreCo: (groupId: string, userId: string) => void;
  onRemoveCoreCo: (groupId: string, userId: string) => void;
}

const GroupInfoModal: React.FC<GroupInfoModalProps> = ({
  visible,
  onClose,
  group,
  members,
  currentUser,
  onEditGroup,
  onDeleteGroup,
  onAssignCoreCo,
  onRemoveCoreCo,
}) => {
  if (!group) return null;

  const isAdmin = group.createdBy === currentUser.id || group.coreCoIds.includes(currentUser.id);
  const isCreator = group.createdBy === currentUser.id;

  const handleEditGroup = () => {
    onEditGroup(group);
    onClose();
  };

  const handleDeleteGroup = () => {
    onDeleteGroup(group.id);
    onClose();
  };

  const handleCoreCoToggle = (userId: string) => {
    if (group.coreCoIds.includes(userId)) {
      onRemoveCoreCo(group.id, userId);
    } else {
      onAssignCoreCo(group.id, userId);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Group Info</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Group Header */}
            <View style={styles.groupHeader}>
              <Image 
                source={{ uri: group.image || 'https://i.pravatar.cc/150' }} 
                style={styles.groupImage}
              />
              <View style={styles.groupInfo}>
                <Text style={styles.groupName}>{group.name}</Text>
                <Text style={styles.groupDescription}>{group.description}</Text>
                <Text style={styles.memberCount}>{group.memberCount} members</Text>
              </View>
            </View>

            {/* Group Actions */}
            {isAdmin && (
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionButton} onPress={handleEditGroup}>
                  <Ionicons name="create-outline" size={20} color="#3154A5" />
                  <Text style={styles.actionText}>Edit Group</Text>
                </TouchableOpacity>
                
                {isCreator && (
                  <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={handleDeleteGroup}>
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    <Text style={[styles.actionText, styles.deleteText]}>Delete Group</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Members Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Members</Text>
              {members.map((member) => (
                <View key={member.id} style={styles.memberItem}>
                  <Image 
                    source={{ uri: member.avatar || 'https://i.pravatar.cc/150' }} 
                    style={styles.memberAvatar}
                  />
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{member.username}</Text>
                    <View style={styles.memberStatus}>
                      <View style={[styles.statusDot, member.isOnline ? styles.onlineDot : styles.offlineDot]} />
                      <Text style={styles.memberRole}>{member.role}</Text>
                    </View>
                  </View>
                  
                  {isAdmin && member.id !== currentUser.id && (
                    <TouchableOpacity 
                      style={styles.coreCoButton}
                      onPress={() => handleCoreCoToggle(member.id)}
                    >
                      <Ionicons 
                        name={group.coreCoIds.includes(member.id) ? "star" : "star-outline"} 
                        size={20} 
                        color={group.coreCoIds.includes(member.id) ? "#F59E0B" : "#6B7280"} 
                      />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  groupImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  groupInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  groupDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  memberCount: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  actions: {
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    marginBottom: 8,
  },
  deleteButton: {
    backgroundColor: '#FEF2F2',
  },
  actionText: {
    fontSize: 16,
    color: '#3154A5',
    marginLeft: 8,
  },
  deleteText: {
    color: '#EF4444',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  memberStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  onlineDot: {
    backgroundColor: '#10B981',
  },
  offlineDot: {
    backgroundColor: '#6B7280',
  },
  memberRole: {
    fontSize: 12,
    color: '#6B7280',
  },
  coreCoButton: {
    padding: 8,
  },
});

export default GroupInfoModal;
