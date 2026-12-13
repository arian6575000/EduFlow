import type { FeePlanTemplate, FieldDef, GradeBand, TemplateDef, TemplateId, Terms } from './types';

const F = (key: string, label: string, type: FieldDef['type'], enabled = true, more: Partial<FieldDef> = {}): FieldDef => ({ key, label, type, enabled, ...more });

/** Fields stored in student columns. Same for every template, only enabled / required differ. */
const core = (o: { guardianRequired?: boolean; dob?: boolean } = {}): FieldDef[] => [
  F('name', 'Full name', 'text', true, { core: true, locked: true, required: true }),
  F('gender', 'Gender', 'select', true, { core: true, options: ['Male', 'Female', 'Other'] }),
  F('dob', 'Date of birth', 'date', o.dob !== false, { core: true }),
  F('phone', 'Student phone', 'phone', true, { core: true }),
  F('guardian_name', 'Guardian name', 'text', true, { core: true, required: !!o.guardianRequired }),
  F('guardian_relation', 'Guardian relation', 'select', true, { core: true, options: ['Father', 'Mother', 'Brother', 'Uncle', 'Other'] }),
  F('guardian_phone', 'Guardian phone', 'phone', true, { core: true, required: !!o.guardianRequired }),
  F('address', 'Address', 'textarea', true, { core: true }),
];

const scale = (bands: [number, string, number, string][]): GradeBand[] => bands.map(([min, grade, gpa, remark]) => ({ min, grade, gpa, remark }));
const SCALE_STD = scale([[90, 'A+', 4, 'Outstanding'], [80, 'A', 3.7, 'Excellent'], [70, 'B', 3, 'Very good'], [60, 'C', 2.5, 'Good'], [50, 'D', 2, 'Satisfactory'], [40, 'E', 1, 'Pass'], [0, 'F', 0, 'Fail']]);
const SCALE_SCHOOL = scale([[80, 'A+', 4, 'Outstanding'], [70, 'A', 3.5, 'Excellent'], [60, 'B', 3, 'Good'], [50, 'C', 2.5, 'Satisfactory'], [40, 'D', 2, 'Pass'], [33, 'E', 1, 'Marginal pass'], [0, 'F', 0, 'Fail']]);
const SCALE_COURSE = scale([[85, 'Distinction', 4, 'Distinction'], [70, 'Merit', 3, 'Merit'], [50, 'Pass', 2, 'Pass'], [0, 'Fail', 0, 'Fail']]);

const T = (o: Partial<Terms>): Terms => ({
  student: 'Student', students: 'Students', guardian: 'Guardian', parent: 'Class', parents: 'Classes', child: 'Section', children: 'Sections',
  session: 'Session', teacher: 'Teacher', teachers: 'Teachers', fee: 'Fee', admission: 'Admission', exam: 'Exam', roll: 'Roll no', ...o,
});

const plan = (name: string, description: string, items: FeePlanTemplate['items']): FeePlanTemplate => ({ name, description, items });

