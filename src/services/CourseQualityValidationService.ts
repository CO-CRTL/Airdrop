import { Course, Question, Lesson } from '../types/educationSystem';

export interface QualityValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  score: number; // 0-100
  requirements: QualityRequirement[];
}

export interface QualityRequirement {
  id: string;
  description: string;
  met: boolean;
  required: boolean;
  category: 'questions' | 'content' | 'format' | 'time' | 'assessment';
}

class CourseQualityValidationService {
  private static instance: CourseQualityValidationService;

  public static getInstance(): CourseQualityValidationService {
    if (!CourseQualityValidationService.instance) {
      CourseQualityValidationService.instance = new CourseQualityValidationService();
    }
    return CourseQualityValidationService.instance;
  }

  /**
   * Validate course against Quality tier requirements
   */
  public validateCourseQuality(course: Course): QualityValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const requirements: QualityRequirement[] = [];
    let score = 0;

    const quality = course.quality?.tier || 1;
    const lessons = course.lessons || [];

    // Quality I requirements
    if (quality >= 1) {
      const q1Requirements = this.validateQualityI(course, lessons);
      requirements.push(...q1Requirements);
    }

    // Quality II requirements
    if (quality >= 2) {
      const q2Requirements = this.validateQualityII(course, lessons);
      requirements.push(...q2Requirements);
    }

    // Quality III requirements
    if (quality >= 3) {
      const q3Requirements = this.validateQualityIII(course, lessons);
      requirements.push(...q3Requirements);
    }

    // Quality IV requirements
    if (quality >= 4) {
      const q4Requirements = this.validateQualityIV(course, lessons);
      requirements.push(...q4Requirements);
    }

    // Quality V requirements
    if (quality >= 5) {
      const q5Requirements = this.validateQualityV(course, lessons);
      requirements.push(...q5Requirements);
    }

    // Calculate score and collect errors/warnings
    const totalRequirements = requirements.length;
    const metRequirements = requirements.filter(r => r.met).length;
    score = totalRequirements > 0 ? Math.round((metRequirements / totalRequirements) * 100) : 0;

