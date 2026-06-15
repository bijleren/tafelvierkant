import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { useStudent } from './StudentContext';

export type LicenseStatusCode = 'trial' | 'active' | 'grace' | 'expired' | 'none';

export interface LicenseStatusInfo {
  status: LicenseStatusCode;
  licenseType: string | null;
  tierChosen: string | null;
  amountCents: number | null;
  daysRemaining: number | null;
  validUntil: string | null;
  graceUntil: string | null;
}

export interface QueuedLicense {
  licenseId: string;
  validFrom: string;
  validUntil: string;
  tierChosen: string | null;
}

export interface PurchaseState {
  coveredUntil: string | null;
  hasActive: boolean;
  hasQueued: boolean;
  canPurchase: boolean;
  queuedFrom: string | null;
  queuedUntil: string | null;
}

interface LicenseContextType {
  licenseStatus: LicenseStatusInfo | null;
  loading: boolean;
  hasAccess: boolean;
  queuedLicense: QueuedLicense | null;
  purchaseState: PurchaseState | null;
  refresh: () => void;
}

const LicenseContext = createContext<LicenseContextType | undefined>(undefined);

// This product key is shared with the Woordenschat/Bijleren ecosystem.
// One license covers all Bijleren tools for the same school/family.
const PRODUCT = 'woordenschat';

export function LicenseProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { activeSchool } = useStudent();
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatusInfo | null>(null);
  const [queuedLicense, setQueuedLicense] = useState<QueuedLicense | null>(null);
  const [purchaseState, setPurchaseState] = useState<PurchaseState | null>(null);
  const [loading, setLoading] = useState(false);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion(v => v + 1), []);

  useEffect(() => {
    if (!user || !activeSchool) {
      setLicenseStatus(null);
      setQueuedLicense(null);
      setPurchaseState(null);
      return;
    }

    setLoading(true);
    const schoolId = activeSchool.id;

    Promise.all([
      supabase.rpc('school_license_status', { p_school_id: schoolId, p_product: PRODUCT }),
      supabase.rpc('school_upcoming_licenses', { p_school_id: schoolId, p_product: PRODUCT }),
      supabase.rpc('family_purchase_state', { p_school_id: schoolId, p_product: PRODUCT }),
    ]).then(([statusRes, upcomingRes, purchaseRes]) => {
      // school_license_status returns one row (RIGHT JOIN guarantees it)
      const raw = statusRes.data;
      const row = Array.isArray(raw) ? raw[0] : raw;

      if (row?.status !== undefined) {
        setLicenseStatus({
          status: row.status as LicenseStatusCode,
          licenseType: row.license_type ?? null,
          tierChosen: row.tier_chosen ?? null,
          amountCents: row.amount_cents ?? null,
          daysRemaining: row.days_remaining ?? null,
          validUntil: row.valid_until ?? null,
          graceUntil: row.grace_until ?? null,
        });
      } else {
        setLicenseStatus({
          status: 'none',
          licenseType: null, tierChosen: null, amountCents: null,
          daysRemaining: null, validUntil: null, graceUntil: null,
        });
      }

      const upcoming = Array.isArray(upcomingRes.data) ? upcomingRes.data : [];
      type UpcomingRow = { is_queued: boolean; license_id: string; valid_from: string; valid_until: string; tier_chosen: string | null };
      const queued = (upcoming as UpcomingRow[]).find(r => r.is_queued);
      setQueuedLicense(queued
        ? { licenseId: queued.license_id, validFrom: queued.valid_from, validUntil: queued.valid_until, tierChosen: queued.tier_chosen }
        : null
      );

      const ps = Array.isArray(purchaseRes.data) ? purchaseRes.data[0] : purchaseRes.data;
      setPurchaseState(ps ? {
        coveredUntil: ps.covered_until ?? null,
        hasActive:    ps.has_active    ?? false,
        hasQueued:    ps.has_queued    ?? false,
        canPurchase:  ps.can_purchase  ?? true,
        queuedFrom:   ps.queued_from   ?? null,
        queuedUntil:  ps.queued_until  ?? null,
      } : { coveredUntil: null, hasActive: false, hasQueued: false, canPurchase: true, queuedFrom: null, queuedUntil: null });

      setLoading(false);
    });
  }, [user, activeSchool, version]);

  const hasAccess = !!(licenseStatus && ['trial', 'active', 'grace'].includes(licenseStatus.status));

  return (
    <LicenseContext.Provider value={{ licenseStatus, loading, hasAccess, queuedLicense, purchaseState, refresh }}>
      {children}
    </LicenseContext.Provider>
  );
}

export function useLicense() {
  const ctx = useContext(LicenseContext);
  if (!ctx) throw new Error('useLicense must be used within LicenseProvider');
  return ctx;
}
