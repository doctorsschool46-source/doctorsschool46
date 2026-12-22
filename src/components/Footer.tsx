import React from 'react';
import {
  Phone,
  ShieldCheck,
  Mail,
  MapPin,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  UserCheck,
  Lock,
  CreditCard,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';
import { OFFICIAL_CONTACT } from '../data/officialOffers';
import { OFFICIAL_CCP_INFO, t } from '../lib/i18n';

export const Footer: React.FC = () => {
  const { lang, navigate } = useApp();
  const ArrowIcon = lang === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <footer className="bg-[#0B1F3A] text-slate-100 border-t-4 border-[#D4A017]">
      {/* Main Footer Content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-14 space-y-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Identity & Accreditation */}
          <div className="lg:col-span-4 space-y-4">
            <BrandMark variant="light" />
            <p className="text-sm font-extrabold text-[#F2D982]">
              مدرسة الدكاترة للتكوين والتعليم · ÉCOLE DES DOCTEURS
            </p>
            <p className="text-sm leading-relaxed text-slate-200">
              {t(
                lang,
                'مؤسسة تكوينية خاصة معتمدة من وزارة التكوين والتعليم المهنيين وفق المرسوم التنفيذي رقم 04/2024 المؤرخ في أوت 2024.',
                "Établissement privé agréé par le Ministère de la Formation et de l'Enseignement Professionnels (Décret exécutif n° 04/2024).",
              )}
            </p>
            <div className="space-y-2 rounded-xl border border-[#D4A017]/50 bg-[#07162B] p-3.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#F2D982]">
                <ShieldCheck className="h-4 w-4 text-[#D4A017] shrink-0" />
                <span>{t(lang, 'مرسوم تنفيذي رقم 04/2024', 'Décret exécutif n° 04/2024')}</span>
              </div>
              <div className="flex items-center gap-2 font-semibold text-white">
                <CheckCircle2 className="h-4 w-4 text-[#D4A017] shrink-0" />
                <span>{t(lang, OFFICIAL_CONTACT.unemploymentNoteAr, OFFICIAL_CONTACT.unemploymentNoteFr)}</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-extrabold text-[#F2D982] pb-2 border-b-2 border-[#D4A017]/60">
              {t(lang, 'روابط سريعة', 'Navigation')}
            </h3>
            <ul className="space-y-2.5 text-sm font-medium">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="inline-flex items-center gap-1.5 text-slate-100 hover:text-[#F2D982] transition-colors cursor-pointer"
                >
                  <ArrowIcon className="h-3.5 w-3.5 text-[#D4A017] shrink-0" />
                  <span>{t(lang, 'الصفحة الرئيسية', 'Accueil')}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('specialties', { category: 'all' })}
                  className="inline-flex items-center gap-1.5 text-slate-100 hover:text-[#F2D982] transition-colors cursor-pointer"
                >
                  <ArrowIcon className="h-3.5 w-3.5 text-[#D4A017] shrink-0" />
                  <span>{t(lang, 'دليل التخصصات (+300)', 'Catalogue (+300)')}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="inline-flex items-center gap-1.5 text-slate-100 hover:text-[#F2D982] transition-colors cursor-pointer"
                >
                  <ArrowIcon className="h-3.5 w-3.5 text-[#D4A017] shrink-0" />
                  <span>{t(lang, 'التسجيل الإلكتروني', 'Inscription en ligne')}</span>
                </button>
              </li>
            </ul>
          </div>

          {/* User Portals */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-extrabold text-[#F2D982] pb-2 border-b-2 border-[#D4A017]/60">
              {t(lang, 'فضاءات الحسابات', 'Espaces')}
            </h3>
            <ul className="space-y-2.5 text-sm font-medium">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auth', { role: 'student' })}
                  className="inline-flex items-center gap-2 text-slate-100 hover:text-[#F2D982] transition-colors cursor-pointer"
                >
                  <GraduationCap className="h-4 w-4 text-[#D4A017] shrink-0" />
                  <span>{t(lang, 'دخول المتكون', 'Espace Apprenant')}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auth', { role: 'teacher' })}
                  className="inline-flex items-center gap-2 text-slate-100 hover:text-[#F2D982] transition-colors cursor-pointer"
                >
                  <UserCheck className="h-4 w-4 text-[#D4A017] shrink-0" />
                  <span>{t(lang, 'دخول الأستاذ', 'Espace Formateur')}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auth', { role: 'admin' })}
                  className="inline-flex items-center gap-2 text-slate-100 hover:text-[#F2D982] transition-colors cursor-pointer"
                >
                  <Lock className="h-4 w-4 text-[#D4A017] shrink-0" />
                  <span>{t(lang, 'دخول المسؤول', 'Espace Admin')}</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Official Contact */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-sm font-extrabold text-[#F2D982] pb-2 border-b-2 border-[#D4A017]/60">
              {t(lang, 'العنوان والاتصال الرسمي', 'Adresse & contact officiel')}
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5 text-slate-100 leading-relaxed">
                <MapPin className="h-4 w-4 text-[#D4A017] shrink-0 mt-1" />
                <span>{lang === 'ar' ? OFFICIAL_CONTACT.addressAr : OFFICIAL_CONTACT.addressFr}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={`tel:${OFFICIAL_CONTACT.registrationPhone.replace(/\./g, '')}`}
                  className="flex flex-col rounded-lg border border-[#D4A017]/55 bg-[#122B4E] px-3 py-2 hover:bg-[#173660] transition-colors"
                >
                  <span className="text-[11px] font-bold text-[#F2D982]">
                    {t(lang, 'هاتف التسجيلات', 'Inscriptions')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white tabular-nums mt-0.5" dir="ltr">
                    <Phone className="h-3.5 w-3.5 text-[#D4A017] shrink-0" />
                    {OFFICIAL_CONTACT.registrationPhone}
                  </span>
                </a>

                {OFFICIAL_CONTACT.phones.map((num) => (
                  <a
                    key={num}
                    href={`tel:${num.replace(/\./g, '')}`}
                    className="flex flex-col rounded-lg border border-white/15 bg-[#07162B] px-3 py-2 hover:border-[#D4A017]/60 transition-colors"
                  >
                    <span className="text-[11px] font-semibold text-slate-300">
                      {t(lang, 'الإدارة والاستعلام', 'Administration')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white tabular-nums mt-0.5" dir="ltr">
                      <Phone className="h-3.5 w-3.5 text-[#D4A017] shrink-0" />
                      {num}
                    </span>
                  </a>
                ))}
              </div>

              <a
                href="mailto:camtebessa12@gmail.com"
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-100 hover:text-[#F2D982] transition-colors pt-1"
              >
                <Mail className="h-4 w-4 text-[#D4A017] shrink-0" />
                <span className="font-mono break-all" dir="ltr">camtebessa12@gmail.com</span>
              </a>
            </div>
          </div>
        </div>

        {/* Official Electronic Payment Strip */}
        <div className="rounded-xl border border-[#D4A017]/45 bg-[#07162B] px-5 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="h-9 w-9 rounded-lg bg-[#D4A017] text-[#0B1F3A] flex items-center justify-center shrink-0">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#F2D982]">
                  {t(lang, 'الدفع الإلكتروني / بريدي موب (BaridiMob)', 'Paiement électronique / BaridiMob')}
                </p>
                <p className="text-[11px] text-slate-200">
                  {t(lang, 'معلومات الحساب البريدي الرسمي للمدرسة', 'Coordonnées CCP officielles de l’école')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 w-full lg:w-auto">
              <div className="rounded-lg bg-[#0B1F3A] border border-white/15 px-3 py-2">
                <p className="text-[10px] font-bold text-[#F2D982] uppercase">RIP</p>
                <p className="text-xs font-mono font-bold text-white tabular-nums" dir="ltr">
                  {OFFICIAL_CCP_INFO.rip}
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1F3A] border border-white/15 px-3 py-2">
                <p className="text-[10px] font-bold text-[#F2D982] uppercase">CCP / Clé</p>
                <p className="text-xs font-mono font-bold text-white tabular-nums" dir="ltr">
                  {OFFICIAL_CCP_INFO.account} / {OFFICIAL_CCP_INFO.key}
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1F3A] border border-white/15 px-3 py-2">
                <p className="text-[10px] font-bold text-[#F2D982]">
                  {t(lang, 'صاحب الحساب', 'Titulaire')}
                </p>
                <p className="text-xs font-bold text-white truncate" dir="ltr">
                  {OFFICIAL_CCP_INFO.ownerName}
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1F3A] border border-white/15 px-3 py-2">
                <p className="text-[10px] font-bold text-[#F2D982]">
                  {t(lang, 'الهاتف', 'Téléphone')}
                </p>
                <p className="text-xs font-mono font-bold text-white tabular-nums" dir="ltr">
                  {OFFICIAL_CCP_INFO.phone}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="bg-[#061224] border-t border-[#D4A017]/35">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <p className="font-semibold text-slate-100 text-center sm:text-start">
            © {new Date().getFullYear()} DOCTORS SCHOOL ·{' '}
            <span className="text-[#F2D982]">
              {t(lang, 'السنة المهنية 2027', 'Année Professionnelle 2027')}
            </span>{' '}
            · {t(lang, 'جميع الحقوق محفوظة.', 'Tous droits réservés.')}
          </p>
          <p className="font-bold text-[#F2D982] text-center sm:text-end">
            {t(lang, OFFICIAL_CONTACT.unemploymentNoteAr, OFFICIAL_CONTACT.unemploymentNoteFr)}
          </p>
        </div>
      </div>
    </footer>
  );
};
