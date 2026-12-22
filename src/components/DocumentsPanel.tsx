import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch, downloadProtectedFile } from '../lib/api';
import { formatBytes, formatDate, t } from '../lib/i18n';
import type { DocumentItem } from '../types/app';

interface DocumentsPanelProps {
  canUpload: boolean;
}

export const DocumentsPanel: React.FC<DocumentsPanelProps> = ({ canUpload }) => {
  const { lang, notify } = useApp();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [titleAr, setTitleAr] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [category, setCategory] = useState<'lesson' | 'exercise' | 'admin' | 'schedule'>('lesson');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadDocs = useCallback(async () => {
    try {
      const res = await apiFetch<{ items: DocumentItem[] }>('/api/shared/documents', {}, true);
      setDocs(res.items);
    } catch (err) {
      console.error('Load docs error:', err);
    }
  }, []);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      notify(t(lang, 'يرجى اختيار ملف للرفع', 'Veuillez sélectionner un fichier'), 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify(t(lang, 'الحجم الأقصى للملف هو 2 ميغابايت', 'Taille max : 2 Mo'), 'error');
      return;
    }

    setUploading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });

      await apiFetch(
        '/api/shared/documents',
        {
          method: 'POST',
          body: JSON.stringify({
            titleAr,
            titleFr: titleFr || titleAr,
            description,
            category,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            fileContentBase64: base64,
          }),
        },
        true,
      );

      setTitleAr('');
      setTitleFr('');
      setDescription('');
      setFile(null);
      notify(t(lang, 'تم رفع الوثيقة بنجاح', 'Document publié avec succès'), 'success');
      await loadDocs();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/shared/documents/${id}`, { method: 'DELETE' }, true);
      notify(t(lang, 'تم حذف الوثيقة', 'Document supprimé'), 'info');
      await loadDocs();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const categoryLabels: Record<string, { ar: string; fr: string }> = {
    lesson: { ar: 'درس بيداغوجي', fr: 'Cours' },
    exercise: { ar: 'تطبيق / تمرين', fr: 'Exercice' },
    admin: { ar: 'وثيقة إدارية', fr: 'Document admin' },
    schedule: { ar: 'رزنامة / توقيت', fr: 'Emploi du temps' },
  };

  return (
    <div className="space-y-6">
      {canUpload && (
        <form
          onSubmit={handleUpload}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h3 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#D4A017]" />
            {t(lang, 'نشر درس أو وثيقة جديدة', 'Publier un cours ou document')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">{t(lang, 'العنوان بالعربية *', 'Titre (AR) *')}</span>
              <input
                required
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#D4A017]"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">{t(lang, 'العنوان بالفرنسية', 'Titre (FR)')}</span>
              <input
                value={titleFr}
                onChange={(e) => setTitleFr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#D4A017]"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">{t(lang, 'نوع الوثيقة', 'Catégorie')}</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'lesson' | 'exercise' | 'admin' | 'schedule')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-none focus:border-[#D4A017]"
              >
                {Object.entries(categoryLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {lang === 'ar' ? v.ar : v.fr}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm sm:col-span-2">
              <span className="font-semibold text-slate-700">{t(lang, 'وصف مختصر', 'Description')}</span>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:border-[#D4A017]"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-semibold text-slate-700">{t(lang, 'الملف (PDF/Word/صورة، ≤2MB)', 'Fichier (≤2 Mo)')}</span>
              <input
                required
                type="file"
                accept=".pdf,.txt,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading}
              className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-bold text-[#F2D982] hover:bg-[#112D54] disabled:opacity-50 cursor-pointer"
            >
              {uploading ? t(lang, 'جاري الرفع...', 'Publication...') : t(lang, 'رفع ونشر الوثيقة', 'Publier le document')}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#0B1F3A]">
            {t(lang, 'مكتبة الدروس والوثائق', 'Bibliothèque des cours et documents')} ({docs.length})
          </h3>
        </div>
        {docs.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            {t(lang, 'لم يتم نشر أي وثائق بعد.', 'Aucun document disponible.')}
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {docs.map((d) => (
              <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#F4F6F9] flex items-center justify-center text-[#0B1F3A] shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-bold text-[#0B1F3A]">
                      {lang === 'ar' ? d.titleAr : d.titleFr}
                    </h4>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span>{lang === 'ar' ? categoryLabels[d.category]?.ar : categoryLabels[d.category]?.fr}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatBytes(d.fileSize)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDate(d.createdAt, lang)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void downloadProtectedFile(`/api/shared/documents/${d.id}/download`, d.fileName)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-bold text-[#F2D982] hover:bg-[#112D54] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t(lang, 'تحميل', 'Télécharger')}</span>
                  </button>
                  {canUpload && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(d.id)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label="Delete document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
