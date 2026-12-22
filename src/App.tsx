import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { SpecialtiesView } from './components/SpecialtiesView';
import { RegistrationView } from './components/RegistrationView';
import { AuthView } from './components/AuthView';
import { AdminDashboard } from './components/AdminDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { StudentDashboard } from './components/StudentDashboard';

const AppContent: React.FC = () => {
  const { route, user, authLoading } = useApp();

  if (authLoading && (route === 'admin' || route === 'teacher' || route === 'student')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] text-sm font-bold text-[#0B1F3A]">
        DOCTORS SCHOOL...
      </div>
    );
  }

  // Dedicated role-based portal shells (no marketing header/footer)
  if (route === 'admin' && user?.role === 'admin') {
    return <AdminDashboard />;
  }
  if (route === 'teacher' && (user?.role === 'teacher' || user?.role === 'admin')) {
    return <TeacherDashboard />;
  }
  if (route === 'student' && user?.role === 'student') {
    return <StudentDashboard />;
  }

  // Public pages
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="flex-1">
        {route === 'home' && <HomeView />}
        {route === 'specialties' && <SpecialtiesView />}
        {route === 'register' && <RegistrationView />}
        {(route === 'auth' || route === 'admin' || route === 'teacher' || route === 'student') && (
          <AuthView />
        )}
      </main>
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