    requirements.forEach(req => {
      if (req.required && !req.met) {
        errors.push(req.description);
      } else if (!req.required && !req.met) {
        warnings.push(req.description);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      score,
      requirements,
    };
  }

  /**
   * Validate Quality I requirements
   */
  private validateQualityI(course: Course, lessons: Lesson[]): QualityRequirement[] {
    const requirements: QualityRequirement[] = [];

    // Must have at least 1 lesson
    requirements.push({
      id: 'q1_lessons_count',
      description: 'Must have at least 1 lesson',
      met: lessons.length >= 1,
      required: true,
      category: 'content',
    });

    // Each lesson must have 10+ questions
    const allQuestions = lessons.flatMap(lesson => lesson.questions || []);
    requirements.push({
      id: 'q1_questions_count',
      description: 'Each lesson must have 10+ questions',
      met: lessons.every(lesson => (lesson.questions || []).length >= 10),
      required: true,
      category: 'questions',
    });

    // All questions must be multiple choice
    requirements.push({
      id: 'q1_question_types',
      description: 'All questions must be multiple choice',
      met: allQuestions.every(q => q.type === 'multiple_choice'),
      required: true,
      category: 'questions',
    });

    // Must have splash art
    requirements.push({
      id: 'q1_splash_art',
      description: 'Must have splash art',
      met: !!course.splashArt,
      required: true,
      category: 'format',
    });

    return requirements;
  }

  /**
   * Validate Quality II requirements
   */
  private validateQualityII(course: Course, lessons: Lesson[]): QualityRequirement[] {
    const requirements: QualityRequirement[] = [];

    // Must have at least 2 lessons
    requirements.push({
      id: 'q2_lessons_count',
      description: 'Must have at least 2 lessons',
      met: lessons.length >= 2,
      required: true,
      category: 'content',
    });

    // At least one written answer per lesson
    const allQuestions = lessons.flatMap(lesson => lesson.questions || []);
    requirements.push({
      id: 'q2_written_answers',
      description: 'At least one written answer per lesson',
      met: lessons.every(lesson => 
        (lesson.questions || []).some(q => q.type === 'written_answer')
      ),
      required: true,
      category: 'questions',
    });

    return requirements;
  }

  /**
   * Validate Quality III requirements
   */
  private validateQualityIII(course: Course, lessons: Lesson[]): QualityRequirement[] {
    const requirements: QualityRequirement[] = [];

    // Must have at least 3 lessons
    requirements.push({
      id: 'q3_lessons_count',
      description: 'Must have at least 3 lessons',
      met: lessons.length >= 3,
      required: true,
      category: 'content',
    });

    // Maximum 5 multiple choice per lesson
    requirements.push({
      id: 'q3_mc_limit',
      description: 'Maximum 5 multiple choice questions per lesson',
      met: lessons.every(lesson => 
        (lesson.questions || []).filter(q => q.type === 'multiple_choice').length <= 5
      ),
      required: true,
      category: 'questions',
    });

    // At least one complete sheet task
    const allQuestions = lessons.flatMap(lesson => lesson.questions || []);
    requirements.push({
      id: 'q3_complete_sheet',
      description: 'At least one complete sheet task',
      met: allQuestions.some(q => q.type === 'complete_sheet'),
      required: true,
      category: 'assessment',
    });

    return requirements;
  }

  /**
   * Validate Quality IV requirements
   */
  private validateQualityIV(course: Course, lessons: Lesson[]): QualityRequirement[] {
    const requirements: QualityRequirement[] = [];

    // Must have at least 4 lessons
    requirements.push({
      id: 'q4_lessons_count',
      description: 'Must have at least 4 lessons',
      met: lessons.length >= 4,
      required: true,
      category: 'content',
    });

    // Minimum 3 multiple choice and 7 written answers
    const allQuestions = lessons.flatMap(lesson => lesson.questions || []);
    const mcCount = allQuestions.filter(q => q.type === 'multiple_choice').length;
    const writtenCount = allQuestions.filter(q => q.type === 'written_answer').length;
    
    requirements.push({
      id: 'q4_question_balance',
      description: 'Minimum 3 multiple choice and 7 written answers',
      met: mcCount >= 3 && writtenCount >= 7,
      required: true,
      category: 'questions',
    });

    // At least 2 complete sheets across lessons
    const completeSheetCount = allQuestions.filter(q => q.type === 'complete_sheet').length;
    requirements.push({
      id: 'q4_complete_sheets',
      description: 'At least 2 complete sheets across lessons',
      met: completeSheetCount >= 2,
      required: true,
      category: 'assessment',
    });

    // At least 12 questions total
    requirements.push({
      id: 'q4_total_questions',
      description: 'At least 12 questions total',
      met: allQuestions.length >= 12,
      required: true,
      category: 'questions',
    });

    return requirements;
  }

  /**
   * Validate Quality V requirements
   */
  private validateQualityV(course: Course, lessons: Lesson[]): QualityRequirement[] {
    const requirements: QualityRequirement[] = [];

    // Must have at least 5 lessons
    requirements.push({
      id: 'q5_lessons_count',
      description: 'Must have at least 5 lessons',
      met: lessons.length >= 5,
      required: true,
      category: 'content',
    });

    // Maximum 3 multiple choice per test
    requirements.push({
      id: 'q5_mc_limit',
      description: 'Maximum 3 multiple choice questions per test',
      met: lessons.every(lesson => 
        (lesson.questions || []).filter(q => q.type === 'multiple_choice').length <= 3
      ),
      required: true,
      category: 'questions',
    });

    // Scanned documents only
    const allQuestions = lessons.flatMap(lesson => lesson.questions || []);
    const hasScannedDocs = allQuestions.some(q => 
      q.type === 'complete_sheet' && q.sheetContent?.includes('scanned')
    );
    requirements.push({
      id: 'q5_scanned_docs',
      description: 'Must include scanned documents',
      met: hasScannedDocs,
      required: true,
      category: 'assessment',
    });

    // At least one essay requiring manual review
    const hasEssay = allQuestions.some(q => 
      q.type === 'written_answer' && q.requiresManualReview
    );
    requirements.push({
      id: 'q5_essay',
      description: 'At least one essay requiring manual review',
      met: hasEssay,
      required: true,
      category: 'assessment',
    });

    // AI review of objectives
    requirements.push({
      id: 'q5_ai_review',
      description: 'AI review of course objectives for standards',
      met: !!course.aiReviewedObjectives,
      required: true,
      category: 'assessment',
    });

    return requirements;
  }

  /**
   * Get quality tier requirements summary
   */
  public getQualityRequirementsSummary(quality: number): {
    tier: number;
    edPoints: number;
    requirements: string[];
    questionConstraints: string[];
  } {
    const edPointsMap: { [key: number]: number } = {
      1: 50,
      2: 100,
      3: 200,
      4: 500,
      5: 1000,
    };

    const requirementsMap: { [key: number]: string[] } = {
      1: [
        'At least 1 lesson',
        '10+ questions per lesson',
        'Multiple choice only',
        'Splash art required',
      ],
      2: [
        'At least 2 lessons',
        'At least one written answer per lesson',
      ],
      3: [
        'At least 3 lessons',
        'Maximum 5 multiple choice per lesson',
        'At least one complete sheet task',
      ],
      4: [
        'At least 4 lessons',
        'Minimum 3 multiple choice and 7 written answers',
        'At least 2 complete sheets across lessons',
        'At least 12 questions total',
      ],
      5: [
        'At least 5 lessons',
        'Maximum 3 multiple choice per test',
        'Scanned documents only',
        'At least one essay requiring manual review',
        'AI review of course objectives',
      ],
    };

    const questionConstraintsMap: { [key: number]: string[] } = {
      1: ['Multiple choice only', '10+ questions per lesson'],
      2: ['At least one written answer per lesson', '10+ questions per lesson'],
      3: ['Max 5 multiple choice per lesson', 'At least one complete sheet'],
      4: ['Min 3 MC, 7 written answers', 'At least 2 complete sheets', '12+ total questions'],
      5: ['Max 3 MC per test', 'Scanned documents only', 'Essay with manual review'],
    };

    return {
      tier: quality,
      edPoints: edPointsMap[quality] || 0,
      requirements: requirementsMap[quality] || [],
      questionConstraints: questionConstraintsMap[quality] || [],
    };
  }

  /**
   * Validate individual question against quality requirements
   */
  public validateQuestion(question: Question, quality: number): {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Quality I: Only multiple choice allowed
    if (quality === 1 && question.type !== 'multiple_choice') {
      errors.push('Quality I courses only allow multiple choice questions');
    }

    // Quality V: Scanned documents only for complete sheets
    if (quality === 5 && question.type === 'complete_sheet') {
      if (!question.sheetContent?.includes('scanned')) {
        errors.push('Quality V complete sheets must be scanned documents');
      }
    }

    // Essay validation for Quality V
    if (quality === 5 && question.type === 'written_answer' && question.requiresManualReview) {
      if (!question.writtenAnswer || question.writtenAnswer.length < 100) {
        warnings.push('Essay questions should be at least 100 characters');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

export default CourseQualityValidationService;