export const TEMPLATES: Record<TemplateId, TemplateDef> = {
  school: {
    id: 'school', name: 'School', tagline: 'Classes, sections, daily attendance, terms and report cards', icon: 'school',
    modules: ['students', 'academics', 'attendance', 'fees', 'exams', 'staff', 'finance', 'timetable', 'homework', 'announcements', 'events', 'certificates', 'promotion', 'reports'],
    terms: T({}),
    structure: { useChildren: true, childRequired: false, parentExamples: ['Play Group', 'Class 1', 'Class 5', 'Class 9'], childExamples: ['A', 'B', 'Blue'] },
    admissionFields: [
      ...core({ guardianRequired: true }),
      F('b_form', 'B-Form / CNIC no', 'text'), F('blood_group', 'Blood group', 'select', false, { options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] }),
      F('previous_school', 'Previous school', 'text'), F('transport', 'Uses transport', 'switch', false), F('emergency_contact', 'Emergency contact', 'phone', false),
    ],
    feePlans: [plan('Standard fee', 'Admission + monthly tuition', [
      { title: 'Admission fee', kind: 'admission', amount: 5000, frequency: 'once' },
      { title: 'Monthly tuition', kind: 'tuition', amount: 2500, frequency: 'monthly', dueDay: 10 },
    ])],
    attendance: { lateAsPresent: true, leaveExcluded: false, minPercent: 75, workingDays: [1, 2, 3, 4, 5, 6], mode: 'daily' },
    grading: { scale: SCALE_SCHOOL, passPercent: 40, failOnSubject: true },
    metrics: ['students', 'attendanceToday', 'units', 'upcomingExams', 'feeMonth', 'dues'],
    widgets: ['metrics', 'quickActions', 'attendanceToday', 'feeOverview', 'upcoming', 'pendingDues', 'recent'],
    quickActions: ['admit', 'attendance', 'collectFee', 'receipts', 'addExam', 'announce'],
    reports: ['student_list', 'attendance_monthly', 'fee_collection', 'dues', 'exam_results', 'income_expense', 'staff_salary', 'admissions'],
    expenseCategories: ['Salaries', 'Utilities', 'Rent', 'Stationery', 'Maintenance', 'Events', 'Transport', 'Other'],
    incomeCategories: ['Donation', 'Canteen', 'Uniform / books', 'Other'],
    extra: { board: '', principal: '', 'result card remarks': 'Keep up the good work.' }, regPrefix: 'STU',
    certificateKinds: ['School leaving certificate', 'Character certificate', 'Bonafide certificate', 'Merit certificate'], sessionExample: '2026-27',
  },
  academy: {
    id: 'academy', name: 'Academy', tagline: 'Programs and batches with monthly fees and tests', icon: 'library',
    modules: ['students', 'academics', 'attendance', 'fees', 'exams', 'staff', 'finance', 'timetable', 'homework', 'announcements', 'events', 'certificates', 'promotion', 'reports'],
    terms: T({ parent: 'Program', parents: 'Programs', child: 'Batch', children: 'Batches' }),
    structure: { useChildren: true, childRequired: true, parentExamples: ['Matric Science', 'FSc Pre-Medical', 'O Level'], childExamples: ['Morning', 'Evening'] },
    admissionFields: [...core({ guardianRequired: true }), F('previous_institute', 'Previous institute', 'text'), F('email', 'Email', 'text', false), F('last_result', 'Last exam result', 'text', false)],
    feePlans: [plan('Monthly program', 'Admission + monthly fee', [
      { title: 'Admission fee', kind: 'admission', amount: 3000, frequency: 'once' },
      { title: 'Monthly fee', kind: 'tuition', amount: 4000, frequency: 'monthly', dueDay: 5 },
    ])],
    attendance: { lateAsPresent: true, leaveExcluded: false, minPercent: 75, workingDays: [1, 2, 3, 4, 5, 6], mode: 'daily' },
    grading: { scale: SCALE_STD, passPercent: 40, failOnSubject: false },
    metrics: ['students', 'units', 'attendanceToday', 'dues', 'feeMonth', 'admissionsMonth'],
    widgets: ['metrics', 'quickActions', 'attendanceToday', 'feeOverview', 'pendingDues', 'upcoming', 'recent'],
    quickActions: ['admit', 'attendance', 'collectFee', 'receipts', 'addExam', 'dues'],
    reports: ['fee_collection', 'dues', 'attendance_monthly', 'student_list', 'exam_results', 'income_expense', 'admissions', 'staff_salary'],
    expenseCategories: ['Salaries', 'Rent', 'Utilities', 'Marketing', 'Stationery', 'Other'], incomeCategories: ['Books / notes', 'Donation', 'Other'],
    extra: { 'academy code': '' }, regPrefix: 'ACD', certificateKinds: ['Course completion certificate', 'Merit certificate', 'Attendance certificate'], sessionExample: '2026-27',
  },
  coaching: {
    id: 'coaching', name: 'Coaching Centre', tagline: 'Test-prep batches, today\'s classes, attendance and dues', icon: 'rocket',
    modules: ['students', 'academics', 'attendance', 'fees', 'exams', 'staff', 'finance', 'timetable', 'announcements', 'reports', 'certificates'],
    terms: T({ parent: 'Course', parents: 'Courses', child: 'Batch', children: 'Batches', session: 'Session', exam: 'Test' }),
    structure: { useChildren: true, childRequired: true, parentExamples: ['MDCAT', 'ECAT', 'CSS Prep', 'IELTS'], childExamples: ['Batch 1', 'Weekend'] },
    admissionFields: [...core(), F('target_exam', 'Target exam', 'text'), F('previous_institute', 'Previous institute', 'text'), F('last_result', 'Last marks / grade', 'text'), F('email', 'Email', 'text', false)],
    feePlans: [plan('Monthly batch fee', 'Registration + monthly fee', [
      { title: 'Registration fee', kind: 'admission', amount: 2000, frequency: 'once' },
      { title: 'Monthly fee', kind: 'tuition', amount: 6000, frequency: 'monthly', dueDay: 5 },
    ])],
    attendance: { lateAsPresent: true, leaveExcluded: true, minPercent: 80, workingDays: [1, 2, 3, 4, 5, 6], mode: 'session' },
    grading: { scale: SCALE_STD, passPercent: 50, failOnSubject: false },
    metrics: ['units', 'classesToday', 'attendanceToday', 'dues', 'students', 'feeMonth'],
    widgets: ['metrics', 'quickActions', 'todaysClasses', 'attendanceToday', 'pendingDues', 'feeOverview', 'upcoming', 'recent'],
    quickActions: ['attendance', 'collectFee', 'admit', 'dues', 'addExam', 'timetable'],
    reports: ['dues', 'fee_collection', 'attendance_monthly', 'student_list', 'exam_results', 'income_expense', 'admissions', 'staff_salary'],
    expenseCategories: ['Teacher fees', 'Rent', 'Utilities', 'Marketing', 'Printing / notes', 'Other'], incomeCategories: ['Test series', 'Books / notes', 'Other'],
    extra: { 'test series name': '' }, regPrefix: 'CC', certificateKinds: ['Course completion certificate', 'Attendance certificate', 'Merit certificate'], sessionExample: '2026',
  },
  tuition: {
    id: 'tuition', name: 'Tuition Centre', tagline: 'Small groups by grade, simple monthly fees', icon: 'book',
    modules: ['students', 'academics', 'attendance', 'fees', 'exams', 'staff', 'finance', 'homework', 'announcements', 'reports'],
    terms: T({ parent: 'Grade', parents: 'Grades', child: 'Group', children: 'Groups', fee: 'Fee' }),
    structure: { useChildren: true, childRequired: false, parentExamples: ['Grade 6', 'Grade 8', 'Matric', 'O Level'], childExamples: ['Group A', 'Evening'] },
    admissionFields: [...core({ guardianRequired: true }), F('school_name', 'School / college', 'text'), F('subjects_needed', 'Subjects needed', 'text'), F('email', 'Email', 'text', false)],
    feePlans: [plan('Monthly tuition', 'Monthly fee only', [{ title: 'Monthly fee', kind: 'tuition', amount: 3000, frequency: 'monthly', dueDay: 5 }])],
    attendance: { lateAsPresent: true, leaveExcluded: false, minPercent: 0, workingDays: [1, 2, 3, 4, 5, 6], mode: 'daily' },
    grading: { scale: SCALE_STD, passPercent: 40, failOnSubject: false },
    metrics: ['students', 'attendanceToday', 'dues', 'feeMonth', 'units', 'admissionsMonth'],
    widgets: ['metrics', 'quickActions', 'attendanceToday', 'pendingDues', 'feeOverview', 'upcoming', 'recent'],
    quickActions: ['attendance', 'collectFee', 'admit', 'dues', 'homework', 'addExam'],
    reports: ['dues', 'fee_collection', 'attendance_monthly', 'student_list', 'exam_results', 'income_expense', 'admissions', 'staff_salary'],
    expenseCategories: ['Rent', 'Utilities', 'Teacher pay', 'Stationery', 'Other'], incomeCategories: ['Other'],
    extra: {}, regPrefix: 'TC', certificateKinds: ['Attendance certificate', 'Merit certificate'], sessionExample: '2026-27',
  },
  computer: {
    id: 'computer', name: 'Computer Institute', tagline: 'Courses with course fee, installments and certificates', icon: 'desktop',
    modules: ['students', 'academics', 'attendance', 'fees', 'exams', 'staff', 'finance', 'timetable', 'announcements', 'certificates', 'reports'],
    terms: T({ parent: 'Course', parents: 'Courses', child: 'Batch', children: 'Batches', exam: 'Assessment', roll: 'Enrollment no' }),
    structure: { useChildren: true, childRequired: true, parentExamples: ['MS Office', 'Graphic Design', 'Web Development', 'Python'], childExamples: ['Morning 9-11', 'Evening 6-8'] },
    admissionFields: [...core(), F('qualification', 'Qualification', 'text'), F('cnic', 'CNIC no', 'text', false), F('email', 'Email', 'text', false), F('computer_experience', 'Computer experience', 'select', false, { options: ['None', 'Basic', 'Intermediate', 'Advanced'] })],
    feePlans: [plan('Course fee in installments', 'Registration + course fee split in 3', [
      { title: 'Registration fee', kind: 'admission', amount: 1000, frequency: 'once' },
      { title: 'Course fee', kind: 'course', amount: 15000, frequency: 'once', installments: 3, intervalMonths: 1 },
    ])],
    attendance: { lateAsPresent: true, leaveExcluded: true, minPercent: 70, workingDays: [1, 2, 3, 4, 5, 6], mode: 'session' },
    grading: { scale: SCALE_COURSE, passPercent: 50, failOnSubject: false },
    metrics: ['units', 'students', 'classesToday', 'dues', 'feeMonth', 'attendanceToday'],
    widgets: ['metrics', 'quickActions', 'todaysClasses', 'pendingDues', 'feeOverview', 'attendanceToday', 'recent'],
    quickActions: ['admit', 'attendance', 'collectFee', 'dues', 'timetable', 'addExam'],
    reports: ['dues', 'fee_collection', 'student_list', 'attendance_monthly', 'exam_results', 'income_expense', 'admissions', 'staff_salary'],
    expenseCategories: ['Instructor pay', 'Rent', 'Electricity', 'Internet', 'Hardware / repair', 'Software', 'Other'], incomeCategories: ['Certificate fee', 'Freelance / projects', 'Other'],
    extra: { 'certificate authority': '' }, regPrefix: 'CI', certificateKinds: ['Course completion certificate', 'Participation certificate'], sessionExample: '2026',
  },
  language: {
    id: 'language', name: 'Language Institute', tagline: 'Levels and batches, placement and exam preparation', icon: 'language',
    modules: ['students', 'academics', 'attendance', 'fees', 'exams', 'staff', 'finance', 'timetable', 'events', 'announcements', 'certificates', 'reports'],
    terms: T({ parent: 'Level', parents: 'Levels', child: 'Batch', children: 'Batches', exam: 'Test', roll: 'Student no' }),
    structure: { useChildren: true, childRequired: true, parentExamples: ['Beginner A1', 'Elementary A2', 'IELTS Prep', 'Spoken English'], childExamples: ['Morning', 'Weekend'] },
    admissionFields: [...core(), F('language', 'Language', 'text'), F('placement_level', 'Placement level', 'select', true, { options: ['Beginner', 'Elementary', 'Intermediate', 'Upper intermediate', 'Advanced'] }), F('purpose', 'Purpose', 'select', false, { options: ['Study abroad', 'Job', 'Hobby', 'Exam preparation'] }), F('email', 'Email', 'text', false)],
    feePlans: [plan('Level fee', 'Registration + monthly fee', [
      { title: 'Registration fee', kind: 'admission', amount: 1500, frequency: 'once' },
      { title: 'Monthly fee', kind: 'tuition', amount: 5000, frequency: 'monthly', dueDay: 5 },
    ])],
    attendance: { lateAsPresent: true, leaveExcluded: true, minPercent: 75, workingDays: [1, 2, 3, 4, 5, 6], mode: 'session' },
    grading: { scale: SCALE_COURSE, passPercent: 50, failOnSubject: false },
    metrics: ['units', 'students', 'classesToday', 'attendanceToday', 'dues', 'feeMonth'],
    widgets: ['metrics', 'quickActions', 'todaysClasses', 'attendanceToday', 'pendingDues', 'feeOverview', 'upcoming', 'recent'],
    quickActions: ['admit', 'attendance', 'collectFee', 'dues', 'timetable', 'addExam'],
    reports: ['dues', 'fee_collection', 'attendance_monthly', 'student_list', 'exam_results', 'income_expense', 'admissions', 'staff_salary'],
    expenseCategories: ['Teacher pay', 'Rent', 'Utilities', 'Books / material', 'Marketing', 'Other'], incomeCategories: ['Test fee', 'Books / material', 'Other'],
    extra: { 'language offered': '' }, regPrefix: 'LI', certificateKinds: ['Level completion certificate', 'Participation certificate'], sessionExample: '2026',
  },
  custom: {
    id: 'custom', name: 'Custom Institute', tagline: 'Start light and switch on only what you need', icon: 'construct',
    modules: ['students', 'academics', 'attendance', 'fees', 'finance', 'reports'],
    terms: T({ parent: 'Class', parents: 'Classes', child: 'Batch', children: 'Batches' }),
    structure: { useChildren: false, childRequired: false, parentExamples: ['Class A', 'Beginner course'], childExamples: ['Batch 1'] },
    admissionFields: core(),
    feePlans: [plan('Monthly fee', 'Monthly fee only', [{ title: 'Monthly fee', kind: 'tuition', amount: 2000, frequency: 'monthly', dueDay: 5 }])],
    attendance: { lateAsPresent: true, leaveExcluded: false, minPercent: 0, workingDays: [1, 2, 3, 4, 5, 6], mode: 'daily' },
    grading: { scale: SCALE_STD, passPercent: 40, failOnSubject: false },
    metrics: ['students', 'attendanceToday', 'feeMonth', 'dues', 'units', 'admissionsMonth'],
    widgets: ['metrics', 'quickActions', 'attendanceToday', 'feeOverview', 'pendingDues', 'recent'],
    quickActions: ['admit', 'attendance', 'collectFee', 'dues', 'reports', 'students'],
    reports: ['student_list', 'fee_collection', 'dues', 'attendance_monthly', 'income_expense', 'admissions', 'exam_results', 'staff_salary'],
    expenseCategories: ['Salaries', 'Rent', 'Utilities', 'Other'], incomeCategories: ['Other'],
    extra: {}, regPrefix: 'ID', certificateKinds: ['Certificate'], sessionExample: '2026',
  },
};

export const TEMPLATE_ORDER: TemplateId[] = ['school', 'academy', 'coaching', 'tuition', 'computer', 'language', 'custom'];
