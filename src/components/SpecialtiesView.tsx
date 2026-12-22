import React, { useCallback, useEffect, useState } from 'react';
import { Search, X, Calendar, Users, GraduationCap, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { CATEGORY_LABELS, SPEC_STATUS_LABELS, t } from '../lib/i18n';
import { resolveSpecialtyVisual } from '../data/officialOffers';
import type { SpecialtyItem, TrainingType } from '../types/app';

interface DomainOption {
  domainAr: string;
  domainFr: string;
  count: number;
}

export const SpecialtiesView: React.FC = () => {
  const {
    lang,
    catalogCategory,
    setCatalogCategory,
    catalogSearch: search,
    setCatalogSearch: setSearch,
    catalogDomain: domain,
    setCatalogDomain: setDomain,
    navigate,
  } = useApp();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SpecialtyItem[]>([]);
  const [domains, setDomains] = useState<DomainOption[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpec, setSelectedSpec] = useState<SpecialtyItem | null>(null);

  const loadSpecialties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '24',
      });
      if (catalogCategory !== 'all') params.set('category', catalogCategory);
      if (search.trim()) params.set('search', search.trim());
      if (domain) params.set('domain', domain);
      if (status) params.set('status', status);

      const res = await apiFetch<{
        items: SpecialtyItem[];
        total: number;
        totalPages: number;
        domains: DomainOption[];
      }>(`/api/public/specialties?${params.toString()}`);

      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      setDomains(res.domains);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load specialties');
    } finally {
      setLoading(false);
    }
  }, [catalogCategory, domain, page, search, status]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSpecialties();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadSpecialties]);

  const tabs: Array<{ key: TrainingType | 'all'; label: string }> = [
    { key: 'all', label: t(lang, 'الكل', 'Toutes') },
    { key: 'ts', label: t(lang, 'تقني سامي', 'TS') },
    { key: 't', label: t(lang, 'تقني', 'Technicien') },
    { key: 'qualif', label: t(lang, 'التأهيل المهني', 'Qualification') },
    { key: 'intensive', label: t(lang, 'دورات مكثفة', 'Intensives') },
  ];

  return (
    <div className="bg-[#F4F6F9] min-h-screen">
      {/* Banner */}
      <div className="bg-[#0B1F3A] text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs font-bold text-[#F2D982]">
            {t(lang, 'الدليل الرسمي للتخصصات – DOCTORS SCHOOL', 'Catalogue officiel – DOCTORS SCHOOL')}
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold">
            {t(lang, 'التخصصات والتكوينات المعتمدة', 'Spécialités et formations agréées')}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl tabular-nums">
            {t(
              lang,
              `يضم دليلنا حالياً ${total} تخصصاً مهنياً متاحاً للبحث والتصفية والتسجيل الإلكتروني المباشر.`,
              `${total} spécialités professionnelles disponibles pour la recherche et l'inscription en ligne.`,
            )}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
          {/* Category Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F4F6F9] p-1 rounded-lg w-fit">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setCatalogCategory(tab.key);
                  setPage(1);
                }}
                className={`px-3.5 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  catalogCategory === tab.key
                    ? 'bg-[#0B1F3A] text-[#F2D982]'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="h-4 w-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t(
                  lang,
                  'ابحث باسم التخصص أو الرمز (مثال: الإعلام الآلي، DS-001)...',
                  'Rechercher par nom ou code (ex: Informatique, DS-001)...',
                )}
                className="w-full rounded-lg border border-slate-200 bg-white ps-10 pe-4 py-2.5 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#D4A017]"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={domain}
                onChange={(e) => {
                  setDomain(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#D4A017]"
              >
                <option value="">{t(lang, 'جميع المجالات المهنية', 'Tous les domaines')}</option>
                {domains.map((d) => (
                  <option key={d.domainAr} value={lang === 'ar' ? d.domainAr : d.domainFr}>
                    {lang === 'ar' ? d.domainAr : d.domainFr} ({d.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:outline-none focus:border-[#D4A017]"
              >
                <option value="">{t(lang, 'جميع الحالات', 'Tous les statuts')}</option>
                <option value="open">{t(lang, 'التسجيل مفتوح', 'Ouvert')}</option>
                <option value="upcoming">{t(lang, 'قريباً', 'Bientôt')}</option>
                <option value="closed">{t(lang, 'مغلق', 'Clôturé')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Error state */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-52 rounded-xl bg-white border border-slate-200 p-6 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-3">
            <p className="text-base font-bold text-[#0B1F3A]">
              {t(lang, 'لم يتم العثور على تخصصات مطابقة للبحث.', 'Aucune spécialité trouvée.')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDomain('');
                setStatus('');
                setCatalogCategory('all');
                setPage(1);
              }}
              className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-bold text-[#F2D982] cursor-pointer"
            >
              {t(lang, 'إعادة ضبط الفلاتر', 'Réinitialiser')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((sp) => {
              const visual = resolveSpecialtyVisual(sp);
              return (
              <article
                key={sp.id}
                className="bg-white rounded-xl border border-slate-200 hover:border-[#D4A017] overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="relative h-48 w-full overflow-hidden bg-[#061325]">
                    {visual.isPoster ? (
                      <>
                        <img
                          src={visual.src}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-45"
                        />
                        <img
                          src={visual.src}
                          alt={lang === 'ar' ? sp.nameAr : sp.nameFr}
                          referrerPolicy="no-referrer"
                          className="relative z-10 h-full w-full object-contain object-center p-1.5"
                        />
                      </>
                    ) : (
                      <img
                        src={visual.src}
                        alt={lang === 'ar' ? sp.nameAr : sp.nameFr}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center"
                      />
                    )}
                  </div>
                  <div className="p-5 space-y-2.5">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono tabular-nums font-bold text-[#A6780C]">{sp.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {lang === 'ar'
                        ? CATEGORY_LABELS[sp.category].ar
                        : CATEGORY_LABELS[sp.category].fr}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        sp.registrationStatus === 'open'
                          ? 'text-emerald-700 font-semibold'
                          : sp.registrationStatus === 'upcoming'
                            ? 'text-amber-700 font-semibold'
                            : 'text-rose-700 font-semibold'
                      }
                    >
                      {lang === 'ar'
                        ? SPEC_STATUS_LABELS[sp.registrationStatus].ar
                        : SPEC_STATUS_LABELS[sp.registrationStatus].fr}
                    </span>
                  </div>

                  <h2 className="text-base font-extrabold text-[#0B1F3A]">
                    {lang === 'ar' ? sp.nameAr : sp.nameFr}
                  </h2>

                  <p className="text-xs text-slate-500">
                    {lang === 'ar' ? sp.domainAr : sp.domainFr}
                  </p>

                  <div className="pt-2 space-y-1 text-xs text-slate-600">
                    <p>
                      <span className="font-semibold text-[#0B1F3A]">
                        {t(lang, 'المدة:', 'Durée :')}
                      </span>{' '}
                      {sp.duration}
                    </p>
                    <p className="tabular-nums">
                      <span className="font-semibold text-[#0B1F3A]">
                        {t(lang, 'المقاعد المتاحة:', 'Places :')}
                      </span>{' '}
                      {sp.seatsAvailable} / {sp.seatsTotal}
                    </p>
                  </div>
                </div>
                </div>

                <div className="px-5 pb-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSpec(sp)}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-[#0B1F3A] hover:border-[#0B1F3A] transition-colors cursor-pointer"
                  >
                    {t(lang, 'التفاصيل', 'Détails')}
                  </button>
                  <button
                    type="button"
                    disabled={sp.registrationStatus === 'closed'}
                    onClick={() =>
                      navigate('register', { category: sp.category, specialtyId: sp.id })
                    }
                    className="flex-1 rounded-lg bg-[#0B1F3A] px-3 py-2 text-xs font-bold text-[#F2D982] hover:bg-[#112D54] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {t(lang, 'تسجيل الآن', "S'inscrire")}
                  </button>
                </div>
              </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0B1F3A] disabled:opacity-40 cursor-pointer"
            >
              {lang === 'ar' ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              <span>{t(lang, 'السابق', 'Précédent')}</span>
            </button>
            <span className="text-xs font-mono tabular-nums font-bold text-[#0B1F3A]">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0B1F3A] disabled:opacity-40 cursor-pointer"
            >
              <span>{t(lang, 'التالي', 'Suivant')}</span>
              {lang === 'ar' ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </div>
        )}
      </div>

      {/* Specialty Details Modal */}
      {selectedSpec && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedSpec(null)}
        >
          <div
            className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B1F3A] text-white px-6 py-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-[#F2D982]">
                  {selectedSpec.code} ·{' '}
                  {lang === 'ar'
                    ? CATEGORY_LABELS[selectedSpec.category].ar
                    : CATEGORY_LABELS[selectedSpec.category].fr}
                </p>
                <h2 className="text-xl font-extrabold">
                  {lang === 'ar' ? selectedSpec.nameAr : selectedSpec.nameFr}
                </h2>
                <p className="text-xs text-slate-300">
                  {lang === 'ar' ? selectedSpec.nameFr : selectedSpec.nameAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpec(null)}
                className="text-slate-300 hover:text-white p-1 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-sm text-slate-700">
              {(() => {
                const modalVis = resolveSpecialtyVisual(selectedSpec);
                return (
                  <div className="relative h-56 w-full rounded-xl overflow-hidden bg-[#061325] border border-slate-200">
                    {modalVis.isPoster ? (
                      <>
                        <img
                          src={modalVis.src}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-45"
                        />
                        <img
                          src={modalVis.src}
                          alt={lang === 'ar' ? selectedSpec.nameAr : selectedSpec.nameFr}
                          referrerPolicy="no-referrer"
                          className="relative z-10 h-full w-full object-contain object-center p-2"
                        />
                      </>
                    ) : (
                      <img
                        src={modalVis.src}
                        alt={lang === 'ar' ? selectedSpec.nameAr : selectedSpec.nameFr}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center"
                      />
                    )}
                  </div>
                );
              })()}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-[#D4A017] shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500">{t(lang, 'تاريخ الانطلاق', 'Début')}</p>
                    <p className="font-bold text-[#0B1F3A] tabular-nums">{selectedSpec.startDate}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-[#D4A017] shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500">{t(lang, 'المقاعد', 'Places')}</p>
                    <p className="font-bold text-[#0B1F3A] tabular-nums">
                      {selectedSpec.seatsAvailable} / {selectedSpec.seatsTotal}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="h-4 w-4 text-[#D4A017] shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500">{t(lang, 'المدة', 'Durée')}</p>
                    <p className="font-bold text-[#0B1F3A]">{selectedSpec.duration}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-[#0B1F3A] mb-1">
                  {t(lang, 'المستوى المطلوب', 'Niveau requis')}
                </h3>
                <p>{lang === 'ar' ? selectedSpec.requiredLevelAr : selectedSpec.requiredLevelFr}</p>
              </div>

              <div>
                <h3 className="font-bold text-[#0B1F3A] mb-1">
                  {t(lang, 'شروط الالتحاق', "Conditions d'admission")}
                </h3>
                <p>{lang === 'ar' ? selectedSpec.admissionConditionsAr : selectedSpec.admissionConditionsFr}</p>
              </div>

              <div>
                <h3 className="font-bold text-[#0B1F3A] mb-1">
                  {t(lang, 'ملخص البرنامج التكويني', 'Programme de formation')}
                </h3>
                <p className="leading-relaxed">
                  {lang === 'ar' ? selectedSpec.programSummaryAr : selectedSpec.programSummaryFr}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F4F6F9] border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedSpec(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#0B1F3A] cursor-pointer"
              >
                {t(lang, 'إغلاق', 'Fermer')}
              </button>
              <button
                type="button"
                disabled={selectedSpec.registrationStatus === 'closed'}
                onClick={() => {
                  const s = selectedSpec;
                  setSelectedSpec(null);
                  navigate('register', { category: s.category, specialtyId: s.id });
                }}
                className="rounded-lg bg-[#D4A017] px-5 py-2 text-xs font-extrabold text-[#0B1F3A] hover:bg-[#E9C144] disabled:opacity-40 cursor-pointer"
              >
                {t(lang, 'التسجيل في هذا التخصص', "S'inscrire à cette spécialité")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
