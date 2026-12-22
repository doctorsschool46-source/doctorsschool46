import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  MessageSquare,
  Upload,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import {
  CATEGORY_LABELS,
  OFFICIAL_CCP_INFO,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  REG_STATUS_LABELS,
  formatBytes,
  formatDate,
  t,
} from '../lib/i18n';
import { PortalShell, type PortalTab } from './PortalShell';
import { CommunicationPanel } from './CommunicationPanel';
import type {
  DocumentItem,
  PaymentMethod,
  PaymentStatus,
  RegistrationStatus,
  StudentProfile,
  TrainingType,
} from '../types/app';

interface StudentOverview {
  profile: StudentProfile | null;
  registrations: Array<{
    id: number;
    registrationNumber: string;
    trainingType: TrainingType;
    periodRequested: string;
    status: RegistrationStatus;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    paymentReference: string | null;
    paymentReceiptName: string | null;
    hasReceipt: boolean;
    adminNotes: string | null;
    submittedAt: string;
    specialtyNameAr: string;
    specialtyNameFr: string;
    duration: string;
    startDate: string;
  }>;
  sessions: Array<{
    id: number;
    titleAr: string;
    titleFr: string;
    periodLabelAr: string;
    periodLabelFr: string;
    startDate: string;
    endDate: string;
    scheduleInfo: string;
    room: string;
    status: string;
  }>;
  attendance: Array<{
    id: number;
    date: string;
    status: 'present' | 'absent' | 'late' | 'excused';
    notes: string | null;
    sessionTitleAr: string;
    sessionTitleFr: string;
  }>;
  evaluations: Array<{
    id: number;
    title: string;
    score: number;
    maxScore: number;
    remarks: string | null;
    evaluatedAt: string;
    specialtyNameAr: string;
    specialtyNameFr: string;
  }>;
  documents: DocumentItem[];
}

