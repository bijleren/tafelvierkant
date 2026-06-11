import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

export type OrganizationType = 'school' | 'family' | 'organisation';

export interface School {
  id: string;
  name: string;
  organization_type: OrganizationType | null;
}

export interface Student {
  id: string;
  first_name: string;
  last_name: string;
  color: string | null;
  profile_picture_url: string | null;
}

export const KIOSK_USER_ID = '0d9d44c0-0d39-454a-8ca0-3a8a693c75d4';

interface StudentContextType {
  schools: School[];
  activeSchool: School | null;
  setActiveSchool: (s: School | null) => void;
  loadingSchools: boolean;
  refreshSchools: () => void;
  schoolRoles: Map<string, string>;

  students: Student[];
  activeStudent: Student | null;
  setActiveStudent: (s: Student | null) => void;
  loadingStudents: boolean;
  refreshStudents: () => void;

  isKioskMode: boolean;
  loginWithHash: (hash: string) => Promise<{ error?: string }>;
  logoutKiosk: () => void;
}

const StudentContext = createContext<StudentContextType | undefined>(undefined);

export function StudentProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [schools, setSchools] = useState<School[]>([]);
  const [activeSchoolState, setActiveSchoolState] = useState<School | null>(null);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [schoolsVersion, setSchoolsVersion] = useState(0);
  const [schoolRoles, setSchoolRoles] = useState<Map<string, string>>(new Map());

  const [students, setStudents] = useState<Student[]>([]);
  const [activeStudentState, setActiveStudentState] = useState<Student | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentsVersion, setStudentsVersion] = useState(0);

  const [isKioskMode, setIsKioskMode] = useState(false);
  const [kioskStudent, setKioskStudent] = useState<Student | null>(null);
  const [kioskSchool, setKioskSchool] = useState<School | null>(null);

  const refreshSchools = useCallback(() => setSchoolsVersion(v => v + 1), []);
  const refreshStudents = useCallback(() => setStudentsVersion(v => v + 1), []);

  // Load coach schools — skipped entirely for the kiosk service user
  useEffect(() => {
    if (!user) {
      setSchools([]);
      setActiveSchoolState(null);
      setStudents([]);
      setActiveStudentState(null);
      return;
    }
    if (user.id === KIOSK_USER_ID) {
      setLoadingSchools(false);
      return;
    }
    setLoadingSchools(true);
    supabase
      .from('user_schools')
      .select('role, schools(id, name, organization_type)')
      .eq('status', 'approved')
      .eq('is_active', true)
      .then(({ data }) => {
        const seen = new Set<string>();
        const roles = new Map<string, string>();
        const list: School[] = (data ?? [])
          .map((row: { role: string; schools: School | School[] | null }) => {
            const s = Array.isArray(row.schools) ? row.schools[0] : row.schools;
            if (s) roles.set(s.id, row.role ?? 'member');
            return s ?? null;
          })
          .filter((s): s is School => {
            if (!s || seen.has(s.id)) return false;
            seen.add(s.id);
            return true;
          });
        setSchools(list);
        setSchoolRoles(roles);
        if (list.length === 1) setActiveSchoolState(list[0]);
        setLoadingSchools(false);
      });
  }, [user, schoolsVersion]);

  // Load students for the active school (coach mode only)
  useEffect(() => {
    if (isKioskMode) return;
    setStudents([]);
    setActiveStudentState(null);
    if (!activeSchoolState) return;
    setLoadingStudents(true);
    supabase
      .from('students')
      .select('id, first_name, last_name, color, profile_picture_url')
      .eq('school_id', activeSchoolState.id)
      .eq('is_active', true)
      .order('first_name', { ascending: true })
      .then(({ data }) => {
        setStudents(data ?? []);
        setLoadingStudents(false);
      });
  }, [activeSchoolState, studentsVersion, isKioskMode]);

  function setActiveSchool(s: School | null) {
    if (isKioskMode) {
      if (!s) logoutKiosk();
      return;
    }
    setActiveSchoolState(s);
    setActiveStudentState(null);
  }

  function setActiveStudent(s: Student | null) {
    if (isKioskMode) {
      if (!s) logoutKiosk();
      return;
    }
    setActiveStudentState(s);
  }

  async function logoutKiosk() {
    setIsKioskMode(false);
    setKioskStudent(null);
    setKioskSchool(null);
    await supabase.auth.signOut({ scope: 'local' });
  }

  async function loginWithHash(hash: string): Promise<{ error?: string }> {
    // Direct SELECT via "Anon can lookup student by access hash" RLS policy
    const { data: studentRow, error: fetchErr } = await supabase
      .from('students')
      .select('id, first_name, last_name, color, profile_picture_url, school_id')
      .eq('access_hash', hash)
      .eq('is_active', true)
      .maybeSingle();

    if (fetchErr || !studentRow) return { error: 'not_found' };

    const studentData: Student = {
      id: studentRow.id,
      first_name: studentRow.first_name,
      last_name: studentRow.last_name,
      color: studentRow.color,
      profile_picture_url: studentRow.profile_picture_url,
    };

    // Coach is present: swap student (and school if needed), no JWT required
    if (user && user.id !== KIOSK_USER_ID) {
      if (!activeSchoolState || activeSchoolState.id !== studentRow.school_id) {
        const { data: schoolRow } = await supabase
          .from('schools')
          .select('id, name, organization_type')
          .eq('id', studentRow.school_id)
          .maybeSingle();
        if (schoolRow) {
          setActiveSchoolState({
            id: schoolRow.id,
            name: schoolRow.name,
            organization_type: (schoolRow.organization_type ?? null) as OrganizationType | null,
          });
        }
      }
      setActiveStudentState(studentData);
      return {};
    }

    // No coach session: mint a kiosk JWT via edge function
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
      const resp = await fetch(`${supabaseUrl}/functions/v1/mint-student-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Apikey': supabaseAnonKey,
        },
        body: JSON.stringify({ access_hash: hash }),
      });

      if (!resp.ok) {
        const body = await resp.json().catch(() => ({})) as { error?: string };
        return { error: body.error ?? 'auth_failed' };
      }

      const result = await resp.json() as {
        access_token: string;
        refresh_token: string;
        school: { id: string; name: string; organization_type: string | null };
      };

      const school: School = {
        id: result.school.id,
        name: result.school.name,
        organization_type: (result.school.organization_type ?? null) as OrganizationType | null,
      };

      // Set kiosk state before setSession so auth state change finds it ready
      setIsKioskMode(true);
      setKioskStudent(studentData);
      setKioskSchool(school);

      await supabase.auth.setSession({
        access_token: result.access_token,
        refresh_token: result.refresh_token,
      });

      return {};
    } catch {
      return { error: 'network_error' };
    }
  }

  // Kiosk overrides coach selections for consumers
  const activeStudent = isKioskMode ? kioskStudent : activeStudentState;
  const activeSchool = isKioskMode ? kioskSchool : activeSchoolState;

  return (
    <StudentContext.Provider value={{
      schools,
      activeSchool,
      setActiveSchool,
      loadingSchools,
      refreshSchools,
      schoolRoles,
      students,
      activeStudent,
      setActiveStudent,
      loadingStudents,
      refreshStudents,
      isKioskMode,
      loginWithHash,
      logoutKiosk,
    }}>
      {children}
    </StudentContext.Provider>
  );
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error('useStudent must be used within StudentProvider');
  return ctx;
}
