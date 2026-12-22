import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckSquare,
  FileText,
  MessageSquare,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { formatDate, t } from '../lib/i18n';
import { PortalShell, type PortalTab } from './PortalShell';
import { DocumentsPanel } from './DocumentsPanel';
import { CommunicationPanel } from './CommunicationPanel';
import type { SessionItem, TeacherProfile } from '../types/app';

interface EnrolledStudent {
  id: number;
  userId: number;
  registrationNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  specialtyId: number;
  specialtyNameAr: string;
  specialtyNameFr: string;
  registrationStatus: string;
}

interface EvaluationRow {
  id: number;
  title: string;
  score: number;
  maxScore: number;
  remarks: string | null;
  evaluatedAt: string;
  studentName: string;
  registrationNumber: string;
  specialtyNameAr: string;
  specialtyNameFr: string;
}

export const TeacherDashboard: React.FC = () => {
  const { lang, notify } = useApp();
  const [tab, setTab] = useState('sessions');
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Attendance form state
  const [attSessionId, setAttSessionId] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attStatuses, setAttStatuses] = useState<Record<number, 'present' | 'absent' | 'late' | 'excused'>>({});
  const [savingAtt, setSavingAtt] = useState(false);

  // Evaluation form state
  const [evalStudentId, setEvalStudentId] = useState('');
  const [evalTitle, setEvalTitle] = useState('');
  const [evalScore, setEvalScore] = useState('15');
  const [evalMaxScore, setEvalMaxScore] = useState('20');
  const [evalRemarks, setEvalRemarks] = useState('');
  const [savingEval, setSavingEval] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, ev] = await Promise.all([
        apiFetch<{
          teacher: TeacherProfile | null;
          sessions: SessionItem[];
          students: EnrolledStudent[];
        }>('/api/teacher/overview', {}, true),
        apiFetch<{ items: EvaluationRow[] }>('/api/teacher/evaluations', {}, true),
      ]);
      setTeacher(ov.teacher);
      setSessions(ov.sessions);
      setStudents(ov.students);
      setEvaluations(ev.items);

      if (ov.sessions.length > 0 && !attSessionId) {
        setAttSessionId(String(ov.sessions[0].id));
      }
      if (ov.students.length > 0 && !evalStudentId) {
        setEvalStudentId(String(ov.students[0].id));
      }
      const initialStatuses: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
      for (const s of ov.students) {
        initialStatuses[s.id] = 'present';
      }
      setAttStatuses(initialStatuses);
    } catch (err) {
      console.error('Teacher load error:', err);
    } finally {
      setLoading(false);
    }
  }, [attSessionId, evalStudentId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveAttendance = async () => {
    if (!attSessionId || students.length === 0) return;
    setSavingAtt(true);
    try {
      const records = students.map((s) => ({
        studentId: s.id,
        status: attStatuses[s.id] || 'present',
      }));
      await apiFetch(
        '/api/teacher/attendance',
        {
          method: 'POST',
          body: JSON.stringify({
            sessionId: Number(attSessionId),
            date: attDate,
            records,
          }),
        },
        true,
      );
      notify(t(lang, 'تم تسجيل الحضور والغياب بنجاح', 'Présences enregistrées'), 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save attendance', 'error');
    } finally {
      setSavingAtt(false);
    }
  };

  const handleSaveEval = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => String(s.id) === evalStudentId);
    if (!stu) return;
    setSavingEval(true);
    try {
      await apiFetch(
        '/api/teacher/evaluations',
        {
          method: 'POST',
          body: JSON.stringify({
            studentId: stu.id,
            specialtyId: stu.specialtyId,
            title: evalTitle,
            score: Number(evalScore),
            maxScore: Number(evalMaxScore),
            remarks: evalRemarks || undefined,
          }),
        },
        true,
      );
      setEvalTitle('');
      setEvalRemarks('');
      notify(t(lang, 'تم حفظ التقييم وإشعار المتكون', 'Évaluation enregistrée'), 'success');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save evaluation', 'error');
    } finally {
      setSavingEval(false);
    }
  };

  const tabs: PortalTab[] = [
    { key: 'sessions', label: t(lang, 'التكوينات المسندة', 'Sessions'), icon: <Calendar className="h-4 w-4" /> },
    { key: 'students', label: t(lang, 'قائمة المتكونين', 'Apprenants'), icon: <Users className="h-4 w-4" /> },
    { key: 'attendance', label: t(lang, 'الحضور والغياب', 'Présences'), icon: <CheckSquare className="h-4 w-4" /> },
    { key: 'evaluations', label: t(lang, 'التقييمات والنتائج', 'Évaluations'), icon: <Award className="h-4 w-4" /> },
    { key: 'docs', label: t(lang, 'نشر الدروس والوثائق', 'Documents'), icon: <FileText className="h-4 w-4" /> },
    { key: 'messages', label: t(lang, 'المراسلات والإشعارات', 'Messages'), icon: <MessageSquare className="h-4 w-4" /> },
  ];

  return (
    <PortalShell
      title={t(lang, 'فضاء الأستاذ – ESPACE FORMATEUR', 'ESPACE FORMATEUR')}
      tabs={tabs}
      activeTab={tab}
      onTabChange={setTab}
    >
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {t(lang, 'جاري تحميل بيانات الأستاذ...', 'Chargement...')}
        </div>
      ) : (
        <>
          {teacher && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {teacher.employeeCode} · {teacher.specialization}
                </p>
                <p className="text-base font-extrabold text-[#0B1F3A]">
                  {teacher.firstName} {teacher.lastName}
                </p>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'الدورات', 'Sessions')}</span>
                  <span className="font-mono font-extrabold text-[#0B1F3A] tabular-nums">{sessions.length}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">{t(lang, 'المتكونون', 'Apprenants')}</span>
                  <span className="font-mono font-extrabold text-[#A6780C] tabular-nums">{students.length}</span>
                </div>
              </div>
            </div>
          )}

          {tab === 'sessions' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'التكوينات المسندة والرزنامة', 'Formations assignées')}
                </h2>
              </div>
              {sessions.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  {t(
                    lang,
                    'لم يتم إسناد دورات تكوينية بعد. يمكن للمسؤول إسناد الدورات من لوحة الإدارة.',
                    "Aucune session assignée pour le moment.",
                  )}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {sessions.map((s) => (
                    <div key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                          {lang === 'ar' ? s.titleAr : s.titleFr}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {lang === 'ar' ? s.specialtyNameAr : s.specialtyNameFr} · {s.scheduleInfo} · {s.room}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums font-bold text-[#A6780C]">
                        {s.startDate} → {s.endDate}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'students' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'قائمة المتكونين المسجلين', 'Liste des apprenants')} ({students.length})
                </h2>
              </div>
              {students.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  {t(lang, 'لا يوجد متكونون مرتبطون بدوراتك حالياً.', 'Aucun apprenant inscrit.')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                      <tr>
                        <th className="text-start px-5 py-3">{t(lang, 'الرقم', 'Matricule')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'المتكون', 'Apprenant')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'التخصص', 'Spécialité')}</th>
                        <th className="text-start px-5 py-3">{t(lang, 'الهاتف', 'Téléphone')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {students.map((s) => (
                        <tr key={s.id}>
                          <td className="px-5 py-3 font-mono text-xs tabular-nums font-bold text-[#A6780C]">
                            {s.registrationNumber}
                          </td>
                          <td className="px-5 py-3 font-bold text-[#0B1F3A]">
                            {s.firstName} {s.lastName}
                          </td>
                          <td className="px-5 py-3 text-slate-600">
                            {lang === 'ar' ? s.specialtyNameAr : s.specialtyNameFr}
                          </td>
                          <td className="px-5 py-3 font-mono tabular-nums" dir="ltr">{s.phone}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'attendance' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                  <label className="space-y-1 text-sm">
                    <span className="font-semibold text-slate-700">{t(lang, 'الدورة', 'Session')}</span>
                    <select
                      value={attSessionId}
                      onChange={(e) => setAttSessionId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    >
                      {sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {lang === 'ar' ? s.titleAr : s.titleFr}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-semibold text-slate-700">{t(lang, 'التاريخ', 'Date')}</span>
                    <input
                      type="date"
                      value={attDate}
                      onChange={(e) => setAttDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  disabled={savingAtt || students.length === 0 || !attSessionId}
                  onClick={() => void handleSaveAttendance()}
                  className="rounded-lg bg-[#D4A017] px-5 py-2.5 text-xs font-extrabold text-[#0B1F3A] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {savingAtt ? t(lang, 'جاري الحفظ...', 'Enregistrement...') : t(lang, 'حفظ الحضور', 'Enregistrer')}
                </button>
              </div>

              {students.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-6">
                  {t(lang, 'لا يوجد متكونون لتسجيل حضورهم.', 'Aucun apprenant à pointer.')}
                </p>
              ) : (
                <div className="divide-y divide-slate-200 border-t border-slate-200">
                  {students.map((s) => (
                    <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3A]">
                          {s.firstName} {s.lastName}
                        </p>
                        <p className="text-xs font-mono text-slate-500">{s.registrationNumber}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['present', 'absent', 'late', 'excused'] as const).map((st) => {
                          const labels = {
                            present: t(lang, 'حاضر', 'Présent'),
                            absent: t(lang, 'غائب', 'Absent'),
                            late: t(lang, 'متأخر', 'Retard'),
                            excused: t(lang, 'مبرر', 'Excusé'),
                          };
                          const active = attStatuses[s.id] === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setAttStatuses((prev) => ({ ...prev, [s.id]: st }))}
                              className={`rounded-md px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                                active
                                  ? st === 'present'
                                    ? 'bg-emerald-600 text-white'
                                    : st === 'absent'
                                      ? 'bg-rose-600 text-white'
                                      : st === 'late'
                                        ? 'bg-amber-600 text-white'
                                        : 'bg-blue-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {labels[st]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'evaluations' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveEval} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-base font-extrabold text-[#0B1F3A]">
                  {t(lang, 'إدخال تقييم أو علامة جديدة', 'Ajouter une évaluation')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="space-y-1 text-sm">
                    <span className="font-semibold text-slate-700">{t(lang, 'المتكون', 'Apprenant')}</span>
                    <select
                      required
                      value={evalStudentId}
                      onChange={(e) => setEvalStudentId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    >
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.firstName} {s.lastName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-semibold text-slate-700">{t(lang, 'عنوان التقييم', 'Intitulé')}</span>
                    <input
                      required
                      value={evalTitle}
                      onChange={(e) => setEvalTitle(e.target.value)}
                      placeholder={t(lang, 'امتحان السداسي الأول', 'Examen S1')}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-semibold text-slate-700">{t(lang, 'العلامة', 'Note')}</span>
                    <input
                      required
                      type="number"
                      step="0.25"
                      min="0"
                      value={evalScore}
                      onChange={(e) => setEvalScore(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="font-semibold text-slate-700">{t(lang, 'من', 'Sur')}</span>
                    <input
                      required
                      type="number"
                      min="1"
                      value={evalMaxScore}
                      onChange={(e) => setEvalMaxScore(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 text-sm sm:col-span-2 lg:col-span-3">
                    <span className="font-semibold text-slate-700">{t(lang, 'ملاحظة بيداغوجية', 'Observation')}</span>
                    <input
                      value={evalRemarks}
                      onChange={(e) => setEvalRemarks(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={savingEval || students.length === 0}
                      className="w-full rounded-lg bg-[#0B1F3A] py-2.5 text-xs font-bold text-[#F2D982] disabled:opacity-50 cursor-pointer"
                    >
                      {t(lang, 'حفظ التقييم', 'Enregistrer la note')}
                    </button>
                  </div>
                </div>
              </form>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-base font-extrabold text-[#0B1F3A]">
                    {t(lang, 'التقييمات المسجلة', 'Évaluations publiées')} ({evaluations.length})
                  </h3>
                </div>
                {evaluations.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    {t(lang, 'لا توجد تقييمات مسجلة بعد.', 'Aucune évaluation.')}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F4F6F9] text-xs text-slate-600">
                        <tr>
                          <th className="text-start px-5 py-3">{t(lang, 'المتكون', 'Apprenant')}</th>
                          <th className="text-start px-5 py-3">{t(lang, 'التقييم', 'Intitulé')}</th>
                          <th className="text-start px-5 py-3">{t(lang, 'العلامة', 'Note')}</th>
                          <th className="text-start px-5 py-3">{t(lang, 'التاريخ', 'Date')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {evaluations.map((ev) => (
                          <tr key={ev.id}>
                            <td className="px-5 py-3 font-bold text-[#0B1F3A]">{ev.studentName}</td>
                            <td className="px-5 py-3">{ev.title}</td>
                            <td className="px-5 py-3 font-mono font-extrabold text-[#A6780C] tabular-nums">
                              {ev.score} / {ev.maxScore}
                            </td>
                            <td className="px-5 py-3 text-slate-500 tabular-nums">{formatDate(ev.evaluatedAt, lang)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'docs' && <DocumentsPanel canUpload />}
          {tab === 'messages' && <CommunicationPanel />}
        </>
      )}
    </PortalShell>
  );
};
