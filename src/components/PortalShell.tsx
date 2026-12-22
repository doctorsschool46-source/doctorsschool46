import React from 'react';
import { Globe, Home, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './BrandMark';
import { ROLE_LABELS, t } from '../lib/i18n';

export interface PortalTab {
  key: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface PortalShellProps {
  title: string;
  tabs: PortalTab[];
  activeTab: string;
  onTabChange: (key: string) => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const PortalShell: React.FC<PortalShellProps> = ({
  title,
  tabs,
  activeTab,
  onTabChange,
  headerAction,
  children,
}) => {
  const { lang, toggleLang, user, logout, navigate } = useApp();

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col lg:flex-row">
      {/* Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#0B1F3A] text-white shrink-0">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="cursor-pointer"
          >
            <BrandMark variant="light" compact />
          </button>
        </div>

        <div className="px-5 py-4 border-b border-white/10">
          <p className="text-sm font-extrabold text-white truncate">{user?.fullName}</p>
          <p className="text-xs text-[#F2D982] mt-0.5">
            {user ? (lang === 'ar' ? ROLE_LABELS[user.role].ar : ROLE_LABELS[user.role].fr) : ''}
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4A017] text-[#0B1F3A] font-bold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0">{tab.icon}</span>
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.badge && tab.badge > 0 ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-mono tabular-nums font-bold ${
                      active ? 'bg-[#0B1F3A] text-[#F2D982]' : 'bg-[#D4A017] text-[#0B1F3A]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full flex items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <Home className="h-4 w-4" />
            <span>{t(lang, 'العودة للرئيسية', "Retour à l'accueil")}</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>{t(lang, 'تسجيل الخروج', 'Déconnexion')}</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="lg:hidden text-xs font-bold text-[#0B1F3A] hover:text-[#A6780C] cursor-pointer"
              aria-label="Home"
            >
              <Home className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerAction}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-[#0B1F3A] hover:border-[#D4A017] cursor-pointer whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5" />
              {lang === 'ar' ? 'FR' : 'عربي'}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Mobile horizontal tab bar */}
        <div className="lg:hidden bg-white border-b border-slate-200 overflow-x-auto">
          <div className="flex items-center gap-1 p-2 min-w-max">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onTabChange(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    active ? 'bg-[#0B1F3A] text-[#F2D982]' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge && tab.badge > 0 ? (
                    <span className="font-mono text-[10px] font-extrabold text-[#D4A017]">
                      ({tab.badge})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
