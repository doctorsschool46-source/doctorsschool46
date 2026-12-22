import {
  pgTable,
  pgEnum,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  doublePrecision,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['admin', 'teacher', 'student']);
export const trainingTypeEnum = pgEnum('training_type', ['ts', 't', 'qualif', 'intensive']);
export const specialtyStatusEnum = pgEnum('specialty_status', ['open', 'closed', 'upcoming']);
export const registrationStatusEnum = pgEnum('registration_status', [
  'pending',
  'reviewing',
  'accepted',
  'rejected',
]);
export const paymentMethodEnum = pgEnum('payment_method', [
  'in_person',
  'baridimob',
  'electronic',
]);
export const paymentStatusEnum = pgEnum('payment_status', [
  'unpaid',
  'pending_verification',
  'paid',
  'rejected',
]);
export const sessionStatusEnum = pgEnum('session_status', [
  'open',
  'ongoing',
  'completed',
  'upcoming',
]);
export const documentCategoryEnum = pgEnum('document_category', [
  'lesson',
  'exercise',
  'admin',
  'schedule',
]);
export const attendanceStatusEnum = pgEnum('attendance_status', [
  'present',
  'absent',
  'late',
  'excused',
]);
export const notificationTypeEnum = pgEnum('notification_type', [
  'registration',
  'announcement',
  'message',
  'attendance',
  'evaluation',
  'document',
]);
export const announcementCategoryEnum = pgEnum('announcement_category', [
  'general',
  'registration',
  'session',
  'exam',
]);

// 1. Users
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Firebase Auth UID (nullable for password-only accounts)
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  role: userRoleEnum('role').notNull().default('student'),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  address: text('address'),
  permissions: jsonb('permissions').$type<string[]>().notNull().default([]),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Students
