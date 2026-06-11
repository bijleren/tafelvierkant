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
  loginWithCode: (code: string, pin: string) => Promise<{ error?: string }>;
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

  // Load coach schools
  useEffect(() => {
    if (!user) {
      setSchools([]);
      setActiveSchoolState(null);
      setStudents([]);
      setActiveStudentState(null);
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

  function logoutKiosk() {
    setIsKioskMode(false);
    setKioskStudent(null);
    setKioskSchool(null);
  }

  async function loginWithHash(hash: string): Promise<{ error?: string }> {
    console.group('[loginWithHash]');
    console.log('hash value :', hash);
    console.log('hash length:', hash.length);
    console.log('char codes :', [...hash].map(c => c.charCodeAt(0)).join(','));

    // 1. Confirm whether we are anon or authenticated
    const { data: { session } } = await supabase.auth.getSession();
    console.log('supabase session:', session
      ? `authenticated — user ${session.user?.id}`
      : 'ANON (no session)');

    // 2. Sanity-check: how many students can this role read at all?
    const { count, error: countErr } = await supabase
      .from('students')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);
    console.log('anon-readable students (sanity):', count, '| count error:', countErr?.message ?? null);

    // 3. The actual hash lookup
    const { data: studentRow, error: fetchErr } = await supabase
      .from('students')
      .select('id, first_name, last_name, color, profile_picture_url, school_id')
      .eq('access_hash', hash)
      .eq('is_active', true)
      .maybeSingle();

    console.log('student row :', studentRow);
    if (fetchErr) console.error('fetch error   :', fetchErr.code, '|', fetchErr.message, '|', fetchErr.details);
    console.groupEnd();
    if (fetchErr || !studentRow) return { error: 'not_found' };

    const studentData: Student = {
      id: studentRow.id,
      first_name: studentRow.first_name,
      last_name: studentRow.last_name,
      color: studentRow.color,
      profile_picture_url: studentRow.profile_picture_url,
    };

    // Coach is logged in: just swap the active student (and school if needed)
    if (user) {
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

    // No coach session: load the school and enter kiosk mode (stays as anon)
    const { data: schoolRow, error: schoolErr } = await supabase
      .from('schools')
      .select('id, name, organization_type')
      .eq('id', studentRow.school_id)
      .maybeSingle();

    console.log('[StudentContext] schools query result — data:', schoolRow, 'error:', schoolErr);
    if (schoolErr || !schoolRow) return { error: 'school_not_found' };

    setKioskStudent(studentData);
    setKioskSchool({
      id: schoolRow.id,
      name: schoolRow.name,
      organization_type: (schoolRow.organization_type ?? null) as OrganizationType | null,
    });
    setIsKioskMode(true);
    console.log('[StudentContext] kiosk mode activated for', studentData.first_name, 'at', schoolRow.name);
    return {};
  }

  async function loginWithCode(code: string, pin: string): Promise<{ error?: string }> {
    const { data: studentRow, error: fetchErr } = await supabase
      .from('students')
      .select('id, first_name, last_name, color, profile_picture_url, school_id, pin_code')
      .eq('student_code', code.toUpperCase())
      .eq('is_active', true)
      .maybeSingle();

    if (fetchErr || !studentRow) return { error: 'not_found' };
    if (studentRow.pin_code !== pin) return { error: 'wrong_pin' };

    const studentData: Student = {
      id: studentRow.id,
      first_name: studentRow.first_name,
      last_name: studentRow.last_name,
      color: studentRow.color,
      profile_picture_url: studentRow.profile_picture_url,
    };

    if (user) {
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

    const { data: schoolRow, error: schoolErr } = await supabase
      .from('schools')
      .select('id, name, organization_type')
      .eq('id', studentRow.school_id)
      .maybeSingle();

    if (schoolErr || !schoolRow) return { error: 'school_not_found' };

    setKioskStudent(studentData);
    setKioskSchool({
      id: schoolRow.id,
      name: schoolRow.name,
      organization_type: (schoolRow.organization_type ?? null) as OrganizationType | null,
    });
    setIsKioskMode(true);
    return {};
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
      loginWithCode,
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
