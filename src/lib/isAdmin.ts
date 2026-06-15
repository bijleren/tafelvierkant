import type { User } from '@supabase/supabase-js';

const ADMIN_EMAILS = ['wedsehermans@gmail.com'];

export function isAdmin(user: User | null): boolean {
  return !!user && ADMIN_EMAILS.includes(user.email ?? '');
}