export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  registrationNumber: text('registration_number').notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull().unique(),
  address: text('address').notNull(),
  dateOfBirth: text('date_of_birth'),
  educationLevel: text('education_level'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Teachers
export const teachers = pgTable('teachers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  employeeCode: text('employee_code').notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull().unique(),
  specialization: text('specialization').notNull(),
  bio: text('bio'),
  permissions: jsonb('permissions').$type<string[]>().notNull().default([
    'manage_attendance',
    'publish_documents',
    'manage_evaluations',
    'message_students',
  ]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Specialties (300+ vocational specialties)
export const specialties = pgTable('specialties', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameFr: text('name_fr').notNull(),
  category: trainingTypeEnum('category').notNull(),
  domainAr: text('domain_ar').notNull(),
  domainFr: text('domain_fr').notNull(),
  imageUrl: text('image_url'),
  duration: text('duration').notNull(),
  requiredLevelAr: text('required_level_ar').notNull(),
  requiredLevelFr: text('required_level_fr').notNull(),
  admissionConditionsAr: text('admission_conditions_ar').notNull(),
  admissionConditionsFr: text('admission_conditions_fr').notNull(),
  programSummaryAr: text('program_summary_ar').notNull(),
  programSummaryFr: text('program_summary_fr').notNull(),
  seatsTotal: integer('seats_total').notNull().default(25),
  seatsAvailable: integer('seats_available').notNull().default(25),
  startDate: text('start_date').notNull(),
  registrationStatus: specialtyStatusEnum('registration_status').notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 5. Courses
export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  specialtyId: integer('specialty_id')
    .notNull()
    .references(() => specialties.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, { onDelete: 'set null' }),
  moduleCode: text('module_code').notNull(),
  titleAr: text('title_ar').notNull(),
  titleFr: text('title_fr').notNull(),
  descriptionAr: text('description_ar'),
  descriptionFr: text('description_fr'),
  credits: integer('credits').notNull().default(3),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. Training Sessions
export const trainingSessions = pgTable('training_sessions', {
  id: serial('id').primaryKey(),
  specialtyId: integer('specialty_id')
    .notNull()
    .references(() => specialties.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, { onDelete: 'set null' }),
  titleAr: text('title_ar').notNull(),
  titleFr: text('title_fr').notNull(),
  periodLabelAr: text('period_label_ar').notNull(),
  periodLabelFr: text('period_label_fr').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  scheduleInfo: text('schedule_info').notNull(),
  room: text('room').notNull(),
  maxSeats: integer('max_seats').notNull().default(25),
  status: sessionStatusEnum('status').notNull().default('open'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. Registrations
export const registrations = pgTable(
  'registrations',
  {
    id: serial('id').primaryKey(),
    registrationNumber: text('registration_number').notNull().unique(),
    studentId: integer('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    specialtyId: integer('specialty_id')
      .notNull()
      .references(() => specialties.id, { onDelete: 'cascade' }),
    sessionId: integer('session_id').references(() => trainingSessions.id, {
      onDelete: 'set null',
    }),
    trainingType: trainingTypeEnum('training_type').notNull(),
    periodRequested: text('period_requested').notNull(),
    status: registrationStatusEnum('status').notNull().default('pending'),
    paymentMethod: paymentMethodEnum('payment_method').notNull().default('in_person'),
    paymentStatus: paymentStatusEnum('payment_status').notNull().default('unpaid'),
    paymentReference: text('payment_reference'),
    paymentReceiptName: text('payment_receipt_name'),
    paymentReceiptMime: text('payment_receipt_mime'),
    paymentReceiptSize: integer('payment_receipt_size'),
    paymentReceiptBase64: text('payment_receipt_base64'),
    adminNotes: text('admin_notes'),
    submittedAt: timestamp('submitted_at').defaultNow().notNull(),
    reviewedAt: timestamp('reviewed_at'),
    reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  },
  (table) => [
    uniqueIndex('registrations_student_specialty_period_idx').on(
      table.studentId,
      table.specialtyId,
      table.periodRequested,
    ),
  ],
);

// 8. Documents (secure DB-stored documents with MIME allowlist and size limit)
export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  specialtyId: integer('specialty_id').references(() => specialties.id, { onDelete: 'set null' }),
  uploadedBy: integer('uploaded_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  titleAr: text('title_ar').notNull(),
  titleFr: text('title_fr').notNull(),
  description: text('description'),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  fileContentBase64: text('file_content_base64').notNull(),
  category: documentCategoryEnum('category').notNull().default('lesson'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. Attendance
export const attendance = pgTable('attendance', {
  id: serial('id').primaryKey(),
  sessionId: integer('session_id')
    .notNull()
    .references(() => trainingSessions.id, { onDelete: 'cascade' }),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, { onDelete: 'set null' }),
  date: text('date').notNull(), // YYYY-MM-DD
  status: attendanceStatusEnum('status').notNull().default('present'),
  notes: text('notes'),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
});

// 10. Evaluations
export const evaluations = pgTable('evaluations', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  specialtyId: integer('specialty_id')
    .notNull()
    .references(() => specialties.id, { onDelete: 'cascade' }),
  teacherId: integer('teacher_id').references(() => teachers.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  score: doublePrecision('score').notNull(),
  maxScore: doublePrecision('max_score').notNull().default(20),
  remarks: text('remarks'),
  evaluatedAt: timestamp('evaluated_at').defaultNow().notNull(),
});

// 11. Messages
export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  senderId: integer('sender_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  recipientId: integer('recipient_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  attachmentName: text('attachment_name'),
  attachmentMime: text('attachment_mime'),
  attachmentSize: integer('attachment_size'),
  attachmentBase64: text('attachment_base64'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12. Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  titleAr: text('title_ar').notNull(),
  titleFr: text('title_fr').notNull(),
  bodyAr: text('body_ar').notNull(),
  bodyFr: text('body_fr').notNull(),
  type: notificationTypeEnum('type').notNull().default('announcement'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 13. Announcements
export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  authorId: integer('author_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  titleAr: text('title_ar').notNull(),
  titleFr: text('title_fr').notNull(),
  bodyAr: text('body_ar').notNull(),
  bodyFr: text('body_fr').notNull(),
  category: announcementCategoryEnum('category').notNull().default('general'),
  isPublished: boolean('is_published').notNull().default(true),
  isPinned: boolean('is_pinned').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 14. Admin Logs
export const adminLogs = pgTable('admin_logs', {
  id: serial('id').primaryKey(),
  adminId: integer('admin_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id'),
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
