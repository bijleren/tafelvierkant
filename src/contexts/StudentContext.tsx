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
}

const StudentContext = createContext<StudentContextType | undefined>(undefined);

export function StudentProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [schools, setSchools] = useState<School[]>([]);
  const [activeSchool, setActiveSchoolState] = useState<School | null>(null);
  const [loadingSchools, setLoadingSchools] = useState(false);
  const [schoolsVersion, setSchoolsVersion] = useState(0);
  const [schoolRoles, setSchoolRoles] = useState<Map<string, string>>(new Map());

  const [students, setStudents] = useState<Student[]>([]);
  const [activeStudent, setActiveStudentState] = useState<Student | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentsVersion, setStudentsVersion] = useState(0);

  const refreshSchools = useCallback(() => setSchoolsVersion(v => v + 1), []);
  const refreshStudents = useCallback(() => setStudentsVersion(v => v + 1), []);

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

  useEffect(() => {
    setStudents([]);
    setActiveStudentState(null);
    if (!activeSchool) return;
    setLoadingStudents(true);
    supabase
      .from('students')
      .select('id, first_name, last_name, color, profile_picture_url')
      .eq('school_id', activeSchool.id)
      .eq('is_active', true)
      .order('first_name', { ascending: true })
      .then(({ data }) => {
        setStudents(data ?? []);
        setLoadingStudents(false);
      });
  }, [activeSchool, studentsVersion]);

  function setActiveSchool(s: School | null) {
    setActiveSchoolState(s);
    setActiveStudentState(null);
  }

  function setActiveStudent(s: Student | null) {
    setActiveStudentState(s);
  }

  return (
    <StudentContext.Provider value={{
      schools, activeSchool, setActiveSchool, loadingSchools, refreshSchools, schoolRoles,
      students, activeStudent, setActiveStudent, loadingStudents, refreshStudents,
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
