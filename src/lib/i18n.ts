import type {
  Lang,
  PaymentMethod,
  PaymentStatus,
  RegistrationStatus,
  SpecialtyStatus,
  TrainingType,
  UserRole,
} from '../types/app';

export const CATEGORY_LABELS: Record<TrainingType, { ar: string; fr: string; descAr: string; descFr: string }> = {
  ts: {
    ar: 'تقني سامي',
    fr: 'Technicien Supérieur',
    descAr: 'تكوين معمق لمدة 30 شهراً بشهادة دولة معتمدة للحاصلين على مستوى الثالثة ثانوي.',
    descFr: 'Formation diplômante de 30 mois accessible avec un niveau 3ème année secondaire.',
  },
  t: {
    ar: 'تقني',
    fr: 'Technicien',
    descAr: 'تكوين تطبيقي لمدة 24 شهراً يؤهل لسوق العمل بمستوى الثانية ثانوي.',
    descFr: 'Parcours pratique de 24 mois ouvert dès la 2ème année secondaire.',
  },
  qualif: {
    ar: 'التأهيل المهني',
    fr: 'Qualification Professionnelle',
    descAr: 'تكوين مهني مباشر لمدة 6 إلى 12 شهراً لإتقان حرفة ومهارة مطلوبة.',
    descFr: 'Apprentissage métier de 6 à 12 mois orienté employabilité immédiate.',
  },
  intensive: {
    ar: 'دورة تكوينية مكثفة',
    fr: 'Formation Intensive',
    descAr: 'دورات تطبيقية مكثفة (1 إلى 3 أشهر) مفتوحة للجميع بشهادات معتمدة.',
    descFr: 'Sessions intensives (1 à 3 mois) 100% pratiques avec attestation certifiée.',
  },
};

export const REG_STATUS_LABELS: Record<RegistrationStatus, { ar: string; fr: string; cls: string }> = {
  pending: { ar: 'قيد الانتظار', fr: 'En attente', cls: 'text-amber-700 bg-amber-50' },
  reviewing: { ar: 'قيد المعالجة', fr: 'En cours', cls: 'text-blue-700 bg-blue-50' },
  accepted: { ar: 'مقبول', fr: 'Accepté', cls: 'text-emerald-700 bg-emerald-50' },
  rejected: { ar: 'مرفوض', fr: 'Refusé', cls: 'text-rose-700 bg-rose-50' },
};

export const SPEC_STATUS_LABELS: Record<SpecialtyStatus, { ar: string; fr: string }> = {
  open: { ar: 'التسجيل مفتوح', fr: 'Inscriptions ouvertes' },
  upcoming: { ar: 'قريباً', fr: 'Bientôt disponible' },
  closed: { ar: 'مغلق مؤقتاً', fr: 'Clôturé' },
};

export const ROLE_LABELS: Record<UserRole, { ar: string; fr: string }> = {
  admin: { ar: 'المسؤول', fr: 'Administrateur' },
  teacher: { ar: 'الأستاذ / المكون', fr: 'Formateur' },
  student: { ar: 'المتكون', fr: 'Apprenant' },
};

export const OFFICIAL_CCP_INFO = {
  rip: '00799999001158682084',
  account: '11586820',
  key: '30',
  ownerName: 'Sami rabhallah',
  phone: '0697676832',
  formatted: '11586820 Clé 30',
  holderAr: 'مدرسة الدكاترة للتكوين والتعليم (DOCTORS SCHOOL)',
  holderFr: 'ÉCOLE DES DOCTEURS (DOCTORS SCHOOL)',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, { ar: string; fr: string }> = {
  in_person: { ar: 'الدفع في مقر المدرسة', fr: 'Paiement sur place' },
  baridimob: { ar: 'بريدي موب (BaridiMob)', fr: 'BaridiMob (CCP)' },
  electronic: { ar: 'دفع إلكتروني / تحويل CCP', fr: 'Paiement électronique / CCP' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, { ar: string; fr: string; cls: string }> = {
  unpaid: { ar: 'دفع عند الحضور', fr: 'À régler sur place', cls: 'text-slate-700 bg-slate-100' },
  pending_verification: { ar: 'بانتظار مراجعة الوصل', fr: 'Reçu en vérification', cls: 'text-amber-700 bg-amber-50' },
  paid: { ar: 'تم تأكيد الدفع', fr: 'Paiement vérifié', cls: 'text-emerald-700 bg-emerald-50' },
  rejected: { ar: 'وصل غير مقبول', fr: 'Reçu refusé', cls: 'text-rose-700 bg-rose-50' },
};

export function t(lang: Lang, ar: string, fr: string): string {
  return lang === 'ar' ? ar : fr;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(dateStr: string | null | undefined, lang: Lang): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
