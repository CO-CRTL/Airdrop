import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TeacherClass {
  id: string;
  teacherId: string;
  teacherName: string;
  className: string;
  description: string;
  category: string;
  maxStudents: number;
  currentStudents: number;
  students: ClassStudent[];
  createdAt: Date;
  isActive: boolean;
  settings: {
    allowSelfEnrollment: boolean;
    requireApproval: boolean;
    timeRestrictions: {
      startTime?: string;
      endTime?: string;
      daysOfWeek: number[];
    };
  };
}

export interface ClassStudent {
  studentId: string;
  studentName: string;
  joinedAt: Date;
  isActive: boolean;
  progress: {
    coursesCompleted: number;
    totalCourses: number;
    averageScore: number;
    lastActivity: Date;
  };
}

export interface ClassInvitation {
  id: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  className: string;
  classDescription: string;
  category: string;
  maxStudents: number;
  currentStudents: number;
  createdAt: Date;
  expiresAt: Date;
  isAccepted: boolean;
  acceptedAt?: Date;
}

export interface ClassNotification {
  id: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  className: string;
  type: 'invitation' | 'announcement' | 'assignment' | 'reminder';
  title: string;
  message: string;
  createdAt: Date;
  isRead: boolean;
  actionRequired: boolean;
  actionUrl?: string;
}

class TeacherClassService {
  private static instance: TeacherClassService;
  private readonly STORAGE_KEY = 'teacher_classes';
  private readonly INVITATIONS_KEY = 'class_invitations';
  private readonly NOTIFICATIONS_KEY = 'class_notifications';
  private readonly STUDENT_CLASSES_KEY = 'student_classes';

  private constructor() {}

  public static getInstance(): TeacherClassService {
    if (!TeacherClassService.instance) {
      TeacherClassService.instance = new TeacherClassService();
    }
    return TeacherClassService.instance;
  }

  /**
   * Create a new teacher class
   */
  public async createClass(
    teacherId: string,
    teacherName: string,
    className: string,
    description: string,
    category: string,
    maxStudents: number = 40
  ): Promise<{ success: boolean; classId?: string; error?: string }> {
    try {
      // Validate input
      if (!className || className.length < 3) {
        return { success: false, error: 'Class name must be at least 3 characters' };
      }

      if (maxStudents > 40) {
        return { success: false, error: 'Maximum 40 students per class' };
      }

      // Check if teacher already has too many classes
      const existingClasses = await this.getClassesByTeacher(teacherId);
      if (existingClasses.length >= 10) {
        return { success: false, error: 'Maximum 10 classes per teacher' };
      }

      // Generate class ID
      const classId = `class_${Date.now()}_${teacherId}`;

      // Create class
      const teacherClass: TeacherClass = {
        id: classId,
        teacherId,
        teacherName,
        className,
        description,
        category,
        maxStudents,
        currentStudents: 0,
        students: [],
        createdAt: new Date(),
        isActive: true,
        settings: {
          allowSelfEnrollment: false,
          requireApproval: true,
          timeRestrictions: {
            daysOfWeek: [1, 2, 3, 4, 5], // Monday to Friday
          },
        },
      };

      // Store class
      await this.storeClass(teacherClass);

      return { success: true, classId };
    } catch (error) {
      console.error('Error creating class:', error);
      return { success: false, error: 'Failed to create class' };
    }
  }

  /**
   * Get classes by teacher
   */
  public async getClassesByTeacher(teacherId: string): Promise<TeacherClass[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];