export const StudentDashboard: React.FC = () => {
  const { lang, navigate, notify } = useApp();
  const [tab, setTab] = useState('profile');
  const [data, setData] = useState<StudentOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingRegId, setUploadingRegId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<StudentOverview>('/api/student/overview', {}, true);
      setData(res);
    } catch (err) {
      console.error('Student overview error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUploadReceipt = (regId: number, file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
      notify(t(lang, 'يرجى اختيار صورة (JPG/PNG/WEBP) أو ملف PDF فقط.', 'Format image ou PDF requis.'), 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify(t(lang, 'حجم الملف يتجاوز 2 ميغابايت.', 'Taille maximale : 2 Mo.'), 'error');
      return;
    }
    setUploadingRegId(regId);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] || '' : result;
        await apiFetch(
          `/api/student/registrations/${regId}/receipt`,
          {
            method: 'POST',
            body: JSON.stringify({
              paymentMethod: 'baridimob',
              receiptFile: {
                fileName: file.name,
                mimeType: file.type,
                contentBase64: base64,
              },
            }),
          },
          true,
        );
        notify(t(lang, 'تم رفع وصل الدفع وإشعار الإدارة بنجاح', 'Reçu envoyé avec succès'), 'success');
        await loadData();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Upload failed', 'error');
      } finally {
        setUploadingRegId(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const tabs: PortalTab[] = [
    { key: 'profile', label: t(lang, 'ملفي والتسجيل', 'Profil & dossier'), icon: <User className="h-4 w-4" /> },
    { key: 'schedule', label: t(lang, 'رزنامة التكوين', 'Calendrier'), icon: <Calendar className="h-4 w-4" /> },
    { key: 'docs', label: t(lang, 'الدروس والوثائق', 'Cours & documents'), icon: <FileText className="h-4 w-4" /> },
    { key: 'attendance', label: t(lang, 'الحضور والغياب', 'Présences'), icon: <CheckCircle2 className="h-4 w-4" /> },
    { key: 'grades', label: t(lang, 'النتائج والتقييمات', 'Notes'), icon: <Award className="h-4 w-4" /> },
    { key: 'messages', label: t(lang, 'المراسلات والإشعارات', 'Messages'), icon: <MessageSquare className="h-4 w-4" /> },
  ];

  const attendanceLabel: Record<string, { ar: string; fr: string; cls: string }> = {
    present: { ar: 'حاضر', fr: 'Présent', cls: 'text-emerald-700' },
    absent: { ar: 'غائب', fr: 'Absent', cls: 'text-rose-700' },
    late: { ar: 'متأخر', fr: 'Retard', cls: 'text-amber-700' },
    excused: { ar: 'مبرر', fr: 'Excusé', cls: 'text-blue-700' },
  };

  const totalAtt = data?.attendance.length ?? 0;
  const presentCount =
    data?.attendance.filter((a) => a.status === 'present' || a.status === 'late').length ?? 0;
  const attendanceRate = totalAtt > 0 ? Math.round((presentCount / totalAtt) * 100) : 100;

  return (
    <PortalShell
      title={t(lang, 'فضاء المتكون – ESPACE APPRENANT', 'ESPACE APPRENANT')}
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
    >
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {t(lang, 'جاري تحميل بيانات حسابك...', 'Chargement de votre espace...')}
        </div>
      ) : !data?.profile ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-4">
          <h2 className="text-lg font-extrabold text-[#0B1F3A]">
            {t(lang, 'لم يتم العثور على طلب تسجيل مرتبط بحسابك بعد', 'Aucun dossier lié à ce compte')}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {t(
              lang,
              'يمكنك تقديم طلب تسجيل إلكتروني في التخصص الذي يناسبك باستخدام نفس البريد الإلكتروني.',
              'Déposez une demande en ligne avec cette même adresse email.',
            )}
          </p>
          <button
            type="button"
            onClick={() => navigate('register')}
            className="rounded-lg bg-[#D4A017] px-6 py-2.5 text-sm font-extrabold text-[#0B1F3A] cursor-pointer"
          >
            {t(lang, 'التسجيل الإلكتروني الآن', "S'inscrire maintenant")}
          </button>
        </div>
      ) : (
        <>
          {tab === 'profile' && (
            <div className="space-y-6">
              {/* Summary row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">{t(lang, 'رقم المتكون', 'Matricule')}</p>
                  <p className="text-lg font-mono font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
                    {data.profile.registrationNumber}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">{t(lang, 'طلبات التسجيل', 'Inscriptions')}</p>
                  <p className="text-2xl font-mono font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
                    {data.registrations.length}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">{t(lang, 'نسبة الحضور', 'Assiduité')}</p>
                  <p className="text-2xl font-mono font-extrabold text-emerald-700 mt-1 tabular-nums">
                    {attendanceRate}%
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="text-xs text-slate-500">{t(lang, 'التقييمات', 'Évaluations')}</p>
                  <p className="text-2xl font-mono font-extrabold text-[#A6780C] mt-1 tabular-nums">
                    {data.evaluations.length}
                  </p>
                </div>
              </div>

              {/* Personal info */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'المعلومات الشخصية', 'Informations personnelles')}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">{t(lang, 'الاسم واللقب', 'Nom complet')}</span>
                    <span className="font-bold text-[#0B1F3A]">
                      {data.profile.firstName} {data.profile.lastName}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">{t(lang, 'رقم الهاتف', 'Téléphone')}</span>
                    <span className="font-mono font-bold text-[#0B1F3A] tabular-nums" dir="ltr">
                      {data.profile.phone}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">{t(lang, 'البريد الإلكتروني', 'Email')}</span>
                    <span className="font-bold text-[#0B1F3A]" dir="ltr">{data.profile.email}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-xs text-slate-500 block">{t(lang, 'العنوان', 'Adresse')}</span>
                    <span className="font-bold text-[#0B1F3A]">{data.profile.address}</span>
                  </div>
                </div>
              </div>

              {/* Registrations */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#0B1F3A]">
                    {t(lang, 'التخصصات وحالة التسجيل', 'Spécialités et statut du dossier')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    className="rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-bold text-[#F2D982] cursor-pointer"
                  >
                    {t(lang, 'تسجيل جديد', 'Nouvelle demande')}
                  </button>
                </div>
                <div className="divide-y divide-slate-200">
                  {data.registrations.map((r) => (
                    <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500 flex items-center gap-2">
                          <span className="font-mono font-bold text-[#A6780C]">{r.registrationNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lang === 'ar' ? CATEGORY_LABELS[r.trainingType].ar : CATEGORY_LABELS[r.trainingType].fr}</span>
                        </div>
                        <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                          {lang === 'ar' ? r.specialtyNameAr : r.specialtyNameFr}
                        </h3>
                        <p className="text-xs text-slate-600">{r.periodRequested}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                          <span className="font-semibold text-[#0B1F3A]">
                            {PAYMENT_METHOD_LABELS[r.paymentMethod]?.[lang] || r.paymentMethod}
                          </span>
                          <span className={`rounded-md px-2 py-0.5 font-bold ${PAYMENT_STATUS_LABELS[r.paymentStatus]?.cls || 'bg-slate-100 text-slate-700'}`}>
                            {PAYMENT_STATUS_LABELS[r.paymentStatus]?.[lang] || r.paymentStatus}
                          </span>
                          {r.hasReceipt && (
                            <button
                              type="button"
                              onClick={() =>
                                void downloadProtectedFile(
                                  `/api/student/registrations/${r.id}/receipt`,
                                  r.paymentReceiptName || `receipt-${r.registrationNumber}`,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A] hover:border-[#0B1F3A] cursor-pointer"
                            >
                              <Download className="h-3 w-3" />
                              <span>{t(lang, 'تحميل الوصل', 'Télécharger le reçu')}</span>
                            </button>
                          )}
                          {r.paymentStatus !== 'paid' && (
                            <label className="inline-flex items-center gap-1 rounded-md bg-[#D4A017] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B1F3A] hover:bg-[#E9C144] cursor-pointer">
                              <Upload className="h-3 w-3" />
                              <span>
                                {uploadingRegId === r.id
                                  ? t(lang, 'جاري الرفع...', 'Envoi...')
                                  : t(lang, `رفع وصل BaridiMob (${OFFICIAL_CCP_INFO.account})`, 'Envoyer reçu BaridiMob')}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                className="sr-only"
                                disabled={uploadingRegId === r.id}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadReceipt(r.id, f);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          )}
                        </div>
                        {r.paymentStatus !== 'paid' && (
                          <div className="mt-1.5 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-[#0B1F3A] flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="font-bold">{t(lang, 'بيانات الدفع الإلكتروني:', 'Paiement :')}</span>
                            <span className="font-mono font-bold" dir="ltr">RIP: {OFFICIAL_CCP_INFO.rip}</span>
                            <span className="font-mono" dir="ltr">CCP: {OFFICIAL_CCP_INFO.account} / Clé: {OFFICIAL_CCP_INFO.key}</span>
                            <span className="font-semibold" dir="ltr">{OFFICIAL_CCP_INFO.ownerName}</span>
                            <span className="font-mono" dir="ltr">{OFFICIAL_CCP_INFO.phone}</span>
                          </div>
                        )}
                        {r.adminNotes && (
                          <p className="text-xs text-[#0B1F3A] bg-[#F4F6F9] rounded-md px-3 py-1.5 mt-1">
                            {t(lang, 'ملاحظة الإدارة:', 'Note :')} {r.adminNotes}
                          </p>
                        )}
                      </div>
                      <span className={`rounded-md px-3 py-1 text-xs font-bold self-start sm:self-center ${REG_STATUS_LABELS[r.status].cls}`}>
                        {lang === 'ar' ? REG_STATUS_LABELS[r.status].ar : REG_STATUS_LABELS[r.status].fr}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'schedule' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'رزنامة التكوين والدورات', 'Calendrier de formation')}
                </h2>
              </div>
              {data.sessions.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  {t(lang, 'لا توجد حصص مبرمجة حالياً لتخصصك.', 'Aucune session programmée.')}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {data.sessions.map((s) => (
                    <div key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                          {lang === 'ar' ? s.titleAr : s.titleFr}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {s.scheduleInfo} · {s.room}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#A6780C] font-bold">
                        {s.startDate} → {s.endDate}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'docs' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'الدروس والوثائق المتاحة للتحميل', 'Cours et documents téléchargeables')}
                </h2>
              </div>
              {data.documents.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  {t(lang, 'لم يتم نشر دروس بعد.', 'Aucun document publié.')}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {data.documents.map((d) => (
                    <div key={d.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3A]">
                          {lang === 'ar' ? d.titleAr : d.titleFr}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatBytes(d.fileSize)} · {formatDate(d.createdAt, lang)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void downloadProtectedFile(`/api/shared/documents/${d.id}/download`, d.fileName)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-bold text-[#F2D982] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{t(lang, 'تحميل', 'Télécharger')}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'attendance' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'سجل الحضور والغياب', 'Historique des présences')}
                </h2>
              </div>
              {data.attendance.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  {t(lang, 'لا توجد تسجيلات حضور بعد.', 'Aucun enregistrement de présence.')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                      <tr>
                        <th className="text-start px-5 py-3">{t(lang, 'التاريخ', 'Date')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'الحصة', 'Session')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'الحالة', 'Statut')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'ملاحظة', 'Note')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.attendance.map((a) => (
                        <tr key={a.id}>
                          <td className="px-5 py-3 font-mono tabular-nums">{a.date}</td>
                          <td className="px-5 py-3 font-semibold text-[#0B1F3A]">
                            {lang === 'ar' ? a.sessionTitleAr : a.sessionTitleFr}
                          </td>
                          <td className={`px-5 py-3 font-bold ${attendanceLabel[a.status].cls}`}>
                            {lang === 'ar' ? attendanceLabel[a.status].ar : attendanceLabel[a.status].fr}
                          </td>
                          <td className="px-5 py-3 text-slate-600">{a.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'grades' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'النتائج والتقييمات البيداغوجية', 'Résultats et évaluations')}
                </h2>
              </div>
              {data.evaluations.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  {t(lang, 'لا توجد تقييمات مسجلة حالياً.', 'Aucune note publiée.')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                      <tr>
                        <th className="text-start px-5 py-3">{t(lang, 'التقييم', 'Évaluation')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'التخصص', 'Spécialité')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'العلامة', 'Note')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'ملاحظة الأستاذ', 'Observation')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.evaluations.map((ev) => (
                        <tr key={ev.id}>
                          <td className="px-5 py-3 font-bold text-[#0B1F3A]">{ev.title}</td>
                          <td className="px-5 py-3 text-slate-600">
                            {lang === 'ar' ? ev.specialtyNameAr : ev.specialtyNameFr}
                          </td>
                          <td className="px-5 py-3 font-mono font-extrabold text-[#A6780C] tabular-nums">
                            {ev.score} / {ev.maxScore}
                          </td>
                          <td className="px-5 py-3 text-slate-600">{ev.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'messages' && <CommunicationPanel />}
        </>
      )}
    </PortalShell>
  );
};
