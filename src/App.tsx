import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { StudentProvider, useStudent } from './contexts/StudentContext';
import TopNav from './components/app/TopNav';
import CookieBanner from './components/app/CookieBanner';
import Home from './pages/Home';
import History from './pages/History';
import Login from './pages/Login';
import Register from './pages/Register';
import SchoolPicker from './pages/SchoolPicker';
import StudentPicker from './pages/StudentPicker';

// For / — accessible to guests; shows pickers for logged-in users who haven't finished setup
function HomeApp({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { activeSchool, loadingSchools, activeStudent, loadingStudents } = useStudent();

  if (loading || (user && loadingSchools)) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (user && !activeSchool) return <SchoolPicker />;

  if (user && loadingStudents) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (user && !activeStudent) return <StudentPicker />;

  return (
    <>
      {user && activeStudent && <TopNav />}
      {children}
    </>
  );
}

// For /history — requires full auth
function ProtectedApp({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { activeSchool, loadingSchools, activeStudent, loadingStudents } = useStudent();

  if (loading || loadingSchools) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!activeSchool) return <SchoolPicker />;

  if (loadingStudents) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!activeStudent) return <StudentPicker />;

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
      <AuthProvider>
        <StudentProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<HomeApp><Home /></HomeApp>} />
            <Route path="/history" element={<ProtectedApp><History /></ProtectedApp>} />
          </Routes>
          <CookieBanner />
        </StudentProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
