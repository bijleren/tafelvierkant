import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { StudentProvider, useStudent } from './contexts/StudentContext';
import { LicenseProvider } from './contexts/LicenseContext';
import { I18nProvider } from './contexts/I18nContext';
import TopNav from './components/app/TopNav';
import CookieBanner from './components/app/CookieBanner';
import FullscreenButton from './components/app/FullscreenButton';
import RatingBanner from './components/app/RatingBanner';
import Landing from './pages/Landing';
import Home from './pages/Home';
import History from './pages/History';
import Pricing from './pages/Pricing';
import Waarom from './pages/Waarom';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import SchoolPicker from './pages/SchoolPicker';
import StudentPicker from './pages/StudentPicker';
import Renew from './pages/Renew';
import RenewSuccess from './pages/RenewSuccess';
import EditStudent from './pages/EditStudent';
import EditSchool from './pages/EditSchool';
import EditProfile from './pages/EditProfile';
import StudentLogin from './pages/StudentLogin';

// Spinner shared between wrappers
function Spinner() {
  return (
    <div className="min-h-screen bg-cream flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// For / — public landing page, always show TopNav
function LandingWrapper({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopNav />
      {children}
    </>
  );
}

// For /oefenen — accessible to guests AND logged-in users; shows pickers when setup is incomplete
function AppWrapper({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { activeSchool, loadingSchools, activeStudent, loadingStudents, isKioskMode, loginWithHash } = useStudent();

  // Cold-start: process ?h= QR hash from a printed student card URL.
  // Use split + decodeURIComponent — NOT URLSearchParams.get() which converts
  // '+' to space and corrupts ~1/3 of base64 access_hashes.
  useEffect(() => {
    if (loading) return;
    const search = window.location.search;
    let hash: string | null = null;
    if (search.includes('h=')) {
      const match = /[?&]h=([^&]*)/.exec(search);
      if (match) {
        hash = decodeURIComponent(match[1]);
        console.log('[App cold-start] Extracted hash length:', hash.length, 'value:', hash);
      }
    }
    if (!hash) return;
    window.history.replaceState({}, '', window.location.pathname);
    loginWithHash(hash);
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || (!isKioskMode && user && loadingSchools)) return <Spinner />;
  if (isKioskMode) return <><TopNav />{children}</>;
  if (user && !activeSchool) return <><TopNav /><SchoolPicker /></>;
  if (user && loadingStudents) return <Spinner />;
  if (user && !activeStudent) return <><TopNav /><StudentPicker /></>;

  return (
    <>
      <TopNav />
      {children}
    </>
  );
}

// For /history — requires full auth + school + student
function ProtectedWrapper({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { activeSchool, loadingSchools, activeStudent, loadingStudents } = useStudent();

  if (loading || loadingSchools) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!activeSchool) return <><TopNav /><SchoolPicker /></>;
  if (loadingStudents) return <Spinner />;
  if (!activeStudent) return <><TopNav /><StudentPicker /></>;

  return (
    <>
      <TopNav />
      {children}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <I18nProvider>
      <AuthProvider>
        <StudentProvider>
          <LicenseProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/leerling" element={<StudentLogin />} />
              <Route path="/register" element={<Register />} />
              <Route path="/" element={<LandingWrapper><Landing /></LandingWrapper>} />
              <Route path="/pricing" element={<LandingWrapper><Pricing /></LandingWrapper>} />
              <Route path="/waarom" element={<LandingWrapper><Waarom /></LandingWrapper>} />
              <Route path="/oefenen" element={<AppWrapper><Home /></AppWrapper>} />
              <Route path="/oefenen/:exerciseSlug" element={<AppWrapper><Home /></AppWrapper>} />
              <Route path="/app" element={<Navigate to="/oefenen" replace />} />
              <Route path="/history" element={<ProtectedWrapper><History /></ProtectedWrapper>} />
              <Route path="/renew" element={<LandingWrapper><Renew /></LandingWrapper>} />
              <Route path="/renew/success" element={<LandingWrapper><RenewSuccess /></LandingWrapper>} />
              <Route path="/edit-student/:studentId" element={<ProtectedWrapper><EditStudent /></ProtectedWrapper>} />
              <Route path="/edit-school/:schoolId" element={<ProtectedWrapper><EditSchool /></ProtectedWrapper>} />
              <Route path="/edit-profile" element={<ProtectedWrapper><EditProfile /></ProtectedWrapper>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <CookieBanner />
            <RatingBanner appId="bijleren" />
            <FullscreenButton />
          </LicenseProvider>
        </StudentProvider>
      </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  );
}
