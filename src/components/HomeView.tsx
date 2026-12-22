import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { OFFICIAL_CCP_INFO, formatDate, t } from '../lib/i18n';
import {
  FEATURED_LISTED_SPECIALTIES,
  OFFICIAL_23_DOMAINS,
  OFFICIAL_CONTACT,
  OFFICIAL_FEATURED_POSTERS,
  OFFICIAL_GALLERY,
  OFFICIAL_LOGO_URL,
  OFFICIAL_OFFERS,
  type OfficialOffer,
} from '../data/officialOffers';
import type {
  AnnouncementItem,
  PublicStats,
  SessionItem,
} from '../types/app';

export const HomeView: React.FC = () => {
  const { lang, navigate } = useApp();
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const [stats, setStats] = useState<PublicStats | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [officialSpecIds, setOfficialSpecIds] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<PublicStats>('/api/public/stats'),
      apiFetch<{ items: SessionItem[] }>('/api/public/sessions'),
      apiFetch<{ items: AnnouncementItem[] }>('/api/public/announcements'),
      apiFetch<{ items: Array<{ id: number; code: string }> }>('/api/public/specialties?search=OFF-&limit=30'),
    ])
      .then(([st, se, an, off]) => {
        if (!active) return;
        setStats(st);
        setSessions(se.items.slice(0, 6));
        setAnnouncements(an.items.slice(0, 4));
        const map: Record<string, number> = {};
        for (const item of off.items) {
          map[item.code] = item.id;
        }
        setOfficialSpecIds(map);
      })
      .catch((err) => {
        console.error('Home load error:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cqpOffers = OFFICIAL_OFFERS.filter((o) => o.diplomaGroup === 'cqp');
  const capOffers = OFFICIAL_OFFERS.filter((o) => o.diplomaGroup === 'cap');
  const btsOffers = OFFICIAL_OFFERS.filter((o) => o.diplomaGroup === 'bts');

  const renderOfferCard = (offer: OfficialOffer) => (
    <article
      key={offer.id}
      className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-[#D4A017] transition-colors h-full"
    >
      {offer.image && (
        <div className="relative h-64 w-full overflow-hidden bg-[#061325]">
          {offer.imageFit === 'contain' ? (
            <>
              <img
                src={offer.image}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-45"
              />
              <img
                src={offer.image}
                alt={lang === 'ar' ? offer.titleAr : offer.titleFr}
                referrerPolicy="no-referrer"
                className="relative z-10 h-full w-full object-contain object-center p-2"
              />
            </>
          ) : (
            <img
              src={offer.image}
              alt={lang === 'ar' ? offer.titleAr : offer.titleFr}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
          )}
        </div>
      )}
      <div className="p-6 flex-1 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="text-xs font-bold text-[#A6780C] flex flex-wrap items-center gap-2">
            <span>{offer.diplomaGroup.toUpperCase()}</span>
            <span aria-hidden="true">·</span>
            <span>{t(lang, 'دورة فيفري 2027', 'Session Février 2027')}</span>
          </div>

          <h3 className="text-lg font-extrabold text-[#0B1F3A]">
            {lang === 'ar' ? offer.titleAr : offer.titleFr}
          </h3>

          <dl className="space-y-2 text-sm text-slate-700 pt-2 border-t border-slate-100">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-slate-500 text-xs shrink-0">{t(lang, 'المدة', 'Durée')}</dt>
              <dd className="font-semibold text-[#0B1F3A] text-end tabular-nums">
                {lang === 'ar' ? offer.durationAr : offer.durationFr}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-slate-500 text-xs shrink-0">{t(lang, 'الوتيرة', 'Rythme')}</dt>
              <dd className="font-semibold text-[#0B1F3A] text-end">
                {lang === 'ar' ? offer.scheduleAr : offer.scheduleFr}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-slate-500 text-xs shrink-0">{t(lang, 'التكلفة', 'Tarif')}</dt>
              <dd className="font-extrabold text-[#A6780C] text-end tabular-nums">
                {lang === 'ar' ? offer.priceAr : offer.priceFr}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-slate-500 text-xs shrink-0">{t(lang, 'المستوى', 'Niveau')}</dt>
              <dd className="font-medium text-slate-700 text-end">
                {lang === 'ar' ? offer.levelAr : offer.levelFr}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-slate-600 bg-[#F4F6F9] rounded-lg px-3 py-2">
            {lang === 'ar' ? offer.awardingBodyAr : offer.awardingBodyFr}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {t(lang, 'لا تؤثر على منحة البطالة', 'Compatible chômage')}
          </span>
          <button
            type="button"
            onClick={() =>
              navigate('register', {
                category: offer.category,
                specialtyId: officialSpecIds[offer.dbCode],
              })
            }
            className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-bold text-[#F2D982] hover:bg-[#112D54] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {t(lang, 'سجّل الآن', "S'inscrire")}
          </button>
        </div>
      </div>
    </article>
  );

  return (
    <div className="bg-white">
      {/* HERO SECTION */}
      <section className="relative bg-[#0B1F3A] text-white overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #D4A017 0%, transparent 45%), radial-gradient(circle at 85% 75%, #1A3F72 0%, transparent 50%)',
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Text & 4 Prominent Actions */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <div className="flex items-center gap-4">
                <img
                  src={OFFICIAL_LOGO_URL}
                  alt="The Doctors School"
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl border border-[#D4A017]/60 object-cover bg-[#061325] shrink-0"
                />
                <div className="space-y-1">
                  <p className="text-sm sm:text-base font-extrabold text-[#F2D982]">
                    {t(lang, OFFICIAL_CONTACT.sessionTitleAr, OFFICIAL_CONTACT.sessionTitleFr)}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-200">
                    {t(
                      lang,
                      'مدرسة الدكاترة – معتمدة وفق المرسوم التنفيذي رقم 04/2024',
                      'ÉCOLE DES DOCTEURS – Agréée (Décret exécutif n° 04/2024)',
                    )}
                  </p>
                </div>
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {t(
                  lang,
                  'السنة المهنية 2027 – منصة مدرسة الدكاترة للتكوين المهني',
                  'Année Professionnelle 2027 – DOCTORS SCHOOL',
                )}
              </h1>

              <p className="text-base text-slate-200 leading-relaxed max-w-2xl">
                {t(
                  lang,
                  'أكثر من 300 تخصص معتمد من شهادة التكوين إلى غاية شهادة تقني سامي (CQP · CAP · BTS) بشهادات تسلم من طرف مراكز التكوين المهني والمعهد CFA شحاني بشير.',
                  "Plus de 300 spécialités agréées du certificat de formation jusqu'au Technicien Supérieur (CQP · CAP · BTS) délivrés par les CFPA et l'institut CFA Chahani Bachir.",
                )}
              </p>

              <p className="inline-flex items-center gap-2 text-sm font-bold text-[#F2D982]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {t(lang, OFFICIAL_CONTACT.unemploymentNoteAr, OFFICIAL_CONTACT.unemploymentNoteFr)}
                </span>
              </p>

              {/* Primary CTA + 3 Role Entry Buttons */}
              <div className="pt-1 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-lg bg-[#D4A017] px-7 py-3.5 text-sm sm:text-base font-extrabold text-[#0B1F3A] hover:bg-[#E9C144] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="h-5 w-5 shrink-0" />
                    <span>{t(lang, 'التسجيل الإلكتروني الجديد', 'Nouvelle inscription en ligne')}</span>
                    <ArrowIcon className="h-4 w-4 shrink-0" />
                  </button>
                  <a
                    href="tel:0659282851"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4A017]/60 px-5 py-3.5 text-sm font-mono font-bold text-[#F2D982] hover:bg-white/10 transition-colors tabular-nums"
                    dir="ltr"
                  >
                    <Phone className="h-4 w-4" />
                    0659.28.28.51
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 max-w-2xl">
                  <button
                    type="button"
                    onClick={() => navigate('auth', { role: 'admin' })}
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#D4A017]/50 bg-[#112D54] px-4 py-3 text-sm font-bold text-white hover:border-[#F2D982] hover:bg-[#1A3F72] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#F2D982] shrink-0" />
                    <span>{t(lang, 'دخول المسؤول', 'Espace Admin')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('auth', { role: 'student' })}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:border-[#F2D982] hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <GraduationCap className="h-4 w-4 text-[#F2D982] shrink-0" />
                    <span>{t(lang, 'دخول المتكون', 'Espace Apprenant')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('auth', { role: 'teacher' })}
                    className="flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:border-[#F2D982] hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <UserCheck className="h-4 w-4 text-[#F2D982] shrink-0" />
                    <span>{t(lang, 'دخول الأستاذ', 'Espace Formateur')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Official School Hero Banner */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-[#D4A017]/50 bg-[#061325] shadow-lg">
                <img
                  src="/assets/aistudio/photo_2026-12-21_04-40-06_5ff5a214.jpg"
                  alt="مدرسة الدكاترة للتكوين والتعليم – The Doctors School"
                  referrerPolicy="no-referrer"
                  className="block w-full h-auto object-contain"
                />
                <div className="bg-[#061325] border-t border-[#D4A017]/30 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-bold text-[#F2D982]">
                    {t(lang, 'مدرسة الدكاترة – حي علي مهني', 'DOCTORS SCHOOL – Cité Ali Mhenni')}
                  </p>
                  <p className="text-xs text-slate-200 tabular-nums font-mono" dir="ltr">
                    0697.67.68.32 · 0556.51.91.22 · 0659.61.61.52
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH KPI STATISTICS BAR */}
      <section className="bg-[#F4F6F9] border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div className="space-y-1">
              <p className="text-3xl font-extrabold text-[#0B1F3A] tabular-nums font-mono">
                {stats ? `${stats.totalSpecialties}+` : loading ? '...' : '334+'}
              </p>
              <p className="text-sm font-semibold text-slate-600">
                {t(lang, 'تخصص مهني متوفر', 'Spécialités disponibles')}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-3xl font-extrabold text-[#0B1F3A] tabular-nums font-mono">23</p>
              <p className="text-sm font-semibold text-slate-600">
                {t(lang, 'مجال تكويني معتمد', 'Domaines de formation')}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-3xl font-extrabold text-[#0B1F3A] tabular-nums font-mono">
                {stats ? stats.openSessions : loading ? '...' : '14'}
              </p>
              <p className="text-sm font-semibold text-slate-600">
                {t(lang, 'دورات فيفري 2027 المفتوحة', 'Sessions Février 2027')}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-3xl font-extrabold text-[#0B1F3A] tabular-nums font-mono">
                {stats ? stats.totalStudents : loading ? '...' : '0'}
              </p>
              <p className="text-sm font-semibold text-slate-600">
                {t(lang, 'متكون مسجل بالمنصة', 'Apprenants inscrits')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* OFFICIAL FEBRUARY 2027 OFFERS — ORGANIZED IN 3 MATCHED SECTIONS */}
      <section id="offers-section" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-14">
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <p className="text-xs font-bold text-[#A6780C]">
            {t(lang, 'السنة المهنية 2027 · دورة فيفري 2027', 'Année Professionnelle 2027 · Février 2027')}
          </p>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B1F3A]">
            {t(lang, 'العروض الرسمية المفتوحة للتسجيل', 'Offres officielles ouvertes aux inscriptions')}
          </h2>
          <p className="text-sm text-slate-600">
            {t(
              lang,
              'جميع الدورات منظمة ومعتمدة من وزارة التكوين والتعليم المهنيين ولا تؤثر على منحة البطالة.',
              "Toutes nos formations sont officielles et n'affectent pas l'allocation chômage.",
            )}
          </p>
        </div>

        {/* 1. CQP */}
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-xl font-extrabold text-[#0B1F3A]">
                {t(lang, '01. شهادة التأهيل المهني (CQP)', '01. Certificat de Qualification Professionnelle (CQP)')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  lang,
                  'ملاحظة: الشهادة تُسَلَّم من طرف مركز التكوين المهني · كل المستويات مقبولة',
                  'Certificat délivré par le CFPA · Tous niveaux acceptés',
                )}
              </p>
            </div>
            <span className="text-xs font-bold text-[#A6780C]">
              {t(lang, 'دورة فيفري 2027', 'Session Février 2027')}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {cqpOffers.map(renderOfferCard)}
          </div>
        </div>

        {/* 2. CAP & BTS side-by-side aligned */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* CAP */}
          <div className="lg:col-span-4 space-y-5">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="text-xl font-extrabold text-[#0B1F3A]">
                {t(lang, '02. شهادة الكفاءة المهنية (CAP)', '02. Certificat CAP')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  lang,
                  'الشهادة تُسَلَّم من طرف مركز التكوين المهني',
                  'Délivré par le CFPA',
                )}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6">
              {capOffers.map(renderOfferCard)}
            </div>
          </div>

          {/* BTS */}
          <div className="lg:col-span-8 space-y-5">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="text-xl font-extrabold text-[#0B1F3A]">
                {t(lang, '03. تقني سامي (BTS)', '03. Technicien Supérieur (BTS)')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  lang,
                  'ملاحظة: الشهادة تُسَلَّم من طرف المعهد CFA شحاني بشير',
                  "Diplôme délivré par l'institut CFA Chahani Bachir",
                )}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {btsOffers.map(renderOfferCard)}
            </div>
          </div>
        </div>

        {/* 4. Featured Intensive & Highlighted Programs Posters */}
        <div className="space-y-5 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-xl font-extrabold text-[#0B1F3A]">
                {t(lang, '04. دورات مكثفة وبرامج مميزة', '04. Formations intensives & programmes phares')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t(
                  lang,
                  'إعلانات رسمية وبرامج تطبيقية معتمدة ومفتوحة للتسجيل الفوري',
                  'Programmes officiels et sessions intensives ouverts aux inscriptions',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('specialties', { category: 'all' })}
              className="text-xs font-bold text-[#A6780C] hover:underline cursor-pointer whitespace-nowrap"
            >
              {t(lang, 'عرض جميع التخصصات', 'Voir tout le catalogue')}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {OFFICIAL_FEATURED_POSTERS.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:border-[#D4A017] transition-colors h-full"
              >
                <div className="relative h-72 w-full overflow-hidden bg-[#061325]">
                  <img
                    src={item.image}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-45"
                  />
                  <img
                    src={item.image}
                    alt={lang === 'ar' ? item.titleAr : item.titleFr}
                    referrerPolicy="no-referrer"
                    className="relative z-10 h-full w-full object-contain object-center p-2"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-[#A6780C]">
                      {lang === 'ar' ? item.badgeAr : item.badgeFr}
                    </p>
                    <h4 className="text-base font-extrabold text-[#0B1F3A]">
                      {lang === 'ar' ? item.titleAr : item.titleFr}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {lang === 'ar' ? item.subtitleAr : item.subtitleFr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('specialties', {
                        category: item.actionCategory,
                        domain: '',
                        search: item.searchKeyword,
                      })
                    }
                    className="w-full rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-xs font-bold text-[#F2D982] hover:bg-[#112D54] transition-colors cursor-pointer"
                  >
                    {t(lang, 'استكشف وسجّل الآن', 'Découvrir & s’inscrire')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* REAL PHOTO GALLERY — GRADUATION & FIELD TRAINING */}
      <section className="bg-[#F4F6F9] py-16 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#A6780C]">
                {t(lang, 'من واقع التكوين الميداني وحفلات التخرج', 'Vie de l’école & cérémonies')}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
                {t(lang, 'معرض صور مدرسة الدكاترة', 'Galerie officielle DOCTORS SCHOOL')}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Award className="h-4 w-4 text-[#D4A017]" />
              <span>{t(lang, 'دفعات متخرجة بشهادات معتمدة', 'Promotions certifiées')}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {OFFICIAL_GALLERY.map((photo, idx) => (
              <figure
                key={photo.src}
                className={`bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col ${
                  idx === 0 ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div className={`${idx === 0 ? 'h-72 sm:h-80' : 'h-64'} w-full overflow-hidden bg-[#061325]`}>
                  <img
                    src={photo.src}
                    alt={lang === 'ar' ? photo.titleAr : photo.titleFr}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <figcaption className="p-5 space-y-1">
                  <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                    {lang === 'ar' ? photo.titleAr : photo.titleFr}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'ar' ? photo.captionAr : photo.captionFr}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 23 OFFICIAL DOMAINS & COMPLETE LISTED SPECIALTIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#A6780C]">
              {t(lang, 'التخصصات المتوفرة (+300 تخصص)', 'Catalogue complet (+300 spécialités)')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
              {t(lang, 'المجالات التكوينية الـ 23 المعتمدة', 'Les 23 domaines de formation couverts')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('specialties', { category: 'all' })}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-bold text-[#F2D982] hover:bg-[#112D54] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{t(lang, 'البحث في جميع التخصصات', 'Rechercher dans le catalogue')}</span>
            <ArrowIcon className="h-4 w-4" />
          </button>
        </div>

        {/* 23 Domains clean grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {OFFICIAL_23_DOMAINS.map((dom, idx) => (
            <button
              key={dom.ar}
              type="button"
              onClick={() =>
                navigate('specialties', {
                  category: 'all',
                  search: '',
                  domain: lang === 'ar' ? dom.ar : dom.fr,
                })
              }
              className="text-start rounded-lg border border-slate-200 bg-white hover:border-[#D4A017] px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-4 w-4 text-[#D4A017] shrink-0" />
                <span className="text-sm font-bold text-[#0B1F3A] truncate">
                  {lang === 'ar' ? dom.ar : dom.fr}
                </span>
              </span>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
            </button>
          ))}
        </div>

        {/* Listed Specialties Overview */}
        <div className="bg-[#F4F6F9] rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#0B1F3A]">
                {t(
                  lang,
                  'قائمة أبرز التخصصات (من شهادة تكوين إلى تقني سامي)',
                  'Spécialités phares (du certificat de formation au BTS)',
                )}
              </h3>
              <p className="text-xs text-slate-600">
                {t(
                  lang,
                  'وغيرها من التخصصات المطلوبة في عالم الشغل والمقاولاتية.',
                  'Et bien d’autres métiers recherchés sur le marché du travail et l’entrepreneuriat.',
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="rounded-lg bg-[#D4A017] px-4 py-2 text-xs font-extrabold text-[#0B1F3A] hover:bg-[#E9C144] cursor-pointer whitespace-nowrap shrink-0"
            >
              {t(lang, 'سجّل في تخصصك', 'S’inscrire')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-2.5 text-sm">
            {FEATURED_LISTED_SPECIALTIES.map((specName) => (
              <button
                key={specName}
                type="button"
                onClick={() =>
                  navigate('specialties', {
                    category: 'all',
                    domain: '',
                    search: specName,
                  })
                }
                className="flex items-center gap-2 text-start text-[#0B1F3A] hover:text-[#A6780C] transition-colors cursor-pointer"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#D4A017] shrink-0" aria-hidden="true" />
                <span className="font-medium leading-snug">{specName}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING SESSIONS & ANNOUNCEMENTS */}
      <section id="sessions-section" className="bg-[#F4F6F9] py-16 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#A6780C]">
                {t(lang, 'الرزنامة التكوينية – 2027', 'Calendrier 2027')}
              </p>
              <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
                {t(lang, 'دورات فيفري 2027 المفتوحة للتسجيل', 'Sessions Février 2027 ouvertes')}
              </h2>
            </div>

            {sessions.length === 0 ? (
              <p className="text-sm text-slate-500 bg-white border border-slate-200 rounded-xl p-6">
                {t(lang, 'جاري تحميل الدورات المبرمجة...', 'Chargement des sessions...')}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 bg-white rounded-xl border border-slate-200 overflow-hidden">
                {sessions.map((sess) => (
                  <div key={sess.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                        {lang === 'ar' ? sess.titleAr : sess.titleFr}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 text-[#D4A017]" />
                          {sess.startDate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#D4A017]" />
                          {sess.scheduleInfo}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('register', {
                          category: sess.category || 'qualif',
                          specialtyId: sess.specialtyId,
                        })
                      }
                      className="rounded-lg border border-[#0B1F3A] px-4 py-2 text-xs font-bold text-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-[#F2D982] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t(lang, 'حجز مقعد', 'Réserver')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#A6780C]">
                {t(lang, 'الأخبار والمستجدات', 'Actualités')}
              </p>
              <h2 className="text-2xl font-extrabold text-[#0B1F3A]">
                {t(lang, 'آخر الإعلانات الرسمية', 'Dernières annonces')}
              </h2>
            </div>

            <div className="space-y-4">
              {announcements.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600 space-y-2">
                  <p className="font-bold text-[#0B1F3A]">
                    {t(lang, OFFICIAL_CONTACT.sessionTitleAr, OFFICIAL_CONTACT.sessionTitleFr)}
                  </p>
                  <p>
                    {t(
                      lang,
                      'التسجيلات مفتوحة في شهادات CQP وCAP وBTS. دوراتنا لا تؤثر على منحة البطالة.',
                      "Inscriptions ouvertes pour CQP, CAP et BTS. Compatible avec l'allocation chômage.",
                    )}
                  </p>
                </div>
              ) : (
                announcements.map((ann) => (
                  <article key={ann.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-semibold text-[#A6780C]">
                        {ann.isPinned ? t(lang, 'إعلان هام', 'À la une') : t(lang, 'إعلان إداري', 'Annonce')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDate(ann.createdAt, lang)}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#0B1F3A]">
                      {lang === 'ar' ? ann.titleAr : ann.titleFr}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {lang === 'ar' ? ann.bodyAr : ann.bodyFr}
                    </p>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT, ADDRESS & REGISTRATION CALLOUT */}
      <section id="contact-section" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-xl bg-[#0B1F3A] text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-bold text-[#F2D982]">
              {t(lang, OFFICIAL_CONTACT.sessionTitleAr, OFFICIAL_CONTACT.sessionTitleFr)}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              {t(lang, 'نسعد بخدمتكم والاستفسار والتسجيل', 'Contact, adresse & inscriptions')}
            </h2>
            <p className="text-sm text-slate-200 flex items-start gap-2 leading-relaxed">
              <MapPin className="h-5 w-5 text-[#D4A017] shrink-0 mt-0.5" />
              <span>{lang === 'ar' ? OFFICIAL_CONTACT.addressAr : OFFICIAL_CONTACT.addressFr}</span>
            </p>
            <p className="text-sm font-bold text-[#F2D982] flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#D4A017] shrink-0" />
              <span>{t(lang, OFFICIAL_CONTACT.unemploymentNoteAr, OFFICIAL_CONTACT.unemploymentNoteFr)}</span>
            </p>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm font-mono tabular-nums" dir="ltr">
              <a
                href="tel:0659282851"
                className="flex flex-col items-start rounded-lg bg-[#D4A017]/20 border border-[#D4A017]/50 px-4 py-3 text-[#F2D982] hover:bg-[#D4A017]/30 transition-colors"
              >
                <span className="text-[11px] font-sans text-slate-200">{t(lang, 'للتسجيل', 'Inscription')}</span>
                <span className="font-bold">0659.28.28.51</span>
              </a>
              {OFFICIAL_CONTACT.phones.map((num) => (
                <a
                  key={num}
                  href={`tel:${num.replace(/\./g, '')}`}
                  className="flex flex-col items-start rounded-lg bg-white/10 px-4 py-3 text-white hover:bg-white/20 transition-colors"
                >
                  <span className="text-[11px] font-sans text-slate-300">{t(lang, 'استفسار', 'Info')}</span>
                  <span className="font-bold">{num}</span>
                </a>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4A017] px-6 py-3.5 text-sm font-extrabold text-[#0B1F3A] hover:bg-[#E9C144] transition-colors cursor-pointer"
            >
              <span>{t(lang, 'سجّل إلكترونياً الآن – دورة فيفري 2027', 'S’inscrire en ligne – Février 2027')}</span>
              <ArrowIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Official Electronic Payment / BaridiMob Details */}
          <div className="lg:col-span-12 border-t border-white/15 pt-6">
            <div className="rounded-xl bg-gradient-to-br from-[#C8940E] via-[#B8860B] to-[#9E6E04] border border-white/30 p-5 text-white grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-4 space-y-1">
                <p className="inline-flex items-center gap-2 text-sm font-extrabold text-white">
                  <CreditCard className="h-4 w-4" />
                  <span>{t(lang, 'معلومات الدفع الإلكتروني (BaridiMob / CCP)', 'Paiement électronique (BaridiMob / CCP)')}</span>
                </p>
                <p className="text-xs text-white/90">
                  {t(lang, 'رقم بريد مدرسة الدكاترة الرسمي', 'Compte postal officiel de l’école')}
                </p>
              </div>
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="sm:col-span-2 rounded-lg bg-black/25 border border-white/30 px-3.5 py-2">
                  <p className="text-white/85">{t(lang, 'RIP / بريدي موب', 'RIP / BaridiMob')}</p>
                  <p className="font-mono font-extrabold text-white text-sm tabular-nums break-all" dir="ltr">
                    {OFFICIAL_CCP_INFO.rip}
                  </p>
                </div>
                <div className="rounded-lg bg-black/25 border border-white/30 px-3.5 py-2">
                  <p className="text-white/85">CCP / Clé</p>
                  <p className="font-mono font-extrabold text-white tabular-nums" dir="ltr">
                    {OFFICIAL_CCP_INFO.account} / {OFFICIAL_CCP_INFO.key}
                  </p>
                </div>
                <div className="rounded-lg bg-black/25 border border-white/30 px-3.5 py-2">
                  <p className="text-white/85">{t(lang, 'صاحب الحساب والهاتف', 'Titulaire & Tél')}</p>
                  <p className="font-extrabold text-white" dir="ltr">{OFFICIAL_CCP_INFO.ownerName}</p>
                  <p className="font-mono text-white/95 tabular-nums" dir="ltr">{OFFICIAL_CCP_INFO.phone}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
