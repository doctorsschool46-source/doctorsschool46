import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch, downloadProtectedFile, getActiveBearerToken } from '../lib/api';
import { ROLE_LABELS, formatDate, t } from '../lib/i18n';
import type { MessageItem, NotificationItem, UserRole } from '../types/app';

interface ContactItem {
  id: number;
  fullName: string;
  role: UserRole;
  email: string;
}

interface PendingAttachment {
  fileName: string;
  mimeType: string;
  fileSize: number;
  contentBase64: string;
  previewUrl: string | null;
}

export interface CommunicationPanelProps {
  initialRecipientId?: number | null;
  onInitialRecipientConsumed?: () => void;
}

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;
const ALLOWED_ATTACHMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const CommunicationPanel: React.FC<CommunicationPanelProps> = ({
  initialRecipientId = null,
  onInitialRecipientConsumed,
}) => {
  const { lang, user, notify } = useApp();
  const [subTab, setSubTab] = useState<'messages' | 'notifications'>('messages');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [recipientId, setRecipientId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [sending, setSending] = useState(false);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    name: string;
  } | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = user?.role === 'admin';

  const loadAll = useCallback(async () => {
    try {
      const [mRes, nRes, cRes] = await Promise.all([
        apiFetch<{ items: MessageItem[] }>('/api/shared/messages', {}, true),
        apiFetch<{ items: NotificationItem[] }>('/api/shared/notifications', {}, true),
        apiFetch<{ items: ContactItem[] }>('/api/shared/messages/contacts', {}, true),
      ]);
      setMessages(mRes.items);
      setNotifications(nRes.items);
      setContacts(cRes.items);
      setRecipientId((prev) => {
        if (prev && cRes.items.some((c) => String(c.id) === prev)) return prev;
        return cRes.items.length > 0 ? String(cRes.items[0].id) : '';
      });
    } catch (err) {
      console.error('Communication load failed:', err);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (initialRecipientId && Number.isInteger(initialRecipientId) && initialRecipientId > 0) {
      setSubTab('messages');
      setRecipientId(String(initialRecipientId));
      onInitialRecipientConsumed?.();
    }
  }, [initialRecipientId, onInitialRecipientConsumed]);

  // Revoke object URLs on cleanup to avoid memory leaks
  useEffect(() => {
    return () => {
      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
      }
    };
  }, [attachment?.previewUrl]);

  useEffect(() => {
    return () => {
      if (previewImage?.url) {
        URL.revokeObjectURL(previewImage.url);
      }
    };
  }, [previewImage?.url]);

  const clearAttachment = () => {
    if (attachment?.previewUrl) {
      URL.revokeObjectURL(attachment.previewUrl);
    }
    setAttachment(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const mime = file.type.toLowerCase();
    if (!ALLOWED_ATTACHMENT_MIMES.has(mime)) {
      notify(
        t(
          lang,
          'صيغة الملف غير مدعومة. المسموح: صورة (JPG / PNG / WEBP) أو ملف PDF فقط.',
          'Format non pris en charge. Autorisés : JPG, PNG, WEBP ou PDF uniquement.',
        ),
        'error',
      );
      e.target.value = '';
      return;
    }

    if (file.size === 0 || file.size > MAX_ATTACHMENT_BYTES) {
      notify(
        t(
          lang,
          'يجب أن لا يتجاوز حجم المرفق 2 ميغابايت.',
          'La taille de la pièce jointe ne doit pas dépasser 2 Mo.',
        ),
        'error',
      );
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] || '' : result;
      if (!base64) {
        notify(t(lang, 'تعذر قراءة الملف المرفق.', 'Impossible de lire le fichier.'), 'error');
        return;
      }
      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl);
      }
      const previewUrl = mime.startsWith('image/') ? URL.createObjectURL(file) : null;
      setAttachment({
        fileName: file.name,
        mimeType: mime,
        fileSize: file.size,
        contentBase64: base64,
        previewUrl,
      });
    };
    reader.onerror = () => {
      notify(t(lang, 'تعذر قراءة الملف المرفق.', 'Impossible de lire le fichier.'), 'error');
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientId) return;
    if (!body.trim() && !attachment) {
      notify(
        t(
          lang,
          'يرجى كتابة نص الرسالة أو إرفاق صورة/ملف PDF.',
          'Veuillez saisir un message ou joindre une image/un fichier PDF.',
        ),
        'error',
      );
      return;
    }

    setSending(true);
    try {
      await apiFetch(
        '/api/shared/messages',
        {
          method: 'POST',
          body: JSON.stringify({
            recipientId: Number(recipientId),
            subject: subject.trim(),
            body: body.trim(),
            attachment: attachment
              ? {
                  fileName: attachment.fileName,
                  mimeType: attachment.mimeType,
                  contentBase64: attachment.contentBase64,
                }
              : null,
          }),
        },
        true,
      );
      setSubject('');
      setBody('');
      clearAttachment();
      notify(t(lang, 'تم إرسال الرسالة بنجاح', 'Message envoyé avec succès'), 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to send', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleMarkAllRead = async () => {
    await apiFetch('/api/shared/notifications/read-all', { method: 'POST' }, true);
    await loadAll();
  };

  const handleReadMessage = async (m: MessageItem) => {
    if (!m.isRead && m.recipientId === user?.id) {
      await apiFetch(`/api/shared/messages/${m.id}/read`, { method: 'PATCH' }, true);
      await loadAll();
    }
  };

  const handlePreviewImage = async (m: MessageItem) => {
    setLoadingPreviewId(m.id);
    try {
      const token = await getActiveBearerToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(`/api/shared/messages/${m.id}/attachment`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Preview failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPreviewImage((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url, name: m.attachmentName || 'image' };
      });
    } catch {
      notify(
        t(lang, 'تعذر معاينة الصورة المرفقة.', 'Impossible d’afficher l’image jointe.'),
        'error',
      );
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 bg-white border border-slate-200 p-1 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubTab('messages')}
          className={`rounded-md px-4 py-2 text-xs font-bold cursor-pointer ${
            subTab === 'messages' ? 'bg-[#0B1F3A] text-[#F2D982]' : 'text-slate-600'
          }`}
        >
          {t(lang, 'المراسلات الداخلية', 'Messagerie interne')} ({messages.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('notifications')}
          className={`rounded-md px-4 py-2 text-xs font-bold cursor-pointer ${
            subTab === 'notifications' ? 'bg-[#0B1F3A] text-[#F2D982]' : 'text-slate-600'
          }`}
        >
          {t(lang, 'الإشعارات', 'Notifications')} ({unreadNotifs})
        </button>
      </div>

      {subTab === 'messages' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Compose */}
          <form
            onSubmit={handleSend}
            className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit"
          >
            <h3 className="text-base font-extrabold text-[#0B1F3A]">
              {t(lang, 'إرسال رسالة جديدة', 'Nouveau message')}
            </h3>
            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">{t(lang, 'المرسل إليه', 'Destinataire')}</span>
              <select
                required
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#D4A017]"
              >
                {contacts.length === 0 ? (
                  <option value="">{t(lang, 'لا توجد جهات اتصال', 'Aucun contact')}</option>
                ) : (
                  contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} — {lang === 'ar' ? ROLE_LABELS[c.role].ar : ROLE_LABELS[c.role].fr}
                    </option>
                  ))
                )}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">{t(lang, 'الموضوع', 'Objet')}</span>
              <input
                required
                minLength={2}
                maxLength={160}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t(lang, 'مثال: تأكيد التسجيل أو وصل الدفع...', 'Ex : Confirmation ou reçu...')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#D4A017]"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-semibold text-slate-700">
                {t(lang, 'نص الرسالة', 'Message')}
                {isAdmin && (
                  <span className="text-xs font-normal text-slate-500 ms-1">
                    {t(lang, '(اختياري عند إرفاق ملف)', '(optionnel si pièce jointe)')}
                  </span>
                )}
              </span>
              <textarea
                required={!isAdmin || !attachment}
                rows={4}
                maxLength={3000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={t(lang, 'اكتب رسالتك للمتكون هنا...', 'Écrivez votre message ici...')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#D4A017]"
              />
            </label>

            {isAdmin && (
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-slate-700">
                  {t(lang, 'إرفاق وصل / صورة / ملف PDF (اختياري)', 'Joindre un reçu / image / PDF (optionnel)')}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {!attachment ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#D4A017] bg-[#FFFDF5] px-3 py-3 text-xs font-bold text-[#0B1F3A] hover:bg-[#FDF4D1] transition-colors cursor-pointer"
                  >
                    <Paperclip className="h-4 w-4 text-[#B8860B]" />
                    <span>
                      {t(
                        lang,
                        'اختر صورة (JPG / PNG / WEBP) أو ملف PDF (حتى 2 ميغابايت)',
                        'Choisir une image (JPG/PNG/WEBP) ou un PDF (max 2 Mo)',
                      )}
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[#D4A017] bg-[#FFFDF5] p-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {attachment.previewUrl ? (
                        <img
                          src={attachment.previewUrl}
                          alt={attachment.fileName}
                          className="h-11 w-11 rounded-md object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="h-11 w-11 rounded-md bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                          <FileText className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1F3A] truncate" dir="ltr">
                          {attachment.fileName}
                        </p>
                        <p className="text-[11px] text-slate-600 tabular-nums">
                          {formatFileSize(attachment.fileSize)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearAttachment}
                      title={t(lang, 'إزالة المرفق', 'Retirer la pièce jointe')}
                      className="rounded-md p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={sending || contacts.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] py-2.5 text-xs font-bold text-[#F2D982] hover:bg-[#112D54] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{sending ? t(lang, 'جاري الإرسال...', 'Envoi...') : t(lang, 'إرسال', 'Envoyer')}</span>
            </button>
          </form>

          {/* Messages List */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0B1F3A]">
                {t(lang, 'صندوق الرسائل', 'Boîte de réception / envoyés')}
              </h3>
            </div>
            {messages.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                {t(lang, 'لا توجد مراسلات حالياً.', 'Aucun message pour le moment.')}
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {messages.map((m) => {
                  const isIncoming = m.recipientId === user?.id;
                  const isImage = Boolean(m.attachmentMime?.startsWith('image/'));
                  return (
                    <div
                      key={m.id}
                      onClick={() => void handleReadMessage(m)}
                      className={`p-4 space-y-2 cursor-pointer hover:bg-slate-50 transition-colors ${
                        isIncoming && !m.isRead ? 'bg-[#FDF8E7]' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-bold text-[#0B1F3A]">
                          {isIncoming
                            ? `${t(lang, 'من:', 'De :')} ${m.senderName}`
                            : `${t(lang, 'إلى:', 'À :')} ${m.recipientName}`}
                        </span>
                        <span className="tabular-nums">{formatDate(m.createdAt, lang)}</span>
                      </div>
                      <p className="text-sm font-bold text-[#0B1F3A]">{m.subject}</p>
                      {m.body && (
                        <p className="text-sm text-slate-700 whitespace-pre-wrap">{m.body}</p>
                      )}
                      {m.hasAttachment && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2B83B] bg-[#FFFDF5] px-3 py-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isImage ? (
                              <ImageIcon className="h-4 w-4 text-[#0B1F3A] shrink-0" />
                            ) : (
                              <FileText className="h-4 w-4 text-rose-700 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#0B1F3A] truncate" dir="ltr">
                                {m.attachmentName || t(lang, 'ملف مرفق', 'Pièce jointe')}
                              </p>
                              {m.attachmentSize ? (
                                <p className="text-[11px] text-slate-600 tabular-nums">
                                  {formatFileSize(m.attachmentSize)}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isImage && (
                              <button
                                type="button"
                                disabled={loadingPreviewId === m.id}
                                onClick={() => void handlePreviewImage(m)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#D4A017] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B1F3A] hover:bg-[#FDF4D1] disabled:opacity-50 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>{t(lang, 'معاينة', 'Aperçu')}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void downloadProtectedFile(
                                  `/api/shared/messages/${m.id}/attachment`,
                                  m.attachmentName || `attachment-${m.id}`,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-[#0B1F3A] px-2.5 py-1 text-[11px] font-bold text-[#F2D982] hover:bg-[#112D54] cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>{t(lang, 'تحميل', 'Télécharger')}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#D4A017]" />
              <h3 className="text-base font-extrabold text-[#0B1F3A]">
                {t(lang, 'مركز الإشعارات', 'Centre de notifications')}
              </h3>
            </div>
            {unreadNotifs > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A6780C] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-4 w-4" />
                <span>{t(lang, 'تحديد الكل كمقروء', 'Tout marquer comme lu')}</span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              {t(lang, 'لا توجد إشعارات حالياً.', 'Aucune notification.')}
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 space-y-1 ${!n.isRead ? 'bg-[#FDF8E7]' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#0B1F3A]">
                      {lang === 'ar' ? n.titleAr : n.titleFr}
                    </h4>
                    <span className="text-xs text-slate-500 tabular-nums shrink-0">
                      {formatDate(n.createdAt, lang)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{lang === 'ar' ? n.bodyAr : n.bodyFr}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Authenticated Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
          onClick={() => {
            URL.revokeObjectURL(previewImage.url);
            setPreviewImage(null);
          }}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-xl overflow-hidden shadow-2xl border border-[#D4A017]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 bg-[#0B1F3A] px-4 py-3 text-white">
              <p className="text-xs font-bold truncate" dir="ltr">
                {previewImage.name}
              </p>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(previewImage.url);
                  setPreviewImage(null);
                }}
                className="rounded-md p-1 text-[#F2D982] hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[72vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
