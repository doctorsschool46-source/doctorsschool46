import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  BookOpen,
  Calendar,
  CheckSquare,
  Download,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import {
  CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  REG_STATUS_LABELS,
  ROLE_LABELS,
  formatDate,
  t,
} from '../lib/i18n';
import { PortalShell, type PortalTab } from './PortalShell';
import { DocumentsPanel } from './DocumentsPanel';
import { CommunicationPanel } from './CommunicationPanel';
import type {
  AnnouncementItem,
  PaymentMethod,
  PaymentStatus,
  RegistrationStatus,
  SessionItem,
  SpecialtyItem,
  SpecialtyStatus,
  TrainingType,
  UserRole,
} from '../types/app';

interface DashboardData {
  kpis: {
    totalStudents: number;
    newRegistrations: number;
    acceptedFiles: number;
    processingFiles: number;
    rejectedFiles: number;
    totalTeachers: number;
    totalSpecialties: number;
    openSessions: number;
    ongoingSessions: number;
    totalUsers: number;
  };
  charts: {
    registrationsByCategory: Array<{ name: string; count: number }>;
    specialtiesByCategory: Array<{ name: string; count: number }>;
    registrationsByStatus: Array<{ name: string; count: number }>;
  };
  recentLogs: Array<{
    id: number;
    action: string;
    targetType: string;
    targetId: string | null;
    details: string | null;
    createdAt: string;
    adminName: string;
  }>;
}

interface AdminRegistration {
  id: number;
  registrationNumber: string;
  trainingType: TrainingType;
  periodRequested: string;
  status: RegistrationStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  paymentReceiptName: string | null;
  paymentReceiptMime: string | null;
  paymentReceiptSize: number | null;
  hasReceipt: boolean;
  adminNotes: string | null;
  submittedAt: string;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  studentUserId: number;
  specialtyNameAr: string;
  specialtyNameFr: string;
}

interface AdminTeacher {
  id: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  specialization: string;
  username: string;
  permissions: string[];
  isActive: boolean;
}

