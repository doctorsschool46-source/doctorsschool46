import React, { useEffect, useState } from 'react';
import { GraduationCap, LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { signInWithGoogle } from '../lib/firebase';
import { t } from '../lib/i18n';
import type { AuthUser, UserRole } from '../types/app';

export const AuthView: React.FC = () => {
  const { lang, selectedAuthRole, setSelectedAuthRole, setSession, refreshProfile, navigate, notify } =
    useApp();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // First-run initial admin claim (when ADMIN_PASSWORD env is unset and no password admin exists)
  const [needsAdminClaim, setNeedsAdminClaim] = useState(false);
  const [claimName, setClaimName] = useState('');
  const [claimUsername, setClaimUsername] = useState('admin');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');

  useEffect(() => {
    apiFetch<{ needsInitialClaim: boolean }>('/api/auth/admin-setup-status')
      .then((res) => setNeedsAdminClaim(res.needsInitialClaim))
      .catch(() => setNeedsAdminClaim(false));
  }, []);

  const roles: Array<{ key: UserRole; label: string; icon: React.ReactNode; desc: string }> = [
    {
      key: 'student',
      label: t(lang, 'حساب المتكون', 'Apprenant'),
      icon: <GraduationCap className="h-5 w-5" />,
      desc: t(
        lang,
        'متابعة التسجيل، الدروس، الحضور، النتائج والمراسلات.',
        'Suivi de dossier, cours, présences, notes et messages.',
      ),
    },
    {
      key: 'teacher',
      label: t(lang, 'حساب الأستاذ', 'Formateur'),
      icon: <UserCheck className="h-5 w-5" />,
      desc: t(
        lang,
        'إدارة التكوينات المسندة، الحضور والغياب، الدروس والتقييمات.',
        'Sessions assignées, présences, cours et évaluations.',
      ),
    },
    {
      key: 'admin',
      label: t(lang, 'حساب المسؤول', 'Administrateur'),
      icon: <ShieldCheck className="h-5 w-5" />,
      desc: t(
        lang,
        'لوحة التحكم الكاملة، إدارة الحسابات والتخصصات والتسجيلات والتقارير.',
        'Tableau de bord complet, utilisateurs, spécialités et rapports.',
      ),
    },
  ];

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier,
          password,
          expectedRole: selectedAuthRole,
        }),
      });
      await setSession(res.token, res.user);
      notify(t(lang, `مرحباً ${res.user.fullName}`, `Bienvenue ${res.user.fullName}`), 'success');
      navigate(res.user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      const loadedUser = await refreshProfile();
      if (!loadedUser) {
        setError(t(lang, 'تعذر التحقق من الحساب.', 'Impossible de vérifier le compte.'));
        return;
      }
      if (loadedUser.role !== selectedAuthRole && !(selectedAuthRole === 'teacher' && loadedUser.role === 'admin')) {
        notify(
          t(
            lang,
            `تم تحويلك تلقائياً إلى فضاء دورك الفعلي.`,
            `Redirection vers votre espace autorisé.`,
          ),
          'info',
        );
      } else {
        notify(t(lang, `مرحباً ${loadedUser.fullName}`, `Bienvenue ${loadedUser.fullName}`), 'success');
      }
      navigate(loadedUser.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify({
          fullName: claimName,
          username: claimUsername,
          email: claimEmail,
          password: claimPassword,
        }),
      });
      setNeedsAdminClaim(false);
      await setSession(res.token, res.user);
      notify(t(lang, 'تم تفعيل حساب المسؤول بنجاح', 'Compte administrateur activé'), 'success');
      navigate('admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin setup failed');
    } finally {
      setLoading(false);
    }
  };

  const activeMeta = roles.find((r) => r.key === selectedAuthRole)!;

  return (
    <div className="bg-[#F4F6F9] min-h-screen py-12">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-3">
          <img
            src="/assets/aistudio/photo_2026-12-21_04-16-34_bb8a8c82.jpg"
            alt="DOCTORS SCHOOL"
            referrerPolicy="no-referrer"
            className="mx-auto h-16 w-16 rounded-xl border border-[#D4A017]/60 object-cover bg-[#0B1F3A]"
          />
          <p className="text-xs font-bold text-[#A6780C]">DOCTORS SCHOOL · مدرسة الدكاترة</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            {t(lang, 'فضاء المستخدمين – ESPACE UTILISATEURS', 'ESPACE UTILISATEURS – فضاء المستخدمين')}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              lang,
              'اختر نوع الحساب للولوج الآمن إلى منصتك المخصصة.',
              'Sélectionnez votre profil pour accéder à votre espace sécurisé.',
            )}
          </p>
        </div>

        {/* 3 Role Tabs */}
        <div className="grid grid-cols-3 gap-2 bg-white border border-slate-200 p-1.5 rounded-xl">
          {roles.map((r) => {
            const active = selectedAuthRole === r.key;
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => {
                  setSelectedAuthRole(r.key);
                  setError(null);
                }}
                className={`flex flex-col sm:flex-row items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1F3A] text-[#F2D982]'
                    : 'text-slate-600 hover:bg-[#F4F6F9] hover:text-[#0B1F3A]'
                }`}
              >
                {r.icon}
                <span className="whitespace-nowrap">{r.label}</span>
              </button>
            );
          })}
        </div>

        {/* Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="space-y-1 pb-4 border-b border-slate-100">
            <h2 className="text-lg font-extrabold text-[#0B1F3A]">{activeMeta.label}</h2>
            <p className="text-sm text-slate-600">{activeMeta.desc}</p>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* First-Run Admin Claim Setup (only when ADMIN_PASSWORD unset & no password admin yet) */}
          {selectedAuthRole === 'admin' && needsAdminClaim ? (
            <form onSubmit={handleAdminClaim} className="space-y-4">
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
                {t(
                  lang,
                  'إعداد أولي لمرة واحدة: قم بإنشاء كلمة المرور الخاصة بحساب المسؤول الإداري، أو سجّل الدخول مباشرة عبر حساب Google المعتمد للمؤسسة.',
                  "Configuration initiale unique : définissez le mot de passe administrateur ou utilisez la connexion Google autorisée.",
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-[#0B1F3A]">{t(lang, 'الاسم الكامل', 'Nom complet')}</span>
                  <input
                    required
                    value={claimName}
                    onChange={(e) => setClaimName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:border-[#D4A017]"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-[#0B1F3A]">{t(lang, 'اسم المستخدم', "Nom d'utilisateur")}</span>
                  <input
                    required
                    dir="ltr"
                    value={claimUsername}
                    onChange={(e) => setClaimUsername(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono focus:outline-none focus:border-[#D4A017]"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-[#0B1F3A]">{t(lang, 'البريد الإلكتروني', 'Email')}</span>
                  <input
                    required
                    type="email"
                    dir="ltr"
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:border-[#D4A017]"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="font-semibold text-[#0B1F3A]">{t(lang, 'كلمة المرور (8 أحرف على الأقل)', 'Mot de passe (min 8)')}</span>
                  <input
                    required
                    type="password"
                    dir="ltr"
                    minLength={8}
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:border-[#D4A017]"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#D4A017] py-3 text-sm font-extrabold text-[#0B1F3A] hover:bg-[#E9C144] disabled:opacity-50 cursor-pointer"
              >
                {t(lang, 'إنشاء وتفعيل حساب المسؤول', 'Activer le compte administrateur')}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[#0B1F3A]">
                  {t(lang, 'اسم المستخدم أو البريد الإلكتروني', "Nom d'utilisateur ou email")}
                </span>
                <input
                  required
                  type="text"
                  dir="ltr"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:border-[#D4A017]"
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span className="font-semibold text-[#0B1F3A]">
                  {t(lang, 'كلمة المرور', 'Mot de passe')}
                </span>
                <input
                  required
                  type="password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 focus:outline-none focus:border-[#D4A017]"
                />
              </label>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] py-3 text-sm font-bold text-[#F2D982] hover:bg-[#112D54] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>{t(lang, 'تسجيل الدخول', 'Se connecter')}</span>
              </button>
            </form>
          )}

          {/* Divider + Google Sign-In (Firebase Auth) */}
          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-500">
                {t(lang, 'أو المتابعة عبر Google', 'ou continuer avec Google')}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-[#0B1F3A] hover:bg-[#F4F6F9] transition-colors cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{t(lang, 'الدخول بحساب Google', 'Connexion avec Google')}</span>
          </button>

          {/* Role restriction notice */}
          {selectedAuthRole === 'student' ? (
            <p className="text-center text-xs text-slate-600">
              {t(lang, 'متكون جديد؟', 'Nouvel apprenant ?')}{' '}
              <button
                type="button"
                onClick={() => navigate('register')}
                className="font-bold text-[#A6780C] hover:underline cursor-pointer"
              >
                {t(lang, 'أنشئ حسابك عبر التسجيل الإلكتروني', "Inscrivez-vous en ligne")}
              </button>
            </p>
          ) : selectedAuthRole === 'teacher' ? (
            <p className="text-center text-xs text-slate-500">
              {t(
                lang,
                'يتم إنشاء حسابات الأساتذة وتحديد صلاحياتهم من طرف الإدارة فقط.',
                "Les comptes formateurs sont créés uniquement par l'administration.",
              )}
            </p>
          ) : (
            <p className="text-center text-xs text-slate-500">
              {t(
                lang,
                'فضاء محمي ومخصص لمسؤولي مدرسة الدكاترة المعتمدين فقط.',
                "Espace protégé réservé aux administrateurs agréés de l'école.",
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
