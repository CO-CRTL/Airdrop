import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AgeVerificationService from '../services/AgeVerificationService';

interface RiskAssessmentModalProps {
  visible: boolean;
  onComplete: (passed: boolean) => void;
  onClose: () => void;
}

const RiskAssessmentModal: React.FC<RiskAssessmentModalProps> = ({
  visible,
  onComplete,
  onClose,
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const questions = [
    {
      id: 'volatility',
      title: 'Cryptocurrency Volatility',
      question: 'Do you understand that cryptocurrency prices can fluctuate dramatically and you may lose money?',
      options: [
        { text: 'Yes, I understand the risks', value: true },
        { text: 'No, I need more information', value: false },
      ],
    },
    {
      id: 'regulations',
      title: 'Regulatory Changes',
      question: 'Are you aware that cryptocurrency regulations may change and affect your investments?',
      options: [
        { text: 'Yes, I understand regulatory risks', value: true },
        { text: 'No, I need more information', value: false },
      ],
    },
    {
      id: 'security',
      title: 'Security Best Practices',
      question: 'Do you know how to keep your cryptocurrency secure (private keys, wallets, etc.)?',
      options: [
        { text: 'Yes, I know security practices', value: true },
        { text: 'No, I need more information', value: false },
      ],
    },
    {
      id: 'taxes',
      title: 'Tax Implications',
      question: 'Are you aware that cryptocurrency transactions may have tax implications in your country?',
      options: [
        { text: 'Yes, I understand tax obligations', value: true },
        { text: 'No, I need more information', value: false },
      ],
    },
    {
      id: 'scams',
      title: 'Scam Prevention',
      question: 'Do you know how to identify and avoid cryptocurrency scams and fraudulent schemes?',
      options: [
        { text: 'Yes, I can identify scams', value: true },
        { text: 'No, I need more information', value: false },
      ],
    },
  ];

  const handleAnswer = (questionId: string, value: boolean) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    try {
      const ageService = AgeVerificationService.getInstance();
      const result = await ageService.completeRiskAssessment(answers as any);
      
      if (result.passed) {
        Alert.alert(
          'Assessment Passed!',
          `You scored ${result.score}/${result.maxScore}. You can now access financial features.`,
          [{ text: 'Continue', onPress: () => onComplete(true) }]
        );
      } else {
        Alert.alert(
          'Assessment Failed',
          `You scored ${result.score}/${result.maxScore}. You need to score at least 80% to access financial features. Please review the educational content and try again.`,
          [{ text: 'OK', onPress: () => onComplete(false) }]
        );
      }
    } catch (error) {
      console.error('Error submitting risk assessment:', error);
      Alert.alert('Error', 'Failed to submit assessment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentQ = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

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
          <Text style={styles.headerTitle}>Risk Assessment</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            Question {currentQuestion + 1} of {questions.length}
          </Text>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          <View style={styles.questionContainer}>
            <Text style={styles.questionTitle}>{currentQ.title}</Text>
            <Text style={styles.questionText}>{currentQ.question}</Text>
            
            <View style={styles.optionsContainer}>
              {currentQ.options.map((option, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.optionButton,
                    answers[currentQ.id] === option.value && styles.optionButtonSelected
                  ]}
                  onPress={() => handleAnswer(currentQ.id, option.value)}
                >
                  <View style={[
                    styles.optionRadio,
                    answers[currentQ.id] === option.value && styles.optionRadioSelected
                  ]}>
                    {answers[currentQ.id] === option.value && (
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={[
                    styles.optionText,
                    answers[currentQ.id] === option.value && styles.optionTextSelected
                  ]}>
                    {option.text}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        {/* Navigation */}
        <View style={styles.navigation}>
          <TouchableOpacity
            style={[styles.navButton, styles.previousButton, currentQuestion === 0 && styles.navButtonDisabled]}
            onPress={handlePrevious}
            disabled={currentQuestion === 0}
          >
            <Ionicons name="chevron-back" size={20} color={currentQuestion === 0 ? "#9CA3AF" : "#6B7280"} />
            <Text style={[styles.navButtonText, currentQuestion === 0 && styles.navButtonTextDisabled]}>
              Previous
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.navButton,
              styles.nextButton,
              (!answers[currentQ.id] !== undefined) && styles.navButtonDisabled
            ]}
            onPress={handleNext}
            disabled={answers[currentQ.id] === undefined || isSubmitting}
          >
            <Text style={[
              styles.navButtonText,
              (answers[currentQ.id] === undefined || isSubmitting) && styles.navButtonTextDisabled
            ]}>
              {currentQuestion === questions.length - 1 ? 'Submit' : 'Next'}
            </Text>
            {currentQuestion < questions.length - 1 && (
              <Ionicons name="chevron-forward" size={20} color={(answers[currentQ.id] === undefined || isSubmitting) ? "#9CA3AF" : "#6B7280"} />
            )}
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.infoContainer}>
          <Ionicons name="information-circle" size={16} color="#6B7280" />
          <Text style={styles.infoText}>
            You need to score at least 80% to access financial features
          </Text>
        </View>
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
  progressContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3154A5',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  questionContainer: {
    padding: 16,
  },
  questionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  questionText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 24,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionButtonSelected: {
    backgroundColor: '#F0F9FF',
    borderColor: '#3154A5',
  },
  optionRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRadioSelected: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  optionText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  optionTextSelected: {
    color: '#1E40AF',
    fontWeight: '500',
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  previousButton: {
    backgroundColor: '#F9FAFB',
  },
  nextButton: {
    backgroundColor: '#3154A5',
  },
  navButtonDisabled: {
    backgroundColor: '#F3F4F6',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  navButtonTextDisabled: {
    color: '#9CA3AF',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FEF3C7',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  infoText: {
    fontSize: 14,
    color: '#D97706',
    marginLeft: 8,
    flex: 1,
  },
});

export default RiskAssessmentModal;
