import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, logOutFirebase } from '../lib/firebase';
import { apiFetch, getMemoryToken, setMemoryToken } from '../lib/api';
import type {
  AuthUser,
  Lang,
  PageRoute,
  StudentProfile,
  TeacherProfile,
  TrainingType,
  UserRole,
} from '../types/app';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  route: PageRoute;
  navigate: (
    route: PageRoute,
    opts?: {
      role?: UserRole;
      category?: TrainingType | 'all';
      specialtyId?: number;
      search?: string;
      domain?: string;
    },
  ) => void;
  selectedAuthRole: UserRole;
  setSelectedAuthRole: (role: UserRole) => void;
  catalogCategory: TrainingType | 'all';
  setCatalogCategory: (cat: TrainingType | 'all') => void;
  catalogSearch: string;
  setCatalogSearch: (q: string) => void;
  catalogDomain: string;
  setCatalogDomain: (d: string) => void;
  preselectedSpecialtyId: number | null;
  setPreselectedSpecialtyId: (id: number | null) => void;
  user: AuthUser | null;
  studentProfile: StudentProfile | null;
  teacherProfile: TeacherProfile | null;
  authLoading: boolean;
  setSession: (token: string, user: AuthUser) => Promise<void>;
  refreshProfile: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('ds_lang');
    return saved === 'fr' ? 'fr' : 'ar';
  });
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedAuthRole, setSelectedAuthRole] = useState<UserRole>('student');
  const [catalogCategory, setCatalogCategory] = useState<TrainingType | 'all'>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogDomain, setCatalogDomain] = useState('');
  const [preselectedSpecialtyId, setPreselectedSpecialtyId] = useState<number | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem('ds_lang', next);
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang(lang === 'ar' ? 'fr' : 'ar');
  }, [lang, setLang]);

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  const refreshProfile = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await apiFetch<{
        user: AuthUser;
        studentProfile: StudentProfile | null;
        teacherProfile: TeacherProfile | null;
      }>('/api/auth/me', {}, true);
      setUser(res.user);
      setStudentProfile(res.studentProfile);
      setTeacherProfile(res.teacherProfile);
      return res.user;
    } catch {
      setUser(null);
      setStudentProfile(null);
      setTeacherProfile(null);
      return null;
    }
  }, []);

  const setSession = useCallback(
    async (token: string, loggedUser: AuthUser) => {
      setMemoryToken(token);
      setUser(loggedUser);
      await refreshProfile();
    },
    [refreshProfile],
  );

  const logout = useCallback(async () => {
    setMemoryToken(null);
    setUser(null);
    setStudentProfile(null);
    setTeacherProfile(null);
    try {
      await logOutFirebase();
    } catch {
      // ignore
    }
    setRoute('home');
    notify(lang === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Déconnexion réussie', 'info');
  }, [lang, notify]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (getMemoryToken()) {
        setAuthLoading(false);
        return;
      }
      if (fbUser) {
        await refreshProfile();
      } else {
        setUser(null);
        setStudentProfile(null);
        setTeacherProfile(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, [refreshProfile]);

  const navigate = useCallback(
    (
      next: PageRoute,
      opts?: {
        role?: UserRole;
        category?: TrainingType | 'all';
        specialtyId?: number;
        search?: string;
        domain?: string;
      },
    ) => {
      if (opts?.role) setSelectedAuthRole(opts.role);
      if (opts?.category !== undefined) setCatalogCategory(opts.category);
      if (opts?.search !== undefined) setCatalogSearch(opts.search);
      if (opts?.domain !== undefined) setCatalogDomain(opts.domain);
      if (opts?.specialtyId !== undefined) setPreselectedSpecialtyId(opts.specialtyId);

      // Strict client-side guard matching server RBAC
      if (next === 'admin' && user?.role !== 'admin') {
        setSelectedAuthRole('admin');
        setRoute('auth');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (next === 'teacher' && user?.role !== 'teacher' && user?.role !== 'admin') {
        setSelectedAuthRole('teacher');
        setRoute('auth');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (next === 'student' && user?.role !== 'student') {
        setSelectedAuthRole('student');
        setRoute('auth');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user],
  );

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        route,
        navigate,
        selectedAuthRole,
        setSelectedAuthRole,
        catalogCategory,
        setCatalogCategory,
        catalogSearch,
        setCatalogSearch,
        catalogDomain,
        setCatalogDomain,
        preselectedSpecialtyId,
        setPreselectedSpecialtyId,
        user,
        studentProfile,
        teacherProfile,
        authLoading,
        setSession,
        refreshProfile,
        logout,
        notify,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 ${lang === 'ar' ? 'left-5' : 'right-5'} z-50 max-w-sm rounded-lg px-4 py-3 text-sm font-medium shadow-lg transition-all ${
            toast.tone === 'success'
              ? 'bg-[#0B1F3A] text-[#F2D982] border border-[#D4A017]/50'
              : toast.tone === 'error'
                ? 'bg-rose-700 text-white border border-rose-500'
                : 'bg-[#0B1F3A] text-white border border-white/15'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