      const classes: TeacherClass[] = JSON.parse(data);
      return classes
        .filter(cls => cls.teacherId === teacherId)
        .map(cls => ({
          ...cls,
          createdAt: new Date(cls.createdAt),
          students: cls.students.map(student => ({
            ...student,
            joinedAt: new Date(student.joinedAt),
            progress: {
              ...student.progress,
              lastActivity: new Date(student.progress.lastActivity),
            },
          })),
        }));
    } catch (error) {
      console.error('Error getting classes by teacher:', error);
      return [];
    }
  }

  /**
   * Get class by ID
   */
  public async getClassById(classId: string): Promise<TeacherClass | null> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return null;

      const classes: TeacherClass[] = JSON.parse(data);
      const teacherClass = classes.find(cls => cls.id === classId);
      
      if (!teacherClass) return null;

      return {
        ...teacherClass,
        createdAt: new Date(teacherClass.createdAt),
        students: teacherClass.students.map(student => ({
          ...student,
          joinedAt: new Date(student.joinedAt),
          progress: {
            ...student.progress,
            lastActivity: new Date(student.progress.lastActivity),
          },
        })),
      };
    } catch (error) {
      console.error('Error getting class by ID:', error);
      return null;
    }
  }

  /**
   * Invite student to class
   */
  public async inviteStudentToClass(
    classId: string,
    studentId: string,
    studentName: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const teacherClass = await this.getClassById(classId);
      if (!teacherClass) {
        return { success: false, error: 'Class not found' };
      }

      if (teacherClass.currentStudents >= teacherClass.maxStudents) {
        return { success: false, error: 'Class is full' };
      }

      // Check if student is already in class
      const existingStudent = teacherClass.students.find(s => s.studentId === studentId);
      if (existingStudent) {
        return { success: false, error: 'Student is already in this class' };
      }

      // Add student to class
      const newStudent: ClassStudent = {
        studentId,
        studentName,
        joinedAt: new Date(),
        isActive: true,
        progress: {
          coursesCompleted: 0,
          totalCourses: 0,
          averageScore: 0,
          lastActivity: new Date(),
        },
      };

      teacherClass.students.push(newStudent);
      teacherClass.currentStudents += 1;

      // Update class
      await this.updateClass(teacherClass);

      // Create invitation notification
      await this.createClassNotification(
        studentId,
        classId,
        teacherClass.teacherId,
        teacherClass.teacherName,
        teacherClass.className,
        'invitation',
        `Invitation to ${teacherClass.className}`,
        `You have been invited to join ${teacherClass.className} by ${teacherClass.teacherName}`,
        true
      );

      return { success: true };
    } catch (error) {
      console.error('Error inviting student to class:', error);
      return { success: false, error: 'Failed to invite student' };
    }
  }

  /**
   * Accept class invitation
   */
  public async acceptClassInvitation(
    studentId: string,
    classId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const teacherClass = await this.getClassById(classId);
      if (!teacherClass) {
        return { success: false, error: 'Class not found' };
      }

      // Find student in class
      const student = teacherClass.students.find(s => s.studentId === studentId);
      if (!student) {
        return { success: false, error: 'Student not found in class' };
      }

      // Mark invitation as accepted
      student.isActive = true;

      // Update class
      await this.updateClass(teacherClass);

      // Update student's class list
      await this.addStudentToClassList(studentId, classId);

      // Create acceptance notification for teacher
      await this.createClassNotification(
        teacherClass.teacherId,
        classId,
        studentId,
        student.studentName,
        teacherClass.className,
        'announcement',
        'Student Joined Class',
        `${student.studentName} has joined ${teacherClass.className}`,
        false
      );

      return { success: true };
    } catch (error) {
      console.error('Error accepting class invitation:', error);
      return { success: false, error: 'Failed to accept invitation' };
    }
  }

  /**
   * Remove student from class
   */
  public async removeStudentFromClass(
    classId: string,
    studentId: string,
    reason?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const teacherClass = await this.getClassById(classId);
      if (!teacherClass) {
        return { success: false, error: 'Class not found' };
      }

      // Find and remove student
      const studentIndex = teacherClass.students.findIndex(s => s.studentId === studentId);
      if (studentIndex === -1) {
        return { success: false, error: 'Student not found in class' };
      }

      teacherClass.students.splice(studentIndex, 1);
      teacherClass.currentStudents -= 1;

      // Update class
      await this.updateClass(teacherClass);

      // Remove from student's class list
      await this.removeStudentFromClassList(studentId, classId);

      // Create removal notification
      await this.createClassNotification(
        studentId,
        classId,
        teacherClass.teacherId,
        teacherClass.teacherName,
        teacherClass.className,
        'announcement',
        'Removed from Class',
        `You have been removed from ${teacherClass.className}. ${reason || 'No reason provided'}`,
        false
      );

      return { success: true };
    } catch (error) {
      console.error('Error removing student from class:', error);
      return { success: false, error: 'Failed to remove student' };
    }
  }

  /**
   * Get class notifications for a user
   */
  public async getClassNotifications(userId: string): Promise<ClassNotification[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.NOTIFICATIONS_KEY}_${userId}`);
      if (!data) return [];

      const notifications: ClassNotification[] = JSON.parse(data);
      return notifications.map(notification => ({
        ...notification,
        createdAt: new Date(notification.createdAt),
      }));
    } catch (error) {
      console.error('Error getting class notifications:', error);
      return [];
    }
  }

  /**
   * Mark notification as read
   */
  public async markNotificationAsRead(userId: string, notificationId: string): Promise<void> {
    try {
      const notifications = await this.getClassNotifications(userId);
      const notificationIndex = notifications.findIndex(n => n.id === notificationId);
      
      if (notificationIndex !== -1) {
        notifications[notificationIndex].isRead = true;
        await AsyncStorage.setItem(`${this.NOTIFICATIONS_KEY}_${userId}`, JSON.stringify(notifications));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  /**
   * Get classes for a student
   */
  public async getClassesForStudent(studentId: string): Promise<TeacherClass[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.STUDENT_CLASSES_KEY}_${studentId}`);
      if (!data) return [];

      const classIds: string[] = JSON.parse(data);
      const classes: TeacherClass[] = [];

      for (const classId of classIds) {
        const teacherClass = await this.getClassById(classId);
        if (teacherClass) {
          classes.push(teacherClass);
        }
      }

      return classes;
    } catch (error) {
      console.error('Error getting classes for student:', error);
      return [];
    }
  }

  /**
   * Update class settings
   */
  public async updateClassSettings(
    classId: string,
    settings: Partial<TeacherClass['settings']>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const teacherClass = await this.getClassById(classId);
      if (!teacherClass) {
        return { success: false, error: 'Class not found' };
      }

      teacherClass.settings = { ...teacherClass.settings, ...settings };
      await this.updateClass(teacherClass);

      return { success: true };
    } catch (error) {
      console.error('Error updating class settings:', error);
      return { success: false, error: 'Failed to update settings' };
    }
  }

  /**
   * Store class in database
   */
  private async storeClass(teacherClass: TeacherClass): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      const classes = data ? JSON.parse(data) : [];
      classes.push(teacherClass);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(classes));
    } catch (error) {
      console.error('Error storing class:', error);
      throw error;
    }
  }

  /**
   * Update class in database
   */
  private async updateClass(teacherClass: TeacherClass): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      const classes = data ? JSON.parse(data) : [];
      const classIndex = classes.findIndex((c: any) => c.id === teacherClass.id);
      
      if (classIndex !== -1) {
        classes[classIndex] = teacherClass;
        await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(classes));
      }
    } catch (error) {
      console.error('Error updating class:', error);
      throw error;
    }
  }

  /**
   * Create class notification
   */
  private async createClassNotification(
    userId: string,
    classId: string,
    fromUserId: string,
    fromUserName: string,
    className: string,
    type: ClassNotification['type'],
    title: string,
    message: string,
    actionRequired: boolean
  ): Promise<void> {
    try {
      const notification: ClassNotification = {
        id: `notification_${Date.now()}_${userId}`,
        classId,
        teacherId: fromUserId,
        teacherName: fromUserName,
        className,
        type,
        title,
        message,
        createdAt: new Date(),
        isRead: false,
        actionRequired,
      };

      const existingNotifications = await this.getClassNotifications(userId);
      const updatedNotifications = [...existingNotifications, notification];
      
      await AsyncStorage.setItem(`${this.NOTIFICATIONS_KEY}_${userId}`, JSON.stringify(updatedNotifications));
    } catch (error) {
      console.error('Error creating class notification:', error);
    }
  }

  /**
   * Add student to class list
   */
  private async addStudentToClassList(studentId: string, classId: string): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(`${this.STUDENT_CLASSES_KEY}_${studentId}`);
      const classIds = data ? JSON.parse(data) : [];
      
      if (!classIds.includes(classId)) {
        classIds.push(classId);
        await AsyncStorage.setItem(`${this.STUDENT_CLASSES_KEY}_${studentId}`, JSON.stringify(classIds));
      }
    } catch (error) {
      console.error('Error adding student to class list:', error);
    }
  }

  /**
   * Remove student from class list
   */
  private async removeStudentFromClassList(studentId: string, classId: string): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(`${this.STUDENT_CLASSES_KEY}_${studentId}`);
      const classIds = data ? JSON.parse(data) : [];
      
      const updatedClassIds = classIds.filter((id: string) => id !== classId);
      await AsyncStorage.setItem(`${this.STUDENT_CLASSES_KEY}_${studentId}`, JSON.stringify(updatedClassIds));
    } catch (error) {
      console.error('Error removing student from class list:', error);
    }
  }
}

export default TeacherClassService;
