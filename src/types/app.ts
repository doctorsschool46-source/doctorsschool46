export type Lang = 'ar' | 'fr';
export type UserRole = 'admin' | 'teacher' | 'student';
export type TrainingType = 'ts' | 't' | 'qualif' | 'intensive';
export type SpecialtyStatus = 'open' | 'closed' | 'upcoming';
export type RegistrationStatus = 'pending' | 'reviewing' | 'accepted' | 'rejected';
export type PaymentMethod = 'in_person' | 'baridimob' | 'electronic';
export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'rejected';
export type PageRoute =
  | 'home'
  | 'specialties'
  | 'register'
  | 'auth'
  | 'admin'
  | 'teacher'
  | 'student';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone: string | null;
  address: string | null;
  permissions: string[];
}

export interface StudentProfile {
  id: number;
  userId: number;
  registrationNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  dateOfBirth: string | null;
  educationLevel: string | null;
  createdAt: string;
}

export interface TeacherProfile {
  id: number;
  userId: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  specialization: string;
  bio: string | null;
  permissions: string[];
  createdAt: string;
}

export interface SpecialtyItem {
  id: number;
  code: string;
  nameAr: string;
  nameFr: string;
  category: TrainingType;
  domainAr: string;
  domainFr: string;
  imageUrl?: string | null;
  duration: string;
  requiredLevelAr: string;
  requiredLevelFr: string;
  admissionConditionsAr: string;
  admissionConditionsFr: string;
  programSummaryAr: string;
  programSummaryFr: string;
  seatsTotal: number;
  seatsAvailable: number;
  startDate: string;
  registrationStatus: SpecialtyStatus;
}

export interface SessionItem {
  id: number;
  specialtyId: number;
  teacherId?: number | null;
  titleAr: string;
  titleFr: string;
  periodLabelAr: string;
  periodLabelFr: string;
  startDate: string;
  endDate: string;
  scheduleInfo: string;
  room: string;
  maxSeats: number;
  status: 'open' | 'ongoing' | 'completed' | 'upcoming';
  specialtyNameAr?: string;
  specialtyNameFr?: string;
  teacherName?: string | null;
  category?: TrainingType;
}

export interface AnnouncementItem {
  id: number;
  titleAr: string;
  titleFr: string;
  bodyAr: string;
  bodyFr: string;
  category: 'general' | 'registration' | 'session' | 'exam';
  isPublished?: boolean;
  isPinned: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  titleAr: string;
  titleFr: string;
  bodyAr: string;
  bodyFr: string;
  type: 'registration' | 'announcement' | 'message' | 'attendance' | 'evaluation' | 'document';
  isRead: boolean;
  createdAt: string;
}

export interface MessageItem {
  id: number;
  senderId: number;
  recipientId: number;
  senderName: string;
  senderRole: UserRole;
  recipientName: string;
  recipientRole: UserRole;
  subject: string;
  body: string;
  attachmentName?: string | null;
  attachmentMime?: string | null;
  attachmentSize?: number | null;
  hasAttachment?: boolean;
  isRead: boolean;
  createdAt: string;
}

export interface DocumentItem {
  id: number;
  titleAr: string;
  titleFr: string;
  description: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number;
  category: 'lesson' | 'exercise' | 'admin' | 'schedule';
  specialtyId: number | null;
  specialtyNameAr?: string | null;
  specialtyNameFr?: string | null;
  uploaderName?: string;
  createdAt: string;
}

export interface PublicStats {
  totalSpecialties: number;
  totalStudents: number;
  totalTeachers: number;
  openSessions: number;
  acceptedRegistrations: number;
  byCategory: Record<string, number>;
}
