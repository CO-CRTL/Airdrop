import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import EducationSystemService from '../services/EducationSystemService';
import { CourseCreationRequest, EducationTier, EducationCategory } from '../types/educationSystem';

interface CourseCreationModalProps {
  visible: boolean;
  onClose: () => void;
  onCourseCreated?: (courseId: string) => void;
}

const CourseCreationModal: React.FC<CourseCreationModalProps> = ({
  visible,
  onClose,
  onCourseCreated,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    tier: 'I' as EducationTier['id'],
    format: 'pdf' as CourseCreationRequest['format'],
    content: '',
  });
  const [lessons, setLessons] = useState<Array<{
    title: string;
    description: string;
    content: string;
    duration: number;
    questions: Array<{
      question: string;
      options: string[];
      correctAnswer: number;
      explanation: string;
    }>;
  }>>([]);
  const [testQuestions, setTestQuestions] = useState<Array<{
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
  }>>([]);

  const educationService = EducationSystemService.getInstance();
  const [tiers, setTiers] = useState<EducationTier[]>([]);
  const [categories, setCategories] = useState<EducationCategory[]>([]);

  useEffect(() => {
    if (visible) {
      loadData();
    }
  }, [visible]);

  const loadData = async () => {
    try {
      const [tiersData, categoriesData] = await Promise.all([
        Promise.resolve(educationService.getEducationTiers()),
        Promise.resolve(educationService.getEducationCategories()),
      ]);
      setTiers(tiersData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error loading course creation data:', error);
    }
  };

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const addLesson = () => {
    setLessons([...lessons, {
      title: '',
      description: '',
      content: '',
      duration: 30,
      questions: [],
    }]);
  };

  const updateLesson = (index: number, field: string, value: any) => {
    const updatedLessons = [...lessons];
    updatedLessons[index] = { ...updatedLessons[index], [field]: value };
    setLessons(updatedLessons);
  };

  const addLessonQuestion = (lessonIndex: number) => {
    const updatedLessons = [...lessons];
    updatedLessons[lessonIndex].questions.push({
      question: '',
      options: ['', '', '', ''],
      correctAnswer: 0,
      explanation: '',
    });
    setLessons(updatedLessons);
  };

  const updateLessonQuestion = (lessonIndex: number, questionIndex: number, field: string, value: any) => {
    const updatedLessons = [...lessons];
    updatedLessons[lessonIndex].questions[questionIndex] = {
      ...updatedLessons[lessonIndex].questions[questionIndex],
      [field]: value,
    };
    setLessons(updatedLessons);
  };

  const addTestQuestion = () => {
    setTestQuestions([...testQuestions, {
      question: '',
      options: ['', '', '', ''],
      correctAnswer: 0,
      explanation: '',
    }]);
  };

  const updateTestQuestion = (index: number, field: string, value: any) => {
    const updatedQuestions = [...testQuestions];
    updatedQuestions[index] = { ...updatedQuestions[index], [field]: value };
    setTestQuestions(updatedQuestions);
  };

  const validateForm = (): { isValid: boolean; error?: string } => {
    if (!formData.title.trim()) {
      return { isValid: false, error: 'Course title is required' };
    }
    if (!formData.description.trim()) {
      return { isValid: false, error: 'Course description is required' };
    }
    if (!formData.category) {
      return { isValid: false, error: 'Course category is required' };
    }
    if (lessons.length === 0) {
      return { isValid: false, error: 'At least one lesson is required' };
    }
    if (testQuestions.length < 10) {
      return { isValid: false, error: 'At least 10 test questions are required' };
    }

    // Validate lessons
    for (let i = 0; i < lessons.length; i++) {
      const lesson = lessons[i];
      if (!lesson.title.trim()) {
        return { isValid: false, error: `Lesson ${i + 1} title is required` };
      }
      if (lesson.questions.length < 10) {
        return { isValid: false, error: `Lesson ${i + 1} must have at least 10 questions` };
      }
    }

    return { isValid: true };
  };

  const handleSubmit = async () => {
    const validation = validateForm();
    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.error);
      return;
    }

    try {
      setIsLoading(true);
      
      const request: CourseCreationRequest = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        tier: formData.tier,
        format: formData.format,
        content: formData.content,
        lessons: lessons.map(lesson => ({
          title: lesson.title,
          description: lesson.description,
          content: lesson.content,
          duration: lesson.duration,
          questions: lesson.questions.map(q => ({
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            difficulty: 'medium' as const,
            points: 10,
          })),
        })),
        testQuestions: testQuestions.map(q => ({
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          difficulty: 'medium' as const,
          points: 10,
        })),
      };

      const result = await educationService.createCourse(request, user!.userId);
      
      if (result.success && result.courseId) {
        Alert.alert('Success', 'Course created successfully! It will be reviewed before being published.');
        onCourseCreated?.(result.courseId);
        onClose();
        resetForm();
      } else {
        Alert.alert('Error', result.error || 'Failed to create course');
      }
    } catch (error) {
      console.error('Error creating course:', error);
      Alert.alert('Error', 'Failed to create course');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setCurrentStep(1);
    setFormData({
      title: '',
      description: '',
      category: '',
      tier: 'I',
      format: 'pdf',
      content: '',
    });
    setLessons([]);
    setTestQuestions([]);
  };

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
    stepIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
    },
    step: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      marginHorizontal: 8,
    },
    activeStep: {
      backgroundColor: theme.colors.primary,
    },
    completedStep: {
      backgroundColor: theme.colors.secondary,
    },
    inactiveStep: {
      backgroundColor: theme.colors.border,
    },
    stepText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    stepConnector: {
      width: 20,
      height: 2,
      backgroundColor: theme.colors.border,
    },
    activeConnector: {
      backgroundColor: theme.colors.primary,
    },
    formContainer: {
      flex: 1,
    },
    inputContainer: {
      marginBottom: 16,
    },
    inputLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
      marginBottom: 8,
    },
    textInput: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    textArea: {
      height: 100,
      textAlignVertical: 'top',
    },
    pickerContainer: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    pickerOption: {
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    pickerOptionText: {
      fontSize: 16,
      color: theme.colors.text,
    },
    selectedOption: {
      backgroundColor: theme.colors.primary + '20',
    },
    addButton: {
      backgroundColor: theme.colors.secondary,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
      marginBottom: 16,
    },
    addButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    lessonCard: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    lessonHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    lessonTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
    },
    deleteButton: {
      padding: 8,
    },
    questionCard: {
      backgroundColor: theme.colors.card,
      borderRadius: 8,
      padding: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    questionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    questionNumber: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.textSecondary,
    },
    optionInput: {
      backgroundColor: theme.colors.background,
      borderRadius: 6,
      padding: 8,
      fontSize: 14,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginBottom: 8,
    },
    navigationButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 20,
    },
    navButton: {
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 20,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
  });

  const renderStep1 = () => (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Course Title</Text>
        <TextInput
          style={styles.textInput}
          value={formData.title}
          onChangeText={(text) => setFormData({ ...formData, title: text })}
          placeholder="Enter course title"
          placeholderTextColor={theme.colors.textSecondary}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Description</Text>
        <TextInput
          style={[styles.textInput, styles.textArea]}
          value={formData.description}
          onChangeText={(text) => setFormData({ ...formData, description: text })}
          placeholder="Describe what students will learn"
          placeholderTextColor={theme.colors.textSecondary}
          multiline
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Category</Text>
        <View style={styles.pickerContainer}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.pickerOption,
                formData.category === category.id && styles.selectedOption,
              ]}
              onPress={() => setFormData({ ...formData, category: category.id })}
            >
              <Text style={styles.pickerOptionText}>
                {category.icon} {category.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Education Tier</Text>
        <View style={styles.pickerContainer}>
          {tiers.map((tier) => (
            <TouchableOpacity
              key={tier.id}
              style={[
                styles.pickerOption,
                formData.tier === tier.id && styles.selectedOption,
              ]}
              onPress={() => setFormData({ ...formData, tier: tier.id })}
            >
              <Text style={styles.pickerOptionText}>
                {tier.name} - {tier.edPoints} ED Points
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Content Format</Text>
        <View style={styles.pickerContainer}>
          {[
            { id: 'pdf', name: 'PDF Document', icon: 'document-text', recommended: true },
            { id: 'sheets', name: 'Spreadsheet', icon: 'grid' },
            { id: 'powerpoint', name: 'PowerPoint', icon: 'easel' },
            { id: 'video', name: 'Video', icon: 'play-circle' },
            { id: 'interactive', name: 'Interactive Content', icon: 'game-controller' },
          ].map((format) => (
            <TouchableOpacity
              key={format.id}
              style={[
                styles.pickerOption,
                formData.format === format.id && styles.selectedOption,
              ]}
              onPress={() => setFormData({ ...formData, format: format.id as any })}
            >
              <View style={styles.formatOptionContent}>
                <Ionicons 
                  name={format.icon as any} 
                  size={20} 
                  color={formData.format === format.id ? theme.colors.primary : theme.colors.textSecondary} 
                />
                <Text style={styles.pickerOptionText}>{format.name}</Text>
                {format.recommended && (
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>RECOMMENDED</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.formatHelpText}>
          PDF format is recommended for course materials. Upload your PDF files and they will be automatically processed for the course.
        </Text>
      </View>
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <TouchableOpacity style={styles.addButton} onPress={addLesson}>
        <Text style={styles.addButtonText}>Add Lesson</Text>
      </TouchableOpacity>

      {lessons.map((lesson, index) => (
        <View key={index} style={styles.lessonCard}>
          <View style={styles.lessonHeader}>
            <Text style={styles.lessonTitle}>Lesson {index + 1}</Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => setLessons(lessons.filter((_, i) => i !== index))}
            >
              <Ionicons name="trash" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Lesson Title</Text>
            <TextInput
              style={styles.textInput}
              value={lesson.title}
              onChangeText={(text) => updateLesson(index, 'title', text)}
              placeholder="Enter lesson title"
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={lesson.description}
              onChangeText={(text) => updateLesson(index, 'description', text)}
              placeholder="Describe what this lesson covers"
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Duration (minutes)</Text>
            <TextInput
              style={styles.textInput}
              value={lesson.duration.toString()}
              onChangeText={(text) => updateLesson(index, 'duration', parseInt(text) || 30)}
              placeholder="30"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.lessonQuestionsHeader}>
            <Text style={styles.lessonQuestionsTitle}>
              Lesson Questions ({lesson.questions.length}/10 minimum)
            </Text>
            <View style={styles.lessonRequirementsBadge}>
              <Ionicons 
                name={lesson.questions.length >= 10 ? "checkmark-circle" : "alert-circle"} 
                size={14} 
                color={lesson.questions.length >= 10 ? "#10B981" : "#F59E0B"} 
              />
              <Text style={[
                styles.lessonRequirementsText,
                lesson.questions.length >= 10 ? styles.requirementsMet : styles.requirementsNotMet
              ]}>
                {lesson.questions.length >= 10 ? "Complete" : "Need " + (10 - lesson.questions.length) + " more"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => addLessonQuestion(index)}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addButtonText}>Add Question</Text>
          </TouchableOpacity>

          {lesson.questions.map((question, qIndex) => (
            <View key={qIndex} style={styles.questionCard}>
              <View style={styles.questionHeader}>
                <Text style={styles.questionNumber}>Question {qIndex + 1}</Text>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => {
                    const updatedQuestions = lesson.questions.filter((_, i) => i !== qIndex);
                    updateLesson(index, 'questions', updatedQuestions);
                  }}
                >
                  <Ionicons name="trash" size={16} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.textInput}
                value={question.question}
                onChangeText={(text) => updateLessonQuestion(index, qIndex, 'question', text)}
                placeholder="Enter question"
                placeholderTextColor={theme.colors.textSecondary}
              />

              {question.options.map((option, oIndex) => (
                <TextInput
                  key={oIndex}
                  style={styles.optionInput}
                  value={option}
                  onChangeText={(text) => {
                    const updatedOptions = [...question.options];
                    updatedOptions[oIndex] = text;
                    updateLessonQuestion(index, qIndex, 'options', updatedOptions);
                  }}
                  placeholder={`Option ${oIndex + 1}`}
                  placeholderTextColor={theme.colors.textSecondary}
                />
              ))}

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Correct Answer (1-4)</Text>
                <TextInput
                  style={styles.textInput}
                  value={question.correctAnswer.toString()}
                  onChangeText={(text) => updateLessonQuestion(index, qIndex, 'correctAnswer', parseInt(text) - 1)}
                  placeholder="1"
                  placeholderTextColor={theme.colors.textSecondary}
                  keyboardType="numeric"
                />
              </View>

              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={question.explanation}
                onChangeText={(text) => updateLessonQuestion(index, qIndex, 'explanation', text)}
                placeholder="Explanation for the correct answer"
                placeholderTextColor={theme.colors.textSecondary}
                multiline
              />
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.requirementsHeader}>
        <Text style={styles.requirementsTitle}>Test Questions</Text>
        <View style={styles.requirementsBadge}>
          <Ionicons 
            name={testQuestions.length >= 10 ? "checkmark-circle" : "alert-circle"} 
            size={16} 
            color={testQuestions.length >= 10 ? "#10B981" : "#F59E0B"} 
          />
          <Text style={[
            styles.requirementsText,
            testQuestions.length >= 10 ? styles.requirementsMet : styles.requirementsNotMet
          ]}>
            {testQuestions.length}/10 minimum required
          </Text>
        </View>
      </View>
      
      <View style={styles.requirementsInfo}>
        <Text style={styles.requirementsDescription}>
          Each course must have at least 10 test questions to ensure comprehensive assessment. 
          Questions should cover all major topics from your lessons.
        </Text>
      </View>
      
      <TouchableOpacity style={styles.addButton} onPress={addTestQuestion}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Add Test Question</Text>
      </TouchableOpacity>

      {testQuestions.map((question, index) => (
        <View key={index} style={styles.questionCard}>
          <View style={styles.questionHeader}>
            <Text style={styles.questionNumber}>Test Question {index + 1}</Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => setTestQuestions(testQuestions.filter((_, i) => i !== index))}
            >
              <Ionicons name="trash" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.textInput}
            value={question.question}
            onChangeText={(text) => updateTestQuestion(index, 'question', text)}
            placeholder="Enter test question"
            placeholderTextColor={theme.colors.textSecondary}
          />

          {question.options.map((option, oIndex) => (
            <TextInput
              key={oIndex}
              style={styles.optionInput}
              value={option}
              onChangeText={(text) => {
                const updatedOptions = [...question.options];
                updatedOptions[oIndex] = text;
                updateTestQuestion(index, 'options', updatedOptions);
              }}
              placeholder={`Option ${oIndex + 1}`}
              placeholderTextColor={theme.colors.textSecondary}
            />
          ))}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Correct Answer (1-4)</Text>
            <TextInput
              style={styles.textInput}
              value={question.correctAnswer.toString()}
              onChangeText={(text) => updateTestQuestion(index, 'correctAnswer', parseInt(text) - 1)}
              placeholder="1"
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="numeric"
            />
          </View>

          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={question.explanation}
            onChangeText={(text) => updateTestQuestion(index, 'explanation', text)}
            placeholder="Explanation for the correct answer"
            placeholderTextColor={theme.colors.textSecondary}
            multiline
          />
        </View>
      ))}
    </ScrollView>
  );

  const renderStep4 = () => (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Course Content</Text>
        <TextInput
          style={[styles.textInput, styles.textArea]}
          value={formData.content}
          onChangeText={(text) => setFormData({ ...formData, content: text })}
          placeholder="Paste your course content here or provide a URL"
          placeholderTextColor={theme.colors.textSecondary}
          multiline
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Summary</Text>
        <Text style={styles.pickerOptionText}>
          Title: {formData.title || 'Not set'}
        </Text>
        <Text style={styles.pickerOptionText}>
          Category: {categories.find(c => c.id === formData.category)?.name || 'Not set'}
        </Text>
        <Text style={styles.pickerOptionText}>
          Tier: {tiers.find(t => t.id === formData.tier)?.name || 'Not set'}
        </Text>
        <Text style={styles.pickerOptionText}>
          Lessons: {lessons.length}
        </Text>
        <Text style={styles.pickerOptionText}>
          Test Questions: {testQuestions.length}
        </Text>
      </View>
    </ScrollView>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  if (isLoading) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Creating course...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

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
            <Text style={styles.modalTitle}>Create Course</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.stepIndicator}>
            {[1, 2, 3, 4].map((step, index) => (
              <React.Fragment key={step}>
                <View style={[
                  styles.step,
                  currentStep === step && styles.activeStep,
                  currentStep > step && styles.completedStep,
                  currentStep < step && styles.inactiveStep,
                ]}>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
                {index < 3 && (
                  <View style={[
                    styles.stepConnector,
                    currentStep > step && styles.activeConnector,
                  ]} />
                )}
              </React.Fragment>
            ))}
          </View>

          {renderCurrentStep()}

          <View style={styles.navigationButtons}>
            {currentStep > 1 && (
              <TouchableOpacity
                style={[styles.navButton, styles.secondaryButton]}
                onPress={handlePrevious}
              >
                <Text style={styles.buttonText}>Previous</Text>
              </TouchableOpacity>
            )}
            
            {currentStep < 4 ? (
              <TouchableOpacity
                style={[styles.navButton, styles.primaryButton]}
                onPress={handleNext}
              >
                <Text style={styles.buttonText}>Next</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.navButton, styles.primaryButton]}
                onPress={handleSubmit}
              >
                <Text style={styles.buttonText}>Create Course</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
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
    color: '#1F2937',
  },
  closeButton: {
    padding: 4,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  step: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeStep: {
    backgroundColor: '#3B82F6',
  },
  completedStep: {
    backgroundColor: '#10B981',
  },
  inactiveStep: {
    backgroundColor: '#E5E7EB',
  },
  stepText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  stepConnector: {
    width: 20,
    height: 2,
    backgroundColor: '#E5E7EB',
  },
  activeConnector: {
    backgroundColor: '#3B82F6',
  },
  formContainer: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  pickerOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  pickerOptionText: {
    fontSize: 16,
    color: '#374151',
  },
  selectedOption: {
    backgroundColor: '#EBF4FF',
  },
  formatOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recommendedBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  recommendedText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  formatHelpText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    fontStyle: 'italic',
  },
  addButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  lessonCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  lessonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lessonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  deleteButton: {
    padding: 8,
  },
  lessonQuestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lessonQuestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  lessonRequirementsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  lessonRequirementsText: {
    fontSize: 12,
    marginLeft: 4,
  },
  requirementsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  requirementsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  requirementsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  requirementsText: {
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '500',
  },
  requirementsMet: {
    color: '#10B981',
  },
  requirementsNotMet: {
    color: '#F59E0B',
  },
  requirementsInfo: {
    backgroundColor: '#EBF4FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  requirementsDescription: {
    fontSize: 14,
    color: '#1E40AF',
    lineHeight: 20,
  },
  questionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  questionNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  questionInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 6,
    padding: 10,
    fontSize: 14,
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 8,
  },
  optionInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 6,
    padding: 10,
    fontSize: 14,
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    marginBottom: 8,
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  navButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 100,
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
  },
  secondaryButton: {
    backgroundColor: '#6B7280',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#374151',
    marginTop: 12,
  },
});

export default CourseCreationModal;