interface AdminUser {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

interface AdminStudent {
  id: number;
  userId: number;
  registrationNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  educationLevel: string | null;
  createdAt: string;
  isActive: boolean;
}

const TEACHER_PERMISSIONS: Array<{ key: string; ar: string; fr: string }> = [
  { key: 'manage_attendance', ar: 'الحضور والغياب', fr: 'Présences' },
  { key: 'publish_documents', ar: 'نشر الدروس', fr: 'Documents' },
  { key: 'manage_evaluations', ar: 'التقييمات', fr: 'Évaluations' },
  { key: 'message_students', ar: 'مراسلة المتكونين', fr: 'Messagerie' },
];

const ATTENDANCE_LABELS: Record<string, { ar: string; fr: string; cls: string }> = {
  present: { ar: 'حاضر', fr: 'Présent', cls: 'text-emerald-700 bg-emerald-50' },
  absent: { ar: 'غائب', fr: 'Absent', cls: 'text-rose-700 bg-rose-50' },
  late: { ar: 'متأخر', fr: 'Retard', cls: 'text-amber-700 bg-amber-50' },
  excused: { ar: 'مبرر', fr: 'Excusé', cls: 'text-blue-700 bg-blue-50' },
};

const CHART_COLORS = ['#0B1F3A', '#D4A017', '#1E4E8C', '#E9C144'];

export const AdminDashboard: React.FC = () => {
  const { lang, notify, user } = useApp();
  const [tab, setTab] = useState('overview');
  const [messageTargetUserId, setMessageTargetUserId] = useState<number | null>(null);
  const openMessageForUser = (userId: number) => {
    setMessageTargetUserId(userId);
    setTab('messages');
  };
  const [dash, setDash] = useState<DashboardData | null>(null);
  const [regs, setRegs] = useState<AdminRegistration[]>([]);
  const [regSearch, setRegSearch] = useState('');
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | RegistrationStatus>('all');
  const [regNoteDrafts, setRegNoteDrafts] = useState<Record<number, string>>({});
  const [studentsList, setStudentsList] = useState<AdminStudent[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [teachers, setTeachers] = useState<AdminTeacher[]>([]);
  const [usersList, setUsersList] = useState<AdminUser[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [specs, setSpecs] = useState<SpecialtyItem[]>([]);
  const [sessionSpecOptions, setSessionSpecOptions] = useState<
    Array<{ id: number; code: string; nameAr: string; nameFr: string }>
  >([]);
  const [specSearch, setSpecSearch] = useState('');
  const [editingSpec, setEditingSpec] = useState<SpecialtyItem | null>(null);
  const [attendanceLogs, setAttendanceLogs] = useState<
    Array<{
      id: number;
      date: string;
      status: string;
      studentName: string;
      registrationNumber: string;
      sessionTitleAr: string;
      sessionTitleFr: string;
    }>
  >([]);

  // Add Teacher form
  const [tFirst, setTFirst] = useState('');
  const [tLast, setTLast] = useState('');
  const [tPhone, setTPhone] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tUser, setTUser] = useState('');
  const [tPass, setTPass] = useState('');
  const [tSpec, setTSpec] = useState('');

  // Add Announcement form
  const [annTitleAr, setAnnTitleAr] = useState('');
  const [annTitleFr, setAnnTitleFr] = useState('');
  const [annBodyAr, setAnnBodyAr] = useState('');
  const [annBodyFr, setAnnBodyFr] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  // Add Specialty form
  const [spCode, setSpCode] = useState('');
  const [spNameAr, setSpNameAr] = useState('');
  const [spNameFr, setSpNameFr] = useState('');
  const [spCat, setSpCat] = useState<TrainingType>('ts');
  const [spDomAr, setSpDomAr] = useState('الإعلام الآلي والرقمنة');
  const [spDomFr, setSpDomFr] = useState('Informatique & Numérique');

  // Add Session form
  const [seSpecId, setSeSpecId] = useState('');
  const [seTeacherId, setSeTeacherId] = useState('');
  const [seTitleAr, setSeTitleAr] = useState('');
  const [seTitleFr, setSeTitleFr] = useState('');
  const [seStart, setSeStart] = useState('2027-02-15');
  const [seEnd, setSeEnd] = useState('2027-06-30');
  const [seSchedule, setSeSchedule] = useState('الأحد - الثلاثاء (09:00 - 12:00)');
  const [seRoom, setSeRoom] = useState('قاعة 101');

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch<DashboardData>('/api/admin/dashboard', {}, true);
      setDash(res);
    } catch (err) {
      console.error('Admin dashboard load failed:', err);
    }
  }, []);

  const loadSpecs = useCallback(async (q = '') => {
    const params = new URLSearchParams({ limit: '40', page: '1' });
    if (q.trim()) params.set('search', q.trim());
    const res = await apiFetch<{ items: SpecialtyItem[] }>(`/api/public/specialties?${params.toString()}`);
    setSpecs(res.items);
    if (res.items.length > 0 && !seSpecId) setSeSpecId(String(res.items[0].id));
  }, [seSpecId]);

  const loadTabData = useCallback(async () => {
    try {
      if (tab === 'overview' || tab === 'logs') await loadOverview();
      if (tab === 'registrations') {
        const res = await apiFetch<{ items: AdminRegistration[] }>('/api/admin/registrations', {}, true);
        setRegs(res.items);
      }
      if (tab === 'students') {
        const res = await apiFetch<{ items: AdminStudent[] }>('/api/admin/students', {}, true);
        setStudentsList(res.items);
      }
      if (tab === 'teachers') {
        const res = await apiFetch<{ items: AdminTeacher[] }>('/api/admin/teachers', {}, true);
        setTeachers(res.items);
      }
      if (tab === 'users') {
        const res = await apiFetch<{ items: AdminUser[] }>('/api/admin/users', {}, true);
        setUsersList(res.items);
      }
      if (tab === 'specialties') {
        await loadSpecs(specSearch);
      }
      if (tab === 'sessions') {
        const [sessRes, teachRes, optRes] = await Promise.all([
          apiFetch<{ items: SessionItem[] }>('/api/admin/sessions', {}, true),
          apiFetch<{ items: AdminTeacher[] }>('/api/admin/teachers', {}, true),
          apiFetch<{ items: Array<{ id: number; code: string; nameAr: string; nameFr: string }> }>(
            '/api/public/specialties/options',
          ),
        ]);
        setSessions(sessRes.items);
        setTeachers(teachRes.items);
        setSessionSpecOptions(optRes.items);
        if (optRes.items.length > 0 && !seSpecId) setSeSpecId(String(optRes.items[0].id));
      }
      if (tab === 'announcements') {
        const res = await apiFetch<{ items: AnnouncementItem[] }>('/api/admin/announcements', {}, true);
        setAnnouncements(res.items);
      }
      if (tab === 'attendance') {
        const res = await apiFetch<{ items: typeof attendanceLogs }>('/api/admin/attendance', {}, true);
        setAttendanceLogs(res.items);
      }
    } catch (err) {
      console.error('Admin tab load failed:', err);
    }
  }, [loadOverview, loadSpecs, seSpecId, specSearch, tab]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadTabData();
  }, [loadTabData]);

  const handleRegAction = async (id: number, status: RegistrationStatus) => {
    const customNote = (regNoteDrafts[id] || '').trim();
    const note =
      customNote ||
      (status === 'accepted'
        ? t(lang, 'تم قبول ملفك بنجاح، يرجى استكمال إجراءات التثبيت.', 'Dossier accepté.')
        : status === 'rejected'
          ? t(lang, 'نعتذر، يرجى مراجعة الإدارة لاستكمال الوثائق المطلوبة.', 'Dossier à compléter.')
          : t(lang, 'ملفك قيد الدراسة من طرف اللجنة البيداغوجية.', 'En cours de vérification.'));
    try {
      await apiFetch(
        `/api/admin/registrations/${id}`,
        { method: 'PATCH', body: JSON.stringify({ status, adminNotes: note }) },
        true,
      );
      setRegNoteDrafts((prev) => ({ ...prev, [id]: '' }));
      notify(t(lang, 'تم تحديث حالة التسجيل وإشعار المتكون', 'Statut mis à jour'), 'success');
      await loadTabData();
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handlePaymentAction = async (id: number, paymentStatus: PaymentStatus) => {
    const customNote = (regNoteDrafts[id] || '').trim();
    try {
      await apiFetch(
        `/api/admin/registrations/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            paymentStatus,
            adminNotes: customNote || undefined,
          }),
        },
        true,
      );
      setRegNoteDrafts((prev) => ({ ...prev, [id]: '' }));
      notify(
        paymentStatus === 'paid'
          ? t(lang, 'تم تأكيد وصل الدفع وإشعار المتكون', 'Paiement confirmé')
          : t(lang, 'تم رفض الوصل وإشعار المتكون', 'Reçu refusé'),
        'success',
      );
      await loadTabData();
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Payment update failed', 'error');
    }
  };

  const handleToggleTeacherPermission = async (teacher: AdminTeacher, permKey: string) => {
    const has = teacher.permissions?.includes(permKey);
    const nextPermissions = has
      ? teacher.permissions.filter((p) => p !== permKey)
      : [...(teacher.permissions || []), permKey];
    try {
      await apiFetch(
        `/api/admin/teachers/${teacher.id}/permissions`,
        { method: 'PATCH', body: JSON.stringify({ permissions: nextPermissions }) },
        true,
      );
      setTeachers((prev) =>
        prev.map((te) => (te.id === teacher.id ? { ...te, permissions: nextPermissions } : te)),
      );
      notify(t(lang, 'تم تحديث صلاحيات الأستاذ', 'Permissions mises à jour'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update permissions', 'error');
    }
  };

  const handleUpdateSession = async (
    sessionId: number,
    patch: { teacherId?: number | null; status?: SessionItem['status'] },
  ) => {
    try {
      await apiFetch(
        `/api/admin/sessions/${sessionId}`,
        { method: 'PATCH', body: JSON.stringify(patch) },
        true,
      );
      notify(t(lang, 'تم تحديث بيانات الدورة', 'Session mise à jour'), 'success');
      await loadTabData();
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update session', 'error');
    }
  };

  const handleUpdateSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSpec) return;
    try {
      await apiFetch(
        `/api/admin/specialties/${editingSpec.id}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            nameAr: editingSpec.nameAr,
            nameFr: editingSpec.nameFr,
            category: editingSpec.category,
            domainAr: editingSpec.domainAr,
            domainFr: editingSpec.domainFr,
            duration: editingSpec.duration,
            seatsAvailable: Number(editingSpec.seatsAvailable),
            registrationStatus: editingSpec.registrationStatus,
          }),
        },
        true,
      );
      setEditingSpec(null);
      notify(t(lang, 'تم تعديل التخصص بنجاح', 'Spécialité modifiée'), 'success');
      await loadSpecs(specSearch);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update specialty', 'error');
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/teachers',
        {
          method: 'POST',
          body: JSON.stringify({
            firstName: tFirst,
            lastName: tLast,
            phone: tPhone,
            email: tEmail,
            username: tUser,
            password: tPass,
            specialization: tSpec,
          }),
        },
        true,
      );
      setTFirst('');
      setTLast('');
      setTPhone('');
      setTEmail('');
      setTUser('');
      setTPass('');
      setTSpec('');
      notify(t(lang, 'تم إنشاء حساب الأستاذ بنجاح', 'Compte formateur créé'), 'success');
      await loadTabData();
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create teacher', 'error');
    }
  };

  const handleCreateSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/specialties',
        {
          method: 'POST',
          body: JSON.stringify({
            code: spCode,
            nameAr: spNameAr,
            nameFr: spNameFr || spNameAr,
            category: spCat,
            domainAr: spDomAr,
            domainFr: spDomFr,
            duration: spCat === 'ts' ? '30 شهراً' : spCat === 't' ? '24 شهراً' : '3 أشهر',
            requiredLevelAr: 'حسب التنظيم المعمول به',
            requiredLevelFr: 'Selon la réglementation',
            admissionConditionsAr: 'ملف إداري كامل + استمارة التسجيل.',
            admissionConditionsFr: 'Dossier complet + fiche d’inscription.',
            programSummaryAr: `تكوين تطبيقي متكامل في تخصص ${spNameAr}.`,
            programSummaryFr: `Formation pratique en ${spNameFr || spNameAr}.`,
            seatsTotal: 25,
            seatsAvailable: 25,
            startDate: '2027-02-15',
            registrationStatus: 'open',
          }),
        },
        true,
      );
      setSpCode('');
      setSpNameAr('');
      setSpNameFr('');
      notify(t(lang, 'تمت إضافة التخصص بنجاح', 'Spécialité ajoutée'), 'success');
      await loadSpecs(specSearch);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add specialty', 'error');
    }
  };

  const handleDeleteSpecialty = async (id: number) => {
    try {
      await apiFetch(`/api/admin/specialties/${id}`, { method: 'DELETE' }, true);
      notify(t(lang, 'تم حذف التخصص', 'Spécialité supprimée'), 'info');
      await loadSpecs(specSearch);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/sessions',
        {
          method: 'POST',
          body: JSON.stringify({
            specialtyId: Number(seSpecId),
            teacherId: seTeacherId ? Number(seTeacherId) : null,
            titleAr: seTitleAr,
            titleFr: seTitleFr || seTitleAr,
            periodLabelAr: 'دورة فيفري 2027',
            periodLabelFr: 'Session Février 2027',
            startDate: seStart,
            endDate: seEnd,
            scheduleInfo: seSchedule,
            room: seRoom,
            maxSeats: 25,
            status: 'open',
          }),
        },
        true,
      );
      setSeTitleAr('');
      setSeTitleFr('');
      notify(t(lang, 'تم إنشاء الدورة التدريبية بنجاح', 'Session créée'), 'success');
      await loadTabData();
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create session', 'error');
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        '/api/admin/announcements',
        {
          method: 'POST',
          body: JSON.stringify({
            titleAr: annTitleAr,
            titleFr: annTitleFr || annTitleAr,
            bodyAr: annBodyAr,
            bodyFr: annBodyFr || annBodyAr,
            category: 'general',
            isPublished: true,
            isPinned: annPinned,
          }),
        },
        true,
      );
      setAnnTitleAr('');
      setAnnTitleFr('');
      setAnnBodyAr('');
      setAnnBodyFr('');
      notify(t(lang, 'تم نشر الإعلان وإرسال إشعارات للمستخدمين', 'Annonce publiée'), 'success');
      await loadTabData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish', 'error');
    }
  };

  const handleToggleUser = async (id: number, currentActive: boolean) => {
    try {
      await apiFetch(
        `/api/admin/users/${id}/status`,
        { method: 'PATCH', body: JSON.stringify({ isActive: !currentActive }) },
        true,
      );
      notify(t(lang, 'تم تحديث حالة الحساب', 'Compte mis à jour'), 'info');
      await loadTabData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const tabs: PortalTab[] = [
    { key: 'overview', label: t(lang, 'لوحة المؤشرات', 'Tableau de bord'), icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      key: 'registrations',
      label: t(lang, 'التسجيلات', 'Inscriptions'),
      icon: <GraduationCap className="h-4 w-4" />,
      badge: dash?.kpis.newRegistrations,
    },
    { key: 'students', label: t(lang, 'المتكونون', 'Apprenants'), icon: <Users className="h-4 w-4" /> },
    { key: 'specialties', label: t(lang, 'التخصصات', 'Spécialités'), icon: <BookOpen className="h-4 w-4" /> },
    { key: 'teachers', label: t(lang, 'الأساتذة', 'Formateurs'), icon: <UserCheck className="h-4 w-4" /> },
    { key: 'users', label: t(lang, 'المستخدمون', 'Utilisateurs'), icon: <Users className="h-4 w-4" /> },
    { key: 'sessions', label: t(lang, 'الدورات', 'Sessions'), icon: <Calendar className="h-4 w-4" /> },
    { key: 'attendance', label: t(lang, 'الحضور', 'Présences'), icon: <CheckSquare className="h-4 w-4" /> },
    { key: 'docs', label: t(lang, 'الوثائق', 'Documents'), icon: <FileText className="h-4 w-4" /> },
    { key: 'announcements', label: t(lang, 'الإعلانات', 'Annonces'), icon: <Megaphone className="h-4 w-4" /> },
    { key: 'messages', label: t(lang, 'المراسلات', 'Messages'), icon: <MessageSquare className="h-4 w-4" /> },
    { key: 'logs', label: t(lang, 'السجلات والنسخ الاحتياطي', 'Audit & backup'), icon: <Shield className="h-4 w-4" /> },
  ];

  const filteredRegs = regs.filter((r) => {
    const matchStatus = regStatusFilter === 'all' || r.status === regStatusFilter;
    const q = regSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      r.registrationNumber.toLowerCase().includes(q) ||
      r.studentName.toLowerCase().includes(q) ||
      r.studentPhone.toLowerCase().includes(q) ||
      r.specialtyNameAr.toLowerCase().includes(q) ||
      r.specialtyNameFr.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const filteredStudents = studentsList.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.registrationNumber.toLowerCase().includes(q) ||
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  const kpiCards = dash
    ? [
        { label: t(lang, 'إجمالي المتكونين', 'Apprenants'), value: dash.kpis.totalStudents },
        { label: t(lang, 'طلبات جديدة', 'Nouvelles demandes'), value: dash.kpis.newRegistrations },
        { label: t(lang, 'الملفات المقبولة', 'Dossiers acceptés'), value: dash.kpis.acceptedFiles },
        { label: t(lang, 'قيد المعالجة', 'En cours'), value: dash.kpis.processingFiles },
        { label: t(lang, 'عدد الأساتذة', 'Formateurs'), value: dash.kpis.totalTeachers },
        { label: t(lang, 'عدد التخصصات', 'Spécialités'), value: dash.kpis.totalSpecialties },
        { label: t(lang, 'الدورات المفتوحة', 'Sessions ouvertes'), value: dash.kpis.openSessions },
        { label: t(lang, 'التكوينات الجارية', 'Formations en cours'), value: dash.kpis.ongoingSessions },
      ]
    : [];

  return (
    <PortalShell
      title={t(lang, 'لوحة تحكم المسؤول – DOCTORS SCHOOL', 'ADMINISTRATION – DOCTORS SCHOOL')}
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
      headerAction={
        <button
          type="button"
          onClick={() =>
            void downloadProtectedFile(
              '/api/admin/backup',
              `doctors-school-backup-${new Date().toISOString().slice(0, 10)}.json`,
            )
          }
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#D4A017] px-3 py-1.5 text-xs font-extrabold text-[#0B1F3A] hover:bg-[#E9C144] cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t(lang, 'نسخة احتياطية', 'Backup JSON')}</span>
        </button>
      }
    >
      {/* OVERVIEW */}
      {tab === 'overview' && dash && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpiCards.map((c) => (
              <div key={c.label} className="bg-white rounded-xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500">{c.label}</p>
                <p className="text-3xl font-mono font-extrabold text-[#0B1F3A] mt-2 tabular-nums">
                  {c.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="text-sm font-extrabold text-[#0B1F3A] mb-4">
                {t(lang, 'توزيع التخصصات حسب نوع التكوين', 'Spécialités par type')}
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dash.charts.specialtiesByCategory.map((item) => ({
                      name: CATEGORY_LABELS[item.name as TrainingType]?.[lang] || item.name,
                      count: item.count,
                    }))}
                  >
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0B1F3A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="text-sm font-extrabold text-[#0B1F3A] mb-4">
                {t(lang, 'حالة طلبات التسجيل', 'Statut des inscriptions')}
              </h3>
              <div className="h-64">
                {dash.charts.registrationsByStatus.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    {t(lang, 'لا توجد طلبات مسجلة بعد', 'Aucune demande pour le moment')}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dash.charts.registrationsByStatus.map((item) => ({
                          name: REG_STATUS_LABELS[item.name as RegistrationStatus]?.[lang] || item.name,
                          value: item.count,
                        }))}
                        dataKey="value"
                        nameKey="name"
                        outerRadius={85}
                        label
                      >
                        {dash.charts.registrationsByStatus.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                {t(lang, 'آخر العمليات الإدارية المسجلة', 'Dernières actions administratives')}
              </h3>
            </div>
            {dash.recentLogs.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                {t(lang, 'لا توجد عمليات مسجلة بعد.', 'Aucune activité.')}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 text-sm">
                {dash.recentLogs.slice(0, 8).map((l) => (
                  <div key={l.id} className="px-6 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#A6780C]">{l.action}</span>
                      <span className="mx-2 text-slate-300">·</span>
                      <span className="text-slate-700">{l.details || l.targetType}</span>
                    </div>
                    <span className="text-xs text-slate-500 tabular-nums">{formatDate(l.createdAt, lang)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REGISTRATIONS */}
      {tab === 'registrations' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'إدارة ومراجعة طلبات التسجيل', 'Gestion des inscriptions')} ({filteredRegs.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder={t(lang, 'بحث بالاسم، الرقم، الهاتف...', 'Rechercher...')}
                  className="rounded-lg border border-slate-300 ps-8 pe-3 py-1.5 text-xs w-56"
                />
              </div>
              <select
                value={regStatusFilter}
                onChange={(e) => setRegStatusFilter(e.target.value as 'all' | RegistrationStatus)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
              >
                <option value="all">{t(lang, 'جميع الحالات', 'Tous les statuts')}</option>
                <option value="pending">{REG_STATUS_LABELS.pending[lang]}</option>
                <option value="reviewing">{REG_STATUS_LABELS.reviewing[lang]}</option>
                <option value="accepted">{REG_STATUS_LABELS.accepted[lang]}</option>
                <option value="rejected">{REG_STATUS_LABELS.rejected[lang]}</option>
              </select>
            </div>
          </div>
          {filteredRegs.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              {t(lang, 'لا توجد طلبات تسجيل مطابقة حالياً.', 'Aucune inscription correspondante.')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                  <tr>
                    <th className="text-start px-5 py-3">{t(lang, 'رقم الطلب', 'N° Dossier')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'المتكون', 'Apprenant')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'التخصص والدورة', 'Spécialité')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'الدفع والوصل', 'Paiement & reçu')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'الحالة', 'Statut')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'ملاحظة وإجراء الإدارة', 'Note & actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRegs.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#A6780C] tabular-nums whitespace-nowrap">
                        {r.registrationNumber}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-bold text-[#0B1F3A]">{r.studentName}</p>
                        <p className="text-xs text-slate-500 font-mono" dir="ltr">{r.studentPhone}</p>
                      </td>
                      <td className="px-5 py-3">
                        <p className="text-slate-800 font-medium">
                          {lang === 'ar' ? r.specialtyNameAr : r.specialtyNameFr}
                        </p>
                        <p className="text-[11px] text-slate-500">{r.periodRequested}</p>
                      </td>
                      <td className="px-5 py-3 space-y-1.5 text-xs">
                        <p className="font-bold text-[#0B1F3A]">
                          {PAYMENT_METHOD_LABELS[r.paymentMethod]?.[lang] || r.paymentMethod}
                        </p>
                        <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${PAYMENT_STATUS_LABELS[r.paymentStatus]?.cls || 'bg-slate-100 text-slate-700'}`}>
                          {PAYMENT_STATUS_LABELS[r.paymentStatus]?.[lang] || r.paymentStatus}
                        </span>
                        {r.paymentReference && (
                          <p className="font-mono text-[11px] text-slate-500">#{r.paymentReference}</p>
                        )}
                        {r.hasReceipt && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                void downloadProtectedFile(
                                  `/api/admin/registrations/${r.id}/receipt`,
                                  r.paymentReceiptName || `receipt-${r.registrationNumber}`,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#0B1F3A] px-2 py-1 text-[11px] font-bold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-[#F2D982] cursor-pointer"
                            >
                              <Download className="h-3 w-3" />
                              <span>{t(lang, 'تحميل الوصل', 'Reçu')}</span>
                            </button>
                            {r.paymentStatus !== 'paid' && (
                              <button
                                type="button"
                                onClick={() => void handlePaymentAction(r.id, 'paid')}
                                className="rounded-md bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                              >
                                {t(lang, 'تأكيد الدفع', 'Valider')}
                              </button>
                            )}
                            {r.paymentStatus !== 'rejected' && (
                              <button
                                type="button"
                                onClick={() => void handlePaymentAction(r.id, 'rejected')}
                                className="rounded-md bg-rose-700 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                              >
                                {t(lang, 'رفض الوصل', 'Refuser')}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-bold whitespace-nowrap ${REG_STATUS_LABELS[r.status].cls}`}>
                          {REG_STATUS_LABELS[r.status][lang]}
                        </span>
                        {r.adminNotes && (
                          <p className="text-[11px] text-slate-500 mt-1 max-w-[180px] truncate" title={r.adminNotes}>
                            {r.adminNotes}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3 space-y-2">
                        <input
                          type="text"
                          value={regNoteDrafts[r.id] ?? ''}
                          onChange={(e) =>
                            setRegNoteDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                          placeholder={t(lang, 'ملاحظة مخصصة (اختياري)...', 'Note personnalisée...')}
                          className="w-full min-w-[180px] rounded-md border border-slate-200 px-2.5 py-1 text-xs focus:outline-none focus:border-[#D4A017]"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleRegAction(r.id, 'accepted')}
                            className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                          >
                            {t(lang, 'قبول', 'Accepter')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRegAction(r.id, 'reviewing')}
                            className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                          >
                            {t(lang, 'مراجعة', 'Réviser')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRegAction(r.id, 'rejected')}
                            className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                          >
                            {t(lang, 'رفض', 'Refuser')}
                          </button>
                          <button
                            type="button"
                            onClick={() => openMessageForUser(r.studentUserId)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#0B1F3A] bg-white px-2.5 py-1 text-xs font-bold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-[#F2D982] cursor-pointer"
                            title={t(lang, 'مراسلة المتكون', 'Envoyer un message')}
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>{t(lang, 'مراسلة', 'Message')}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* STUDENTS */}
      {tab === 'students' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'سجل المتكونين المسجلين', 'Liste des apprenants')} ({filteredStudents.length})
            </h2>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder={t(lang, 'بحث بالاسم، الرقم، الهاتف...', 'Rechercher...')}
                className="rounded-lg border border-slate-300 ps-8 pe-3 py-1.5 text-xs w-60"
              />
            </div>
          </div>
          {filteredStudents.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              {t(lang, 'لا يوجد متكونون مسجلون حالياً.', 'Aucun apprenant enregistré.')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                  <tr>
                    <th className="text-start px-5 py-3">{t(lang, 'رقم المتكون', 'Matricule')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'الاسم الكامل', 'Nom complet')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'الاتصال', 'Contact')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'العنوان والمستوى', 'Adresse & niveau')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'الحالة', 'Statut')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'تواصل', 'Contact')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredStudents.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#A6780C] tabular-nums">
                        {s.registrationNumber}
                      </td>
                      <td className="px-5 py-3 font-bold text-[#0B1F3A]">
                        {s.firstName} {s.lastName}
                      </td>
                      <td className="px-5 py-3 text-xs">
                        <p className="font-mono text-slate-700" dir="ltr">{s.phone}</p>
                        <p className="text-slate-500" dir="ltr">{s.email}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        <p>{s.address}</p>
                        {s.educationLevel && <p className="text-slate-500 mt-0.5">{s.educationLevel}</p>}
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleUser(s.userId, s.isActive)}
                          className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
                            s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {s.isActive ? t(lang, 'نشط', 'Actif') : t(lang, 'معطل', 'Désactivé')}
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => openMessageForUser(s.userId)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#0B1F3A] bg-white px-2.5 py-1 text-xs font-bold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-[#F2D982] cursor-pointer whitespace-nowrap"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>{t(lang, 'مراسلة', 'Message')}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SPECIALTIES */}
      {tab === 'specialties' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateSpecialty} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#D4A017]" />
              {t(lang, 'إضافة تخصص جديد', 'Ajouter une spécialité')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                dir="ltr"
                placeholder="DS-321"
                value={spCode}
                onChange={(e) => setSpCode(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
              <input
                required
                placeholder={t(lang, 'اسم التخصص بالعربية', 'Nom (AR)')}
                value={spNameAr}
                onChange={(e) => setSpNameAr(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder={t(lang, 'الاسم بالفرنسية', 'Nom (FR)')}
                value={spNameFr}
                onChange={(e) => setSpNameFr(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={spCat}
                onChange={(e) => setSpCat(e.target.value as TrainingType)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {(['ts', 't', 'qualif', 'intensive'] as TrainingType[]).map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABELS[c][lang]}</option>
                ))}
              </select>
              <input
                value={spDomAr}
                onChange={(e) => setSpDomAr(e.target.value)}
                placeholder={t(lang, 'المجال بالعربية', 'Domaine (AR)')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={spDomFr}
                onChange={(e) => setSpDomFr(e.target.value)}
                placeholder={t(lang, 'المجال بالفرنسية', 'Domaine (FR)')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B1F3A] px-5 py-2 text-xs font-bold text-[#F2D982] cursor-pointer"
                >
                  {t(lang, 'حفظ التخصص', 'Ajouter')}
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-[#0B1F3A]">
                {t(lang, 'إدارة التخصصات', 'Catalogue des spécialités')}
              </h3>
              <div className="flex items-center gap-2">
                <input
                  value={specSearch}
                  onChange={(e) => setSpecSearch(e.target.value)}
                  placeholder={t(lang, 'بحث بالاسم أو الرمز...', 'Rechercher...')}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => void loadSpecs(specSearch)}
                  className="rounded-lg bg-[#0B1F3A] p-2 text-[#F2D982] cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                  <tr>
                    <th className="text-start px-5 py-3">{t(lang, 'الرمز', 'Code')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'التخصص', 'Spécialité')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'النوع', 'Type')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'المقاعد / الحالة', 'Places / Statut')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'إجراء', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {specs.map((sp) => (
                    <tr key={sp.id}>
                      <td className="px-5 py-2.5 font-mono text-xs font-bold text-[#A6780C]">{sp.code}</td>
                      <td className="px-5 py-2.5 font-semibold text-[#0B1F3A]">
                        {lang === 'ar' ? sp.nameAr : sp.nameFr}
                      </td>
                      <td className="px-5 py-2.5 text-xs text-slate-600">{CATEGORY_LABELS[sp.category][lang]}</td>
                      <td className="px-5 py-2.5 text-xs">
                        <span className="font-mono font-bold text-[#0B1F3A]">{sp.seatsAvailable}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className={sp.registrationStatus === 'open' ? 'text-emerald-700 font-semibold' : sp.registrationStatus === 'closed' ? 'text-rose-700 font-semibold' : 'text-amber-700 font-semibold'}>
                          {sp.registrationStatus === 'open'
                            ? t(lang, 'مفتوح', 'Ouvert')
                            : sp.registrationStatus === 'closed'
                              ? t(lang, 'مغلق', 'Fermé')
                              : t(lang, 'قريباً', 'Bientôt')}
                        </span>
                      </td>
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSpec({ ...sp })}
                            className="text-[#0B1F3A] hover:text-[#A6780C] cursor-pointer"
                            aria-label={t(lang, 'تعديل', 'Modifier')}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSpecialty(sp.id)}
                            className="text-rose-600 hover:text-rose-800 cursor-pointer"
                            aria-label={t(lang, 'حذف', 'Supprimer')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inline Edit Specialty Modal */}
          {editingSpec && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
              <form
                onSubmit={handleUpdateSpecialty}
                className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl p-6 space-y-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h4 className="text-base font-extrabold text-[#0B1F3A]">
                    {t(lang, 'تعديل التخصص', 'Modifier la spécialité')}{' '}
                    <span className="font-mono text-[#A6780C]">{editingSpec.code}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEditingSpec(null)}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'الاسم بالعربية', 'Nom (AR)')}</span>
                    <input
                      required
                      value={editingSpec.nameAr}
                      onChange={(e) => setEditingSpec({ ...editingSpec, nameAr: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'الاسم بالفرنسية', 'Nom (FR)')}</span>
                    <input
                      required
                      value={editingSpec.nameFr}
                      onChange={(e) => setEditingSpec({ ...editingSpec, nameFr: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'المجال بالعربية', 'Domaine (AR)')}</span>
                    <input
                      required
                      value={editingSpec.domainAr}
                      onChange={(e) => setEditingSpec({ ...editingSpec, domainAr: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'المجال بالفرنسية', 'Domaine (FR)')}</span>
                    <input
                      required
                      value={editingSpec.domainFr}
                      onChange={(e) => setEditingSpec({ ...editingSpec, domainFr: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'نوع التكوين', 'Catégorie')}</span>
                    <select
                      value={editingSpec.category}
                      onChange={(e) =>
                        setEditingSpec({ ...editingSpec, category: e.target.value as TrainingType })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    >
                      {(['ts', 't', 'qualif', 'intensive'] as TrainingType[]).map((c) => (
                        <option key={c} value={c}>{CATEGORY_LABELS[c][lang]}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'المدة', 'Durée')}</span>
                    <input
                      required
                      value={editingSpec.duration}
                      onChange={(e) => setEditingSpec({ ...editingSpec, duration: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'المقاعد المتاحة', 'Places disponibles')}</span>
                    <input
                      required
                      type="number"
                      min={0}
                      max={500}
                      value={editingSpec.seatsAvailable}
                      onChange={(e) =>
                        setEditingSpec({ ...editingSpec, seatsAvailable: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t(lang, 'حالة التسجيل', 'Statut')}</span>
                    <select
                      value={editingSpec.registrationStatus}
                      onChange={(e) =>
                        setEditingSpec({
                          ...editingSpec,
                          registrationStatus: e.target.value as SpecialtyStatus,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    >
                      <option value="open">{t(lang, 'مفتوح', 'Ouvert')}</option>
                      <option value="upcoming">{t(lang, 'قريباً', 'Bientôt')}</option>
                      <option value="closed">{t(lang, 'مغلق', 'Fermé')}</option>
                    </select>
                  </label>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingSpec(null)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    {t(lang, 'إلغاء', 'Annuler')}
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#D4A017] px-5 py-2 text-xs font-extrabold text-[#0B1F3A] cursor-pointer"
                  >
                    {t(lang, 'حفظ التعديلات', 'Enregistrer')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TEACHERS */}
      {tab === 'teachers' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateTeacher} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'إنشاء حساب أستاذ / مكون جديد (صلاحية المسؤول فقط)', 'Créer un compte formateur')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input required placeholder={t(lang, 'الاسم', 'Prénom')} value={tFirst} onChange={(e) => setTFirst(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input required placeholder={t(lang, 'اللقب', 'Nom')} value={tLast} onChange={(e) => setTLast(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input required dir="ltr" placeholder="06xxxxxxxx" value={tPhone} onChange={(e) => setTPhone(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              <input required type="email" dir="ltr" placeholder="prof@email.com" value={tEmail} onChange={(e) => setTEmail(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input required dir="ltr" placeholder="username" value={tUser} onChange={(e) => setTUser(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              <input required type="password" dir="ltr" minLength={6} placeholder={t(lang, 'كلمة المرور', 'Mot de passe')} value={tPass} onChange={(e) => setTPass(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input required placeholder={t(lang, 'التخصص / المادة', 'Spécialisation')} value={tSpec} onChange={(e) => setTSpec(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button type="submit" className="rounded-lg bg-[#D4A017] px-4 py-2 text-xs font-extrabold text-[#0B1F3A] cursor-pointer">
                {t(lang, 'إنشاء الحساب', 'Créer')}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-extrabold text-[#0B1F3A]">
                {t(lang, 'قائمة الأساتذة المعتمدين', 'Formateurs')} ({teachers.length})
              </h3>
            </div>
            {teachers.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                {t(lang, 'لا يوجد أساتذة مضافون حالياً.', 'Aucun formateur ajouté.')}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                    <tr>
                      <th className="text-start px-5 py-3">{t(lang, 'الرمز', 'Code')}</th>
                      <th className="text-start px-5 py-3">{t(lang, 'الاسم', 'Nom')}</th>
                      <th className="text-start px-5 py-3">{t(lang, 'التخصص والاتصال', 'Spécialisation')}</th>
                      <th className="text-start px-5 py-3">{t(lang, 'الصلاحيات', 'Permissions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {teachers.map((te) => (
                      <tr key={te.id}>
                        <td className="px-5 py-3 font-mono text-xs font-bold text-[#A6780C]">{te.employeeCode}</td>
                        <td className="px-5 py-3 font-bold text-[#0B1F3A]">{te.firstName} {te.lastName}</td>
                        <td className="px-5 py-3 text-xs">
                          <p className="text-slate-700 font-semibold">{te.specialization}</p>
                          <p className="text-slate-500" dir="ltr">{te.email}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-2">
                            {TEACHER_PERMISSIONS.map((perm) => {
                              const checked = Boolean(te.permissions?.includes(perm.key));
                              return (
                                <label
                                  key={perm.key}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => void handleToggleTeacherPermission(te, perm.key)}
                                  />
                                  <span>{lang === 'ar' ? perm.ar : perm.fr}</span>
                                </label>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'إدارة جميع الحسابات', 'Gestion des utilisateurs')} ({usersList.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                <tr>
                  <th className="text-start px-5 py-3">{t(lang, 'المستخدم', 'Nom')}</th>
                  <th className="text-start px-5 py-3">{t(lang, 'البريد', 'Email')}</th>
                  <th className="text-start px-5 py-3">{t(lang, 'الدور', 'Rôle')}</th>
                  <th className="text-start px-5 py-3">{t(lang, 'الحالة', 'Statut')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-bold text-[#0B1F3A]">{u.fullName}</td>
                    <td className="px-5 py-3 text-xs" dir="ltr">{u.email}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#A6780C]">{ROLE_LABELS[u.role][lang]}</td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        disabled={u.id === user?.id}
                        onClick={() => void handleToggleUser(u.id, u.isActive)}
                        className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                          u.id === user?.id
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : u.isActive
                              ? 'bg-emerald-50 text-emerald-700 cursor-pointer'
                              : 'bg-rose-50 text-rose-700 cursor-pointer'
                        }`}
                      >
                        {u.id === user?.id
                          ? t(lang, 'حسابك الحالي', 'Votre compte')
                          : u.isActive
                            ? t(lang, 'نشط', 'Actif')
                            : t(lang, 'معطل', 'Désactivé')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SESSIONS */}
      {tab === 'sessions' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateSession} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'فتح دورة تكوينية وإسناد أستاذ', 'Créer une session de formation')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select required value={seSpecId} onChange={(e) => setSeSpecId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {(sessionSpecOptions.length > 0 ? sessionSpecOptions : specs).map((s) => (
                  <option key={s.id} value={s.id}>{s.code} - {lang === 'ar' ? s.nameAr : s.nameFr}</option>
                ))}
              </select>
              <select value={seTeacherId} onChange={(e) => setSeTeacherId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="">{t(lang, 'بدون أستاذ حالياً', 'Sans formateur')}</option>
                {teachers.map((te) => (
                  <option key={te.id} value={te.id}>{te.firstName} {te.lastName}</option>
                ))}
              </select>
              <input required placeholder={t(lang, 'عنوان الدورة (عربي)', 'Titre (AR)')} value={seTitleAr} onChange={(e) => setSeTitleAr(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input placeholder={t(lang, 'عنوان الدورة (فرنسي)', 'Titre (FR)')} value={seTitleFr} onChange={(e) => setSeTitleFr(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="date" value={seStart} onChange={(e) => setSeStart(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              <input type="date" value={seEnd} onChange={(e) => setSeEnd(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
              <input placeholder={t(lang, 'التوقيت', 'Horaire')} value={seSchedule} onChange={(e) => setSeSchedule(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input placeholder={t(lang, 'القاعة', 'Salle')} value={seRoom} onChange={(e) => setSeRoom(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end">
              <button type="submit" className="rounded-lg bg-[#0B1F3A] px-5 py-2 text-xs font-bold text-[#F2D982] cursor-pointer">
                {t(lang, 'إضافة الدورة', 'Créer la session')}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {sessions.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                {t(lang, 'لا توجد دورات مسجلة بعد.', 'Aucune session enregistrée.')}
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {sessions.map((s) => (
                  <div key={s.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-[#0B1F3A]">{lang === 'ar' ? s.titleAr : s.titleFr}</p>
                      <p className="text-xs text-slate-600">
                        {s.scheduleInfo} · {s.room} · <span className="font-mono tabular-nums text-[#A6780C] font-bold">{s.startDate}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={s.teacherId ? String(s.teacherId) : ''}
                        onChange={(e) =>
                          void handleUpdateSession(s.id, {
                            teacherId: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        aria-label={t(lang, 'تعيين أستاذ', 'Assigner un formateur')}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="">{t(lang, 'بدون أستاذ', 'Sans formateur')}</option>
                        {teachers.map((te) => (
                          <option key={te.id} value={te.id}>
                            {te.firstName} {te.lastName}
                          </option>
                        ))}
                      </select>
                      <select
                        value={s.status}
                        onChange={(e) =>
                          void handleUpdateSession(s.id, {
                            status: e.target.value as SessionItem['status'],
                          })
                        }
                        aria-label={t(lang, 'حالة الدورة', 'Statut de session')}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="open">{t(lang, 'مفتوحة', 'Ouverte')}</option>
                        <option value="ongoing">{t(lang, 'جارية', 'En cours')}</option>
                        <option value="upcoming">{t(lang, 'قادمة', 'À venir')}</option>
                        <option value="completed">{t(lang, 'منتهية', 'Terminée')}</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ANNOUNCEMENTS */}
      {tab === 'announcements' && (
        <div className="space-y-6">
          <form onSubmit={handlePublishAnnouncement} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'نشر إعلان رسمي جديد (مع إرسال إشعارات لجميع المستخدمين)', 'Publier une annonce officielle')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder={t(lang, 'العنوان بالعربية *', 'Titre (AR) *')} value={annTitleAr} onChange={(e) => setAnnTitleAr(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input placeholder={t(lang, 'العنوان بالفرنسية', 'Titre (FR)')} value={annTitleFr} onChange={(e) => setAnnTitleFr(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <textarea required rows={3} placeholder={t(lang, 'نص الإعلان بالعربية *', 'Contenu (AR) *')} value={annBodyAr} onChange={(e) => setAnnBodyAr(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <textarea rows={3} placeholder={t(lang, 'نص الإعلان بالفرنسية', 'Contenu (FR)')} value={annBodyFr} onChange={(e) => setAnnBodyFr(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} />
                {t(lang, 'تثبيت في أعلى الإعلانات', 'Épingler en tête')}
              </label>
              <button type="submit" className="rounded-lg bg-[#D4A017] px-5 py-2 text-xs font-extrabold text-[#0B1F3A] cursor-pointer">
                {t(lang, 'نشر الإعلان', 'Publier')}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {announcements.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                {t(lang, 'لا توجد إعلانات منشورة بعد.', 'Aucune annonce publiée.')}
              </div>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="bg-white rounded-xl border border-slate-200 p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#A6780C] font-bold">{formatDate(a.createdAt, lang)}</p>
                    <h4 className="text-sm font-extrabold text-[#0B1F3A]">{lang === 'ar' ? a.titleAr : a.titleFr}</h4>
                    <p className="text-sm text-slate-600">{lang === 'ar' ? a.bodyAr : a.bodyFr}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiFetch(`/api/admin/announcements/${a.id}`, { method: 'DELETE' }, true);
                        notify(t(lang, 'تم حذف الإعلان', 'Annonce supprimée'), 'info');
                        await loadTabData();
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Delete failed', 'error');
                      }
                    }}
                    className="text-rose-600 hover:text-rose-800 cursor-pointer"
                    aria-label={t(lang, 'حذف', 'Supprimer')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ATTENDANCE OVERVIEW */}
      {tab === 'attendance' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'سجل الحضور والغياب العام', 'Suivi global des présences')}
            </h2>
          </div>
          {attendanceLogs.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              {t(lang, 'لا توجد سجلات حضور مسجلة بعد.', 'Aucun enregistrement.')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                  <tr>
                    <th className="text-start px-5 py-3">{t(lang, 'التاريخ', 'Date')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'المتكون', 'Apprenant')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'الدورة', 'Session')}</th>
                    <th className="text-start px-5 py-3">{t(lang, 'الحالة', 'Statut')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {attendanceLogs.map((a) => {
                    const meta = ATTENDANCE_LABELS[a.status];
                    return (
                      <tr key={a.id}>
                        <td className="px-5 py-3 font-mono tabular-nums">{a.date}</td>
                        <td className="px-5 py-3 font-bold text-[#0B1F3A]">{a.studentName}</td>
                        <td className="px-5 py-3 text-slate-600">{lang === 'ar' ? a.sessionTitleAr : a.sessionTitleFr}</td>
                        <td className="px-5 py-3">
                          <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${meta?.cls || 'bg-slate-100 text-slate-700'}`}>
                            {meta ? (lang === 'ar' ? meta.ar : meta.fr) : a.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'docs' && <DocumentsPanel canUpload />}
      {tab === 'messages' && (
        <CommunicationPanel
          initialRecipientId={messageTargetUserId}
          onInitialRecipientConsumed={() => setMessageTargetUserId(null)}
        />
      )}

      {/* LOGS & BACKUP */}
      {tab === 'logs' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-[#0B1F3A]">
                {t(lang, 'النسخ الاحتياطي الكامل لقاعدة البيانات', 'Sauvegarde complète de la base')}
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                {t(
                  lang,
                  'تحميل نسخة JSON شاملة لجميع التخصصات، المتكونين، الأساتذة، التسجيلات، الحضور، والتقييمات (بدون كلمات المرور).',
                  'Téléchargez un export JSON complet des données (hors mots de passe).',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void downloadProtectedFile(
                  '/api/admin/backup',
                  `doctors-school-backup-${new Date().toISOString().slice(0, 10)}.json`,
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-bold text-[#F2D982] cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{t(lang, 'تحميل النسخة الاحتياطية', 'Télécharger le backup')}</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-extrabold text-[#0B1F3A]">
                {t(lang, 'سجل العمليات الإدارية (Audit Logs)', 'Journal des opérations')}
              </h3>
            </div>
            <div className="divide-y divide-slate-200 text-sm">
              {(dash?.recentLogs || []).map((l) => (
                <div key={l.id} className="px-6 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#A6780C]">{l.action}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="font-semibold text-[#0B1F3A]">{l.adminName}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-slate-600">{l.details || l.targetType}</span>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">{formatDate(l.createdAt, lang)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
};
