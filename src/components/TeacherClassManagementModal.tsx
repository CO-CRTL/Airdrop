import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import TeacherClassService, { TeacherClass, ClassStudent, ClassNotification } from '../services/TeacherClassService';

interface TeacherClassManagementModalProps {
  visible: boolean;
  onClose: () => void;
}

const TeacherClassManagementModal: React.FC<TeacherClassManagementModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'classes' | 'invitations' | 'notifications'>('classes');
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [notifications, setNotifications] = useState<ClassNotification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateClass, setShowCreateClass] = useState(false);
  const [showInviteStudent, setShowInviteStudent] = useState(false);
  const [selectedClass, setSelectedClass] = useState<TeacherClass | null>(null);
  const [newClassData, setNewClassData] = useState({
    className: '',
    description: '',
    category: '',
    maxStudents: 40,
  });
  const [inviteData, setInviteData] = useState({
    studentId: '',
    studentName: '',
  });

  const teacherClassService = TeacherClassService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      loadData();
    }
  }, [visible, user?.userId]);

  const loadData = async () => {
    if (!user?.userId) return;
    
    setIsLoading(true);
    try {
      const [classesData, notificationsData] = await Promise.all([
        teacherClassService.getClassesByTeacher(user.userId),
        teacherClassService.getClassNotifications(user.userId),
      ]);
      setClasses(classesData);
      setNotifications(notificationsData);
    } catch (error) {
      console.error('Error loading teacher data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateClass = async () => {
    if (!user?.userId) return;

    if (!newClassData.className || !newClassData.description || !newClassData.category) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      const result = await teacherClassService.createClass(
        user.userId,
        user.username || 'Teacher',
        newClassData.className,
        newClassData.description,
        newClassData.category,
        newClassData.maxStudents
      );

      if (result.success) {
        Alert.alert('Success', 'Class created successfully!');
        setShowCreateClass(false);
        setNewClassData({ className: '', description: '', category: '', maxStudents: 40 });
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to create class');
      }
    } catch (error) {
      console.error('Error creating class:', error);
      Alert.alert('Error', 'Failed to create class');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInviteStudent = async () => {
    if (!selectedClass) return;

    if (!inviteData.studentId || !inviteData.studentName) {
      Alert.alert('Error', 'Please fill in student details');
      return;
    }

    setIsLoading(true);
    try {
      const result = await teacherClassService.inviteStudentToClass(
        selectedClass.id,
        inviteData.studentId,
        inviteData.studentName
      );

      if (result.success) {
        Alert.alert('Success', 'Student invited successfully!');
        setShowInviteStudent(false);
        setInviteData({ studentId: '', studentName: '' });
        setSelectedClass(null);
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to invite student');
      }
    } catch (error) {
      console.error('Error inviting student:', error);
      Alert.alert('Error', 'Failed to invite student');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveStudent = async (classId: string, studentId: string, studentName: string) => {
    Alert.alert(
      'Remove Student',
      `Are you sure you want to remove ${studentName} from this class?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            try {
              const result = await teacherClassService.removeStudentFromClass(classId, studentId);
              if (result.success) {
                Alert.alert('Success', 'Student removed successfully!');
                loadData();
              } else {
                Alert.alert('Error', result.error || 'Failed to remove student');
              }
            } catch (error) {
              console.error('Error removing student:', error);
              Alert.alert('Error', 'Failed to remove student');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleMarkNotificationAsRead = async (notificationId: string) => {
    if (!user?.userId) return;
    
    try {
      await teacherClassService.markNotificationAsRead(user.userId, notificationId);
      loadData();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const renderClassesTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.header}>
        <Text style={styles.tabTitle}>My Classes</Text>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => setShowCreateClass(true)}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.createButtonText}>Create Class</Text>
        </TouchableOpacity>
      </View>

      {classes.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="school-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateText}>No classes created yet</Text>
          <Text style={styles.emptyStateSubtext}>Create your first class to start teaching</Text>
        </View>
      ) : (
        classes.map((teacherClass) => (
          <View key={teacherClass.id} style={styles.classCard}>
            <View style={styles.classHeader}>
              <Text style={styles.className}>{teacherClass.className}</Text>
              <View style={styles.classStats}>
                <Text style={styles.classStatsText}>
                  {teacherClass.currentStudents}/{teacherClass.maxStudents} students
                </Text>
              </View>
            </View>
            <Text style={styles.classDescription}>{teacherClass.description}</Text>
            <Text style={styles.classCategory}>Category: {teacherClass.category}</Text>
            
            <View style={styles.classActions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  setSelectedClass(teacherClass);
                  setShowInviteStudent(true);
                }}
              >
                <Ionicons name="person-add" size={16} color={theme.colors.primary} />
                <Text style={styles.actionButtonText}>Invite Student</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {/* Navigate to class details */}}
              >
                <Ionicons name="eye" size={16} color={theme.colors.primary} />
                <Text style={styles.actionButtonText}>View Details</Text>
              </TouchableOpacity>
            </View>

            {teacherClass.students.length > 0 && (
              <View style={styles.studentsSection}>
                <Text style={styles.studentsTitle}>Students ({teacherClass.students.length})</Text>
                {teacherClass.students.map((student) => (
                  <View key={student.studentId} style={styles.studentItem}>
                    <View style={styles.studentInfo}>
                      <Text style={styles.studentName}>{student.studentName}</Text>
                      <Text style={styles.studentProgress}>
                        {student.progress.coursesCompleted}/{student.progress.totalCourses} courses
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={() => handleRemoveStudent(teacherClass.id, student.studentId, student.studentName)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );

  const renderNotificationsTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.tabTitle}>Class Notifications</Text>
      
      {notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="notifications-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={styles.emptyStateText}>No notifications</Text>
        </View>
      ) : (
        notifications.map((notification) => (
          <TouchableOpacity
            key={notification.id}
            style={[
              styles.notificationCard,
              !notification.isRead && styles.unreadNotification,
            ]}
            onPress={() => handleMarkNotificationAsRead(notification.id)}
          >
            <View style={styles.notificationHeader}>
              <Text style={styles.notificationTitle}>{notification.title}</Text>
              <Text style={styles.notificationTime}>
                {new Date(notification.createdAt).toLocaleDateString()}
              </Text>
            </View>
            <Text style={styles.notificationMessage}>{notification.message}</Text>
            <Text style={styles.notificationClass}>Class: {notification.className}</Text>
            {notification.actionRequired && (
              <View style={styles.actionRequiredBadge}>
                <Text style={styles.actionRequiredText}>Action Required</Text>
              </View>
            )}
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 600,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    tabContainer: {
      flexDirection: 'row',
      marginBottom: 20,
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 4,
    },
    tab: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 6,
      alignItems: 'center',
    },
    activeTab: {
      backgroundColor: theme.colors.primary,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.textSecondary,
    },
    activeTabText: {
      color: '#FFFFFF',
    },
    tabContent: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    tabTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
    },
    createButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.primary,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
    },
    createButtonText: {
      color: '#FFFFFF',
      fontWeight: '600',
      marginLeft: 4,
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: 40,
    },
    emptyStateText: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.colors.text,
      marginTop: 16,
    },
    emptyStateSubtext: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
    classCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
    },
    classHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    className: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      flex: 1,
    },
    classStats: {
      backgroundColor: theme.colors.primary + '20',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
    },
    classStatsText: {
      fontSize: 12,
      color: theme.colors.primary,
      fontWeight: '500',
    },
    classDescription: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginBottom: 4,
    },
    classCategory: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginBottom: 12,
    },
    classActions: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 16,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
    actionButtonText: {
      fontSize: 12,
      color: theme.colors.primary,
      marginLeft: 4,
    },
    studentsSection: {
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      paddingTop: 12,
    },
    studentsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    studentItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 8,
    },
    studentInfo: {
      flex: 1,
    },
    studentName: {
      fontSize: 14,
      color: theme.colors.text,
      fontWeight: '500',
    },
    studentProgress: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    removeButton: {
      padding: 4,
    },
    notificationCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
    },
    unreadNotification: {
      borderLeftWidth: 4,
      borderLeftColor: theme.colors.primary,
    },
    notificationHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    notificationTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      flex: 1,
    },
    notificationTime: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    notificationMessage: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginBottom: 4,
    },
    notificationClass: {
      fontSize: 12,
      color: theme.colors.primary,
      fontWeight: '500',
    },
    actionRequiredBadge: {
      alignSelf: 'flex-start',
      backgroundColor: '#EF4444',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
      marginTop: 8,
    },
    actionRequiredText: {
      fontSize: 10,
      color: '#FFFFFF',
      fontWeight: '600',
    },
    formContainer: {
      backgroundColor: theme.colors.background,
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
    },
    formTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 16,
    },
    input: {
      backgroundColor: theme.colors.card,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 12,
      fontSize: 14,
      color: theme.colors.text,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    textArea: {
      height: 80,
      textAlignVertical: 'top',
    },
    formActions: {
      flexDirection: 'row',
      gap: 12,
    },
    formButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryFormButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryFormButton: {
      backgroundColor: theme.colors.secondary,
    },
    formButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#FFFFFF',
    },
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Teacher Class Management</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.tabContainer}>
            {[
              { id: 'classes', label: 'Classes', icon: 'school' },
              { id: 'notifications', label: 'Notifications', icon: 'notifications' },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tab,
                  activeTab === tab.id && styles.activeTab,
                ]}
                onPress={() => setActiveTab(tab.id as any)}
              >
                <Ionicons
                  name={tab.icon as any}
                  size={16}
                  color={activeTab === tab.id ? '#FFFFFF' : theme.colors.textSecondary}
                />
                <Text
                  style={[
                    styles.tabText,
                    activeTab === tab.id && styles.activeTabText,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'classes' && renderClassesTab()}
          {activeTab === 'notifications' && renderNotificationsTab()}

          {/* Create Class Modal */}
          {showCreateClass && (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>Create New Class</Text>
              <TextInput
                style={styles.input}
                placeholder="Class Name"
                value={newClassData.className}
                onChangeText={(text) => setNewClassData(prev => ({ ...prev, className: text }))}
              />
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Description"
                value={newClassData.description}
                onChangeText={(text) => setNewClassData(prev => ({ ...prev, description: text }))}
                multiline
              />
              <TextInput
                style={styles.input}
                placeholder="Category (e.g., Math, Science, Coding)"
                value={newClassData.category}
                onChangeText={(text) => setNewClassData(prev => ({ ...prev, category: text }))}
              />
              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.formButton, styles.secondaryFormButton]}
                  onPress={() => setShowCreateClass(false)}
                >
                  <Text style={styles.formButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.formButton, styles.primaryFormButton]}
                  onPress={handleCreateClass}
                  disabled={isLoading}
                >
                  <Text style={styles.formButtonText}>
                    {isLoading ? 'Creating...' : 'Create Class'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Invite Student Modal */}
          {showInviteStudent && selectedClass && (
            <View style={styles.formContainer}>
              <Text style={styles.formTitle}>Invite Student to {selectedClass.className}</Text>
              <TextInput
                style={styles.input}
                placeholder="Student ID"
                value={inviteData.studentId}
                onChangeText={(text) => setInviteData(prev => ({ ...prev, studentId: text }))}
              />
              <TextInput
                style={styles.input}
                placeholder="Student Name"
                value={inviteData.studentName}
                onChangeText={(text) => setInviteData(prev => ({ ...prev, studentName: text }))}
              />
              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.formButton, styles.secondaryFormButton]}
                  onPress={() => setShowInviteStudent(false)}
                >
                  <Text style={styles.formButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.formButton, styles.primaryFormButton]}
                  onPress={handleInviteStudent}
                  disabled={isLoading}
                >
                  <Text style={styles.formButtonText}>
                    {isLoading ? 'Inviting...' : 'Send Invitation'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

export default TeacherClassManagementModal;
