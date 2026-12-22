import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';
import { t } from '../lib/i18n';

export const Header: React.FC = () => {
  const { lang, toggleLang, route, navigate, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'home', label: t(lang, 'الرئيسية', 'Accueil'), action: () => navigate('home') },
    {
      id: 'specialties',
      label: t(lang, 'التخصصات', 'Spécialités'),
      action: () => navigate('specialties', { category: 'all', search: '', domain: '' }),
    },
    { id: 'register', label: t(lang, 'التسجيل الإلكتروني', 'Inscription'), action: () => navigate('register') },
    {
      id: 'sessions',
      label: t(lang, 'الدورات', 'Sessions'),
      action: () => {
        navigate('home');
        setTimeout(() => document.getElementById('sessions-section')?.scrollIntoView({ behavior: 'smooth' }), 80);
      },
    },
    {
      id: 'contact',
      label: t(lang, 'اتصل بنا', 'Contact'),
      action: () => {
        navigate('home');
        setTimeout(() => document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' }), 80);
      },
    },
  ];

  const handlePrimaryAction = () => {
    if (user) {
      navigate(user.role);
    } else {
      navigate('auth', { role: 'student' });
    }
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A017] rounded-md cursor-pointer"
          aria-label="DOCTORS SCHOOL"
        >
          <BrandMark variant="dark" compact />
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#0B1F3A]/80">
          {navItems.map((item) => {
            const isActive = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:text-[#0B1F3A] ${
                  isActive ? 'text-[#0B1F3A] after:absolute after:bottom-0 after:inset-x-0 after:h-0.5 after:bg-[#D4A017]' : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language toggle + 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="text-xs font-bold tracking-wide text-[#0B1F3A] hover:text-[#A6780C] px-2.5 py-2 rounded-md border border-slate-200 hover:border-[#D4A017] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Switch language"
          >
            {lang === 'ar' ? 'FR' : 'عربي'}
          </button>

          <button
            type="button"
            onClick={handlePrimaryAction}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-bold text-[#F2D982] hover:bg-[#112D54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user
              ? t(lang, 'حسابي', 'Mon espace')
              : t(lang, 'فضاء المستخدمين', 'Espace utilisateurs')}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 text-[#0B1F3A] hover:bg-slate-100 cursor-pointer"
            aria-label={t(lang, 'القائمة', 'Menu')}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                item.action();
                setMobileOpen(false);
              }}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#0B1F3A] hover:bg-[#F4F6F9] rounded-lg cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="w-full mt-2 rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-sm font-bold text-[#F2D982] cursor-pointer"
          >
            {user
              ? t(lang, 'الانتقال إلى حسابي', 'Aller à mon espace')
              : t(lang, 'فضاء المستخدمين', 'Espace utilisateurs')}
          </button>
        </div>
      )}
    </header>
  );
};
