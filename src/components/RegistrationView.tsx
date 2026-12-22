import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileSearch,
  FileText,
  Landmark,
  Send,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ApiError, apiFetch } from '../lib/api';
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
import type { PaymentMethod, PaymentStatus, RegistrationStatus, TrainingType } from '../types/app';

interface SpecOption {
  id: number;
  code: string;
  nameAr: string;
  nameFr: string;
  category: TrainingType;
  domainAr: string;
  domainFr: string;
  duration: string;
  seatsAvailable: number;
  registrationStatus: string;
}

interface TrackResult {
  registrationNumber: string;
  studentName: string;
  status: RegistrationStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  hasReceipt: boolean;
  trainingType: TrainingType;
  periodRequested: string;
  specialtyNameAr: string;
  specialtyNameFr: string;
  submittedAt: string;
  reviewedAt: string | null;
  adminNotes: string | null;
}

const ALLOWED_CLIENT_RECEIPT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;

export const RegistrationView: React.FC = () => {
  const { lang, catalogCategory, preselectedSpecialtyId, setPreselectedSpecialtyId, navigate, notify } =
    useApp();

  const [mode, setMode] = useState<'new' | 'track'>('new');
  const [options, setOptions] = useState<SpecOption[]>([]);
  const [trainingType, setTrainingType] = useState<TrainingType>(
    catalogCategory === 'all' ? 'ts' : catalogCategory,
  );
  const [specialtyId, setSpecialtyId] = useState<string>(
    preselectedSpecialtyId ? String(preselectedSpecialtyId) : '',
  );
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [periodRequested, setPeriodRequested] = useState('دورة فيفري 2027 / Session Février 2027');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('in_person');
  const [paymentReference, setPaymentReference] = useState('');
  const [receiptFile, setReceiptFile] = useState<{
    fileName: string;
    mimeType: string;
    fileSize: number;
    contentBase64: string;
    previewUrl: string | null;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<'rip' | 'account' | 'key' | 'phone' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    registrationNumber: string;
    specialtyNameAr: string;
    specialtyNameFr: string;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    hasReceipt: boolean;
    linkedExistingAccount: boolean;
  } | null>(null);

  // Tracking state
  const [trackCode, setTrackCode] = useState('');
  const [trackContact, setTrackContact] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackResult, setTrackResult] = useState<TrackResult | null>(null);

  useEffect(() => {
    apiFetch<{ items: SpecOption[] }>(`/api/public/specialties/options?category=${trainingType}`)
      .then((res) => {
        setOptions(res.items);
        if (preselectedSpecialtyId) {
          const match = res.items.find((i) => i.id === preselectedSpecialtyId);
          if (match) {
            setSpecialtyId(String(match.id));
            setPreselectedSpecialtyId(null);
            return;
          }
        }
        setSpecialtyId((prev) => {
          if (res.items.length === 0) return '';
          if (res.items.some((i) => String(i.id) === prev)) return prev;
          const openFirst = res.items.find((i) => i.registrationStatus !== 'closed') || res.items[0];
          return String(openFirst.id);
        });
      })
      .catch((err) => {
        console.error('Load specialty options error:', err);
      });
  }, [preselectedSpecialtyId, setPreselectedSpecialtyId, trainingType]);

  const handleCopy = async (field: 'rip' | 'account' | 'key' | 'phone', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      notify(t(lang, `تم نسخ: ${value}`, `Copié : ${value}`), 'success');
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      notify(value, 'info');
    }
  };

  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_CLIENT_RECEIPT_TYPES.has(file.type)) {
      setError(
        t(
          lang,
          'صيغة الملف غير مدعومة. يرجى رفع صورة (JPG, PNG, WEBP) أو ملف PDF فقط.',
          'Format non supporté. Utilisez une image (JPG, PNG, WEBP) ou un PDF.',
        ),
      );
      e.target.value = '';
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      setError(
        t(
          lang,
          'حجم وصل الدفع يتجاوز الحد الأقصى المسموح به (2 ميغابايت).',
          'Le fichier dépasse la taille maximale autorisée (2 Mo).',
        ),
      );
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] || '' : result;
      setReceiptFile({
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
        contentBase64: base64,
        previewUrl: file.type.startsWith('image/') ? result : null,
      });
    };
    reader.onerror = () => {
      setError(t(lang, 'تعذر قراءة الملف المختار.', 'Impossible de lire le fichier.'));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if ((paymentMethod === 'baridimob' || paymentMethod === 'electronic') && !receiptFile) {
      setError(
        t(
          lang,
          `يرجى رفع وصل الدفع (صورة أو ملف PDF) لإتمام الدفع إلى الحساب CCP ${OFFICIAL_CCP_INFO.account} Clé ${OFFICIAL_CCP_INFO.key} / RIP ${OFFICIAL_CCP_INFO.rip}.`,
          `Veuillez joindre le reçu (image ou PDF) du paiement vers le compte CCP ${OFFICIAL_CCP_INFO.account} Clé ${OFFICIAL_CCP_INFO.key} / RIP ${OFFICIAL_CCP_INFO.rip}.`,
        ),
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        registrationNumber: string;
        specialtyNameAr: string;
        specialtyNameFr: string;
        paymentMethod: PaymentMethod;
        paymentStatus: PaymentStatus;
        hasReceipt: boolean;
        linkedExistingAccount: boolean;
      }>('/api/public/register', {
        method: 'POST',
        body: JSON.stringify({
          firstName,
          lastName,
          phone,
          address,
          email,
          password: password || undefined,
          trainingType,
          specialtyId: Number(specialtyId),
          periodRequested,
          educationLevel: educationLevel || undefined,
          paymentMethod,
          paymentReference: paymentReference.trim() || undefined,
          receiptFile: receiptFile
            ? {
                fileName: receiptFile.fileName,
                mimeType: receiptFile.mimeType,
                contentBase64: receiptFile.contentBase64,
              }
            : undefined,
        }),
      });
      setReceipt(res);
      notify(
        t(
          lang,
          `تم تسجيل طلبك بنجاح! رقم التسجيل: ${res.registrationNumber}`,
          `Inscription enregistrée ! N° ${res.registrationNumber}`,
        ),
        'success',
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.existingRegistrationNumber) {
        setError(
          t(
            lang,
            `لديك طلب تسجيل مسجل مسبقاً في نفس التخصص وهذه الدورة. رقم الملف الموجود: ${err.existingRegistrationNumber}`,
            `Une inscription existe déjà pour cette spécialité et cette session. N° de dossier existant : ${err.existingRegistrationNumber}`,
          ),
        );
      } else {
        setError(err instanceof Error ? err.message : t(lang, 'تعذر إرسال الطلب', 'Échec de l’envoi'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackResult(null);
    setTrackLoading(true);
    try {
      const params = new URLSearchParams({ code: trackCode.trim(), contact: trackContact.trim() });
      const res = await apiFetch<{ registration: TrackResult }>(
        `/api/public/registrations/track?${params.toString()}`,
      );
      setTrackResult(res.registration);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Not found');
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <div className="bg-[#EEF1F5] min-h-screen py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-br from-[#F4CA4E] via-[#E2AC1D] to-[#C8920A] text-[#0B1F3A] rounded-2xl border-2 border-[#9E6E04] shadow-lg p-7 sm:p-9 space-y-2.5">
          <p className="text-xs font-extrabold tracking-wide text-[#0B1F3A]">
            {t(
              lang,
              'DOCTORS SCHOOL · السنة المهنية 2027 – دورة فيفري 2027',
              'DOCTORS SCHOOL · Année Professionnelle 2027 – Février 2027',
            )}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B0A06]">
            {t(
              lang,
              'التسجيل الإلكتروني – INSCRIPTION EN LIGNE',
              'INSCRIPTION EN LIGNE – التسجيل الإلكتروني',
            )}
          </h1>
          <p className="text-sm font-semibold text-[#1A160A]">
            {t(
              lang,
              'دوراتنا لا تؤثر على منحة البطالة · للاستفسار والتسجيل: 0659.28.28.51 — حي علي مهني بجانب معهد الشبه طبي.',
              "Nos formations n'affectent pas l'allocation chômage · Tél : 0659.28.28.51 — Cité Ali Mhenni.",
            )}
          </p>

          <div className="pt-3 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`rounded-lg px-5 py-2.5 text-xs font-extrabold transition-colors cursor-pointer border-2 ${
                mode === 'new'
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-[#F4CA4E] shadow-sm'
                  : 'bg-white border-[#0B1F3A]/40 text-[#0B1F3A] hover:border-[#0B1F3A]'
              }`}
            >
              {t(lang, 'استمارة تسجيل جديد', 'Nouvelle inscription')}
            </button>
            <button
              type="button"
              onClick={() => setMode('track')}
              className={`rounded-lg px-5 py-2.5 text-xs font-extrabold transition-colors cursor-pointer border-2 ${
                mode === 'track'
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-[#F4CA4E] shadow-sm'
                  : 'bg-white border-[#0B1F3A]/40 text-[#0B1F3A] hover:border-[#0B1F3A]'
              }`}
            >
              {t(lang, 'متابعة حالة ملف', 'Suivre mon dossier')}
            </button>
          </div>
        </div>

        {mode === 'new' ? (
          receipt ? (
            <div className="bg-white rounded-2xl border-2 border-[#D4A017] border-t-[6px] border-t-[#B8860B] shadow-lg p-8 sm:p-10 text-center space-y-5 text-[#0B1F3A]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border-2 border-emerald-500 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
                {t(lang, 'تم استلام طلب التسجيل بنجاح', 'Demande enregistrée avec succès')}
              </h2>
              <p className="text-sm font-medium text-slate-700 max-w-lg mx-auto">
                {receipt.linkedExistingAccount
                  ? t(
                      lang,
                      'تم ربط طلب التسجيل الجديد بحسابك الموجود مسبقاً دون إنشاء حساب مكرر.',
                      'Votre demande a été rattachée à votre compte apprenant existant.',
                    )
                  : t(
                      lang,
                      'تم إنشاء حساب المتكون الخاص بك وإرسال إشعار فوري إلى الإدارة لدراسة الملف.',
                      "Votre compte apprenant a été créé et l'administration a été notifiée.",
                    )}
              </p>

              <div className="mx-auto max-w-md rounded-xl bg-[#FFFBF0] border-2 border-[#D4A017] p-5 space-y-3 text-sm text-[#0B1F3A]">
                <div className="flex justify-between gap-4 pb-2 border-b border-[#E5C158]/60">
                  <span className="font-semibold text-slate-700">{t(lang, 'رقم التسجيل الفريد', 'Numéro de dossier')}</span>
                  <span className="font-mono font-extrabold text-[#8A6100] tabular-nums">
                    {receipt.registrationNumber}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-semibold text-slate-700">{t(lang, 'التخصص المطلوب', 'Spécialité')}</span>
                  <span className="font-extrabold text-[#0B1F3A]">
                    {lang === 'ar' ? receipt.specialtyNameAr : receipt.specialtyNameFr}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-semibold text-slate-700">{t(lang, 'طريقة الدفع', 'Paiement')}</span>
                  <span className="font-extrabold text-[#0B1F3A]">
                    {PAYMENT_METHOD_LABELS[receipt.paymentMethod][lang]}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-semibold text-slate-700">{t(lang, 'حالة الدفع', 'Statut paiement')}</span>
                  <span className={`rounded-md px-2.5 py-0.5 text-xs font-bold border border-black/10 ${PAYMENT_STATUS_LABELS[receipt.paymentStatus].cls}`}>
                    {PAYMENT_STATUS_LABELS[receipt.paymentStatus][lang]}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('auth', { role: 'student' })}
                  className="rounded-lg bg-[#0B1F3A] px-6 py-2.5 text-sm font-extrabold text-[#F4CA4E] hover:bg-[#132F56] cursor-pointer"
                >
                  {t(lang, 'الدخول إلى فضاء المتكون', 'Accéder à mon Espace Apprenant')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTrackCode(receipt.registrationNumber);
                    setTrackContact(email);
                    setMode('track');
                  }}
                  className="rounded-lg bg-white border-2 border-[#0B1F3A] px-5 py-2.5 text-sm font-extrabold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                >
                  {t(lang, 'متابعة حالة الملف', 'Suivre le dossier')}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl border-2 border-[#D4A017] border-t-[6px] border-t-[#B8860B] shadow-lg p-5 sm:p-8 space-y-6 text-[#0B1F3A]"
            >
              {error && (
                <div className="rounded-xl border-2 border-rose-500 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 font-bold">
                  {error}
                </div>
              )}

              {/* Section 1: Personal Info */}
              <div className="rounded-xl border-2 border-[#E2B83B] bg-[#FFFDF5] p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b-2 border-[#E2B83B]/70">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-sm font-extrabold text-[#F4CA4E] shrink-0">
                    1
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A]">
                    {t(lang, 'المعلومات الشخصية', 'Informations personnelles')}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'الاسم *', 'Prénom *')}
                    </span>
                    <input
                      required
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'اللقب *', 'Nom *')}
                    </span>
                    <input
                      required
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'رقم الهاتف *', 'Téléphone *')}
                    </span>
                    <input
                      required
                      type="tel"
                      dir="ltr"
                      placeholder="06xxxxxxxx"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-mono font-bold tabular-nums text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'البريد الإلكتروني *', 'Email *')}
                    </span>
                    <input
                      required
                      type="email"
                      dir="ltr"
                      placeholder="nom@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm sm:col-span-2">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'العنوان *', 'Adresse *')}
                    </span>
                    <input
                      required
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'المستوى الدراسي', 'Niveau scolaire')}
                    </span>
                    <input
                      type="text"
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      placeholder={t(lang, 'مثال: الثالثة ثانوي / جامعي', 'Ex: Terminale / Universitaire')}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    />
                  </label>
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(
                        lang,
                        'كلمة المرور لحساب المتكون * (إذا كنت جديداً)',
                        'Mot de passe du compte (nouveau)',
                      )}
                    </span>
                    <input
                      type="password"
                      dir="ltr"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    />
                    <span className="block text-xs font-medium text-slate-700 leading-relaxed">
                      {t(
                        lang,
                        'مطلوبة للمتكونين الجدد (6 أحرف على الأقل)، واختيارية عند ربط طلب جديد بحساب متكون مسجل مسبقاً.',
                        'Obligatoire pour un nouveau compte (6 caractères min.), facultatif pour un compte apprenant existant.',
                      )}
                    </span>
                  </label>
                </div>
              </div>

              {/* Section 2: Training Selection */}
              <div className="rounded-xl border-2 border-[#E2B83B] bg-[#FFFDF5] p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b-2 border-[#E2B83B]/70">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-sm font-extrabold text-[#F4CA4E] shrink-0">
                    2
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A]">
                    {t(lang, 'اختيار التكوين والتخصص', 'Choix de la formation et spécialité')}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'نوع التكوين *', 'Type de formation *')}
                    </span>
                    <select
                      value={trainingType}
                      onChange={(e) => setTrainingType(e.target.value as TrainingType)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-bold text-[#0B0A06] focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    >
                      {(['ts', 't', 'qualif', 'intensive'] as TrainingType[]).map((cat) => (
                        <option key={cat} value={cat} className="bg-white text-[#0B0A06]">
                          {lang === 'ar' ? CATEGORY_LABELS[cat].ar : CATEGORY_LABELS[cat].fr}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 text-sm">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'الفترة أو الدورة المطلوبة *', 'Session souhaitée *')}
                    </span>
                    <select
                      value={periodRequested}
                      onChange={(e) => setPeriodRequested(e.target.value)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-bold text-[#0B0A06] focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    >
                      <option value="دورة فيفري 2027 / Session Février 2027" className="bg-white text-[#0B0A06]">
                        {t(lang, 'دورة فيفري 2027 (مفتوحة)', 'Session Février 2027 (Ouverte)')}
                      </option>
                      <option value="دورة جانفي 2027 / Session Janvier 2027" className="bg-white text-[#0B0A06]">
                        {t(lang, 'دورة جانفي 2027', 'Session Janvier 2027')}
                      </option>
                      <option value="دورة أفريل 2027 / Session Avril 2027" className="bg-white text-[#0B0A06]">
                        {t(lang, 'دورة أفريل 2027', 'Session Avril 2027')}
                      </option>
                      <option value="دورة سبتمبر 2027 / Session Septembre 2027" className="bg-white text-[#0B0A06]">
                        {t(lang, 'دورة سبتمبر 2027', 'Session Septembre 2027')}
                      </option>
                    </select>
                  </label>

                  <label className="space-y-1.5 text-sm sm:col-span-2">
                    <span className="block font-extrabold text-[#0B1F3A]">
                      {t(lang, 'التخصص المطلوب *', 'Spécialité souhaitée *')}
                    </span>
                    <select
                      required
                      value={specialtyId}
                      onChange={(e) => setSpecialtyId(e.target.value)}
                      className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-bold text-[#0B0A06] focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                    >
                      {options.map((sp) => (
                        <option
                          key={sp.id}
                          value={sp.id}
                          disabled={sp.registrationStatus === 'closed'}
                          className="bg-white text-[#0B0A06]"
                        >
                          {sp.code} — {lang === 'ar' ? sp.nameAr : sp.nameFr} (
                          {lang === 'ar' ? sp.domainAr : sp.domainFr})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {/* Section 3: Payment Method & Receipt Upload */}
              <div className="rounded-xl border-2 border-[#E2B83B] bg-[#FFFDF5] p-5 sm:p-6 space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b-2 border-[#E2B83B]/70">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-sm font-extrabold text-[#F4CA4E] shrink-0">
                    3
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-[#B8860B]" />
                    <span>{t(lang, 'طريقة الدفع وإرسال الوصل', 'Mode de paiement et justificatif')}</span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('baridimob')}
                    className={`rounded-xl border-2 p-4 text-start transition-all cursor-pointer space-y-1.5 ${
                      paymentMethod === 'baridimob'
                        ? 'border-[#B8860B] bg-[#FFF0B8] ring-2 ring-[#D4A017]/50 shadow-sm'
                        : 'border-slate-300 bg-white hover:border-[#D4A017]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Smartphone className="h-5 w-5 text-[#8A6100]" />
                      <span className="text-xs font-extrabold text-[#8A6100]">BaridiMob</span>
                    </div>
                    <p className="text-sm font-extrabold text-[#0B1F3A]">
                      {t(lang, 'الدفع عبر بريدي موب', 'BaridiMob')}
                    </p>
                    <p className="text-xs font-medium text-slate-700">
                      {t(lang, 'تحويل إلى RIP أو CCP مع رفع الوصل', 'Virement CCP / RIP avec reçu')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('electronic')}
                    className={`rounded-xl border-2 p-4 text-start transition-all cursor-pointer space-y-1.5 ${
                      paymentMethod === 'electronic'
                        ? 'border-[#B8860B] bg-[#FFF0B8] ring-2 ring-[#D4A017]/50 shadow-sm'
                        : 'border-slate-300 bg-white hover:border-[#D4A017]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <CreditCard className="h-5 w-5 text-[#0B1F3A]" />
                      <span className="text-xs font-extrabold text-[#0B1F3A]">CCP</span>
                    </div>
                    <p className="text-sm font-extrabold text-[#0B1F3A]">
                      {t(lang, 'الدفع الإلكتروني / تحويل', 'Paiement électronique')}
                    </p>
                    <p className="text-xs font-medium text-slate-700">
                      {t(lang, 'إرسال وصل التحويل البريدي أو الإلكتروني', 'Envoi du reçu en ligne')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('in_person')}
                    className={`rounded-xl border-2 p-4 text-start transition-all cursor-pointer space-y-1.5 ${
                      paymentMethod === 'in_person'
                        ? 'border-[#B8860B] bg-[#FFF0B8] ring-2 ring-[#D4A017]/50 shadow-sm'
                        : 'border-slate-300 bg-white hover:border-[#D4A017]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Landmark className="h-5 w-5 text-[#0B1F3A]" />
                    </div>
                    <p className="text-sm font-extrabold text-[#0B1F3A]">
                      {t(lang, 'الدفع في مقر المدرسة', 'Sur place à l’école')}
                    </p>
                    <p className="text-xs font-medium text-slate-700">
                      {t(lang, 'تأكيد الملف والدفع عند الحضور', 'Régler lors de votre passage')}
                    </p>
                  </button>
                </div>

                {(paymentMethod === 'baridimob' || paymentMethod === 'electronic') && (
                  <div className="rounded-xl border-2 border-[#D4A017] bg-[#0B1F3A] text-white p-5 space-y-4 shadow-md">
                    <div>
                      <p className="text-sm font-extrabold text-[#F4CA4E]">
                        {paymentMethod === 'baridimob'
                          ? t(lang, 'بيانات الدفع عبر BaridiMob (الحساب البريدي الرسمي)', 'Coordonnées CCP / BaridiMob officielles')
                          : t(lang, 'بيانات الحساب الرسمي للدفع الإلكتروني / CCP', 'Coordonnées du compte CCP officiel')}
                      </p>
                      <p className="text-xs font-medium text-slate-200 mt-0.5">
                        {lang === 'ar' ? OFFICIAL_CCP_INFO.holderAr : OFFICIAL_CCP_INFO.holderFr}
                      </p>
                    </div>

                    <div className="space-y-3">
                      {/* RIP (BaridiMob) full-width prominent white box */}
                      <div className="rounded-lg bg-white border-2 border-[#D4A017] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-700">
                            {t(lang, 'رقم بريد مدرسة الدكاترة (RIP / BaridiMob)', 'RIP / BaridiMob officiel')}
                          </p>
                          <p className="text-lg sm:text-xl font-mono font-extrabold text-[#0B1F3A] tabular-nums tracking-wide break-all" dir="ltr">
                            {OFFICIAL_CCP_INFO.rip}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy('rip', OFFICIAL_CCP_INFO.rip)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A017] px-3.5 py-2 text-xs font-extrabold text-[#0B0A06] hover:bg-[#E9C144] cursor-pointer shrink-0"
                        >
                          {copiedField === 'rip' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedField === 'rip' ? t(lang, 'نُسخ', 'Copié') : t(lang, 'نسخ RIP', 'Copier RIP')}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-lg bg-white border-2 border-[#D4A017] px-4 py-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-slate-700">
                              {t(lang, 'رقم الحساب (CCP)', 'N° Compte CCP')}
                            </p>
                            <p className="text-xl font-mono font-extrabold text-[#0B1F3A] tabular-nums" dir="ltr">
                              {OFFICIAL_CCP_INFO.account}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy('account', OFFICIAL_CCP_INFO.account)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#D4A017] px-3 py-1.5 text-xs font-extrabold text-[#0B0A06] hover:bg-[#E9C144] cursor-pointer"
                          >
                            {copiedField === 'account' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>{copiedField === 'account' ? t(lang, 'نُسخ', 'Copié') : t(lang, 'نسخ', 'Copier')}</span>
                          </button>
                        </div>

                        <div className="rounded-lg bg-white border-2 border-[#D4A017] px-4 py-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-slate-700">
                              {t(lang, 'المفتاح (Clé)', 'Clé')}
                            </p>
                            <p className="text-xl font-mono font-extrabold text-[#0B1F3A] tabular-nums" dir="ltr">
                              {OFFICIAL_CCP_INFO.key}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy('key', OFFICIAL_CCP_INFO.key)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#D4A017] px-3 py-1.5 text-xs font-extrabold text-[#0B0A06] hover:bg-[#E9C144] cursor-pointer"
                          >
                            {copiedField === 'key' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>{copiedField === 'key' ? t(lang, 'نُسخ', 'Copié') : t(lang, 'نسخ', 'Copier')}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-lg bg-white border-2 border-[#D4A017] px-4 py-3">
                          <p className="text-xs font-bold text-slate-700">
                            {t(lang, 'صاحب الحساب', 'Titulaire du compte')}
                          </p>
                          <p className="text-base font-extrabold text-[#0B1F3A]" dir="ltr">
                            {OFFICIAL_CCP_INFO.ownerName}
                          </p>
                        </div>

                        <div className="rounded-lg bg-white border-2 border-[#D4A017] px-4 py-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-slate-700">
                              {t(lang, 'هاتف تأكيد الدفع', 'Téléphone')}
                            </p>
                            <p className="text-base font-mono font-extrabold text-[#0B1F3A] tabular-nums" dir="ltr">
                              {OFFICIAL_CCP_INFO.phone}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopy('phone', OFFICIAL_CCP_INFO.phone)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#D4A017] px-3 py-1.5 text-xs font-extrabold text-[#0B0A06] hover:bg-[#E9C144] cursor-pointer"
                          >
                            {copiedField === 'phone' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>{copiedField === 'phone' ? t(lang, 'نُسخ', 'Copié') : t(lang, 'نسخ', 'Copier')}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border-2 border-[#D4A017] rounded-xl p-4 text-[#0B1F3A]">
                      <label className="space-y-1.5 text-sm">
                        <span className="block font-extrabold text-[#0B1F3A]">
                          {t(lang, 'رقم مرجع العملية (اختياري)', 'Référence de transaction (optionnel)')}
                        </span>
                        <input
                          type="text"
                          dir="ltr"
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="Ex: 00123456789"
                          className="w-full rounded-lg border-2 border-slate-400 bg-white px-3 py-2 text-sm font-mono font-bold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                        />
                        <span className="block text-xs font-medium text-slate-700 leading-relaxed">
                          {t(
                            lang,
                            'يمكنك كتابة رقم العملية الموجود في وصل BaridiMob أو البريد لتسريع المراجعة.',
                            'Indiquez la référence figurant sur le reçu pour accélérer la validation.',
                          )}
                        </span>
                      </label>

                      <div className="space-y-1.5 text-sm">
                        <span className="font-extrabold text-[#0B1F3A] block">
                          {t(lang, 'رفع وصل الدفع (صورة أو PDF) *', 'Téléverser le reçu (image ou PDF) *')}
                        </span>
                        {receiptFile ? (
                          <div className="rounded-lg border-2 border-emerald-500 bg-emerald-50 p-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {receiptFile.previewUrl ? (
                                <img
                                  src={receiptFile.previewUrl}
                                  alt={receiptFile.fileName}
                                  className="h-12 w-12 rounded-md object-cover border border-emerald-400 shrink-0"
                                />
                              ) : (
                                <div className="h-12 w-12 rounded-md bg-white border border-emerald-400 flex items-center justify-center shrink-0">
                                  <FileText className="h-6 w-6 text-rose-600" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-[#0B1F3A] truncate">{receiptFile.fileName}</p>
                                <p className="text-[11px] font-bold text-emerald-700 font-mono">
                                  {formatBytes(receiptFile.fileSize)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setReceiptFile(null)}
                              className="text-rose-700 hover:text-rose-900 p-1 cursor-pointer shrink-0"
                              aria-label={t(lang, 'إزالة الملف', 'Retirer')}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-[#B8860B] bg-[#FFFBF0] hover:bg-[#FFF3C4] px-4 py-4 text-center cursor-pointer transition-colors">
                            <Upload className="h-5 w-5 text-[#8A6100]" />
                            <span className="text-xs font-extrabold text-[#0B1F3A]">
                              {t(lang, 'اضغط لاختيار صورة الوصل أو ملف PDF', 'Cliquez pour choisir une image ou un PDF')}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-700">
                              JPG · PNG · WEBP · PDF (max 2 MB)
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              onChange={handleReceiptChange}
                              className="sr-only"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E2AC1D] via-[#D4A017] to-[#C8920A] border-2 border-[#9E6E04] px-8 py-3.5 text-sm sm:text-base font-extrabold text-[#0B0A06] hover:brightness-105 disabled:opacity-50 shadow-md transition-all cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {submitting
                      ? t(lang, 'جاري حفظ التسجيل...', 'Envoi en cours...')
                      : t(lang, 'تأكيد وإرسال طلب التسجيل', "Valider et envoyer l'inscription")}
                  </span>
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="bg-white rounded-2xl border-2 border-[#D4A017] border-t-[6px] border-t-[#B8860B] shadow-lg p-6 sm:p-8 space-y-6 text-[#0B1F3A]">
            <form onSubmit={handleTrack} className="rounded-xl border-2 border-[#E2B83B] bg-[#FFFDF5] p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <label className="sm:col-span-5 space-y-1.5 text-sm">
                <span className="block font-extrabold text-[#0B1F3A]">
                  {t(lang, 'رقم التسجيل', 'Numéro de dossier')}
                </span>
                <input
                  required
                  type="text"
                  dir="ltr"
                  placeholder="DS-2026-1001"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                />
              </label>
              <label className="sm:col-span-4 space-y-1.5 text-sm">
                <span className="block font-extrabold text-[#0B1F3A]">
                  {t(lang, 'البريد الإلكتروني أو الهاتف', 'Email ou téléphone')}
                </span>
                <input
                  required
                  type="text"
                  dir="ltr"
                  value={trackContact}
                  onChange={(e) => setTrackContact(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-400 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B0A06] placeholder:text-slate-500 focus:outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#D4A017]/30"
                />
              </label>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={trackLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-sm font-extrabold text-[#F4CA4E] hover:bg-[#132F56] disabled:opacity-50 cursor-pointer"
                >
                  <FileSearch className="h-4 w-4" />
                  <span>{t(lang, 'بحث', 'Vérifier')}</span>
                </button>
              </div>
            </form>

            {trackError && (
              <div className="rounded-xl border-2 border-rose-500 bg-rose-50 px-4 py-3 text-sm text-rose-800 font-bold">
                {trackError}
              </div>
            )}

            {trackResult && (
              <div className="rounded-xl border-2 border-[#D4A017] bg-[#FFFBF0] p-6 space-y-3 text-sm text-[#0B1F3A] shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#E2B83B]/70">
                  <div>
                    <p className="text-xs font-bold text-slate-600">{t(lang, 'رقم الملف', 'Dossier')}</p>
                    <p className="font-mono font-extrabold text-[#0B1F3A] text-base">
                      {trackResult.registrationNumber}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-3 py-1 text-xs font-bold border border-black/10 ${REG_STATUS_LABELS[trackResult.status].cls}`}
                  >
                    {lang === 'ar'
                      ? REG_STATUS_LABELS[trackResult.status].ar
                      : REG_STATUS_LABELS[trackResult.status].fr}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="font-semibold text-slate-700">{t(lang, 'المتكون:', 'Apprenant :')}</span>{' '}
                    <span className="font-extrabold text-[#0B1F3A]">{trackResult.studentName}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">{t(lang, 'الدورة:', 'Session :')}</span>{' '}
                    <span className="font-extrabold text-[#0B1F3A]">{trackResult.periodRequested}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="font-semibold text-slate-700">{t(lang, 'التخصص:', 'Spécialité :')}</span>{' '}
                    <span className="font-extrabold text-[#0B1F3A]">
                      {lang === 'ar' ? trackResult.specialtyNameAr : trackResult.specialtyNameFr}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">{t(lang, 'تاريخ الإرسال:', 'Soumis le :')}</span>{' '}
                    <span className="tabular-nums font-bold text-[#0B1F3A]">{formatDate(trackResult.submittedAt, lang)}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">{t(lang, 'طريقة الدفع:', 'Paiement :')}</span>{' '}
                    <span className="font-extrabold text-[#0B1F3A]">
                      {PAYMENT_METHOD_LABELS[trackResult.paymentMethod][lang]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-700">{t(lang, 'حالة الدفع:', 'Statut paiement :')}</span>
                    <span
                      className={`rounded-md px-2.5 py-0.5 text-xs font-bold border border-black/10 ${PAYMENT_STATUS_LABELS[trackResult.paymentStatus].cls}`}
                    >
                      {PAYMENT_STATUS_LABELS[trackResult.paymentStatus][lang]}
                    </span>
                    {trackResult.hasReceipt && (
                      <span className="text-xs font-extrabold text-emerald-700">
                        {t(lang, '· تم إرفاق الوصل', '· Reçu joint')}
                      </span>
                    )}
                  </div>
                  {trackResult.paymentReference && (
                    <div>
                      <span className="font-semibold text-slate-700">{t(lang, 'مرجع العملية:', 'Référence :')}</span>{' '}
                      <span className="font-mono font-extrabold text-[#0B1F3A]">{trackResult.paymentReference}</span>
                    </div>
                  )}
                  {trackResult.adminNotes && (
                    <div className="sm:col-span-2 pt-2 border-t border-[#E2B83B]/70">
                      <span className="font-extrabold text-[#0B1F3A]">
                        {t(lang, 'ملاحظة الإدارة:', "Note de l'administration :")}
                      </span>{' '}
                      <span className="font-medium text-slate-800">{trackResult.adminNotes}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
