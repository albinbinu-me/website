'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { PortalCustomer } from '@/lib/auth';
import {
  consumeGoogleRedirectIdToken,
  signOutFirebaseClient,
  type FirebaseClientConfig,
} from '@/lib/firebase-client';

export const CUSTOMER_AUTH_EVENT = 'mod-customer-auth-changed';

export type AuthModalMode = 'login' | 'signup';

interface CustomerAuthContextValue {
  customer: PortalCustomer | null;
  authEnabled: boolean;
  firebaseConfig: FirebaseClientConfig | null;
  loading: boolean;
  modalOpen: boolean;
  modalDefaultMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  setCustomer: (customer: PortalCustomer | null) => void;
  logout: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomerState] = useState<PortalCustomer | null>(null);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseClientConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDefaultMode, setModalDefaultMode] = useState<AuthModalMode>('login');

  const setCustomer = useCallback((next: PortalCustomer | null) => {
    setCustomerState(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(CUSTOMER_AUTH_EVENT));
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/customer/me', { cache: 'no-store' })
      .then(async (res) => {
        if (!active || !res.ok) {
          return;
        }
        const json = (await res.json()) as {
          enabled?: boolean;
          firebaseConfig?: FirebaseClientConfig | null;
          customer?: PortalCustomer | null;
        };
        if (!active) {
          return;
        }
        const fbCfg = json.firebaseConfig ?? null;
        setAuthEnabled(Boolean(json.enabled));
        setFirebaseConfig(fbCfg);
        setCustomerState(json.customer ?? null);

        if (!json.customer && fbCfg) {
          const redirectToken = await consumeGoogleRedirectIdToken(fbCfg).catch(() => null);
          if (active && redirectToken) {
            const exchangeRes = await fetch('/api/auth/customer/firebase', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ idToken: redirectToken }),
            });
            const exchangeJson = (await exchangeRes.json().catch(() => ({}))) as {
              customer?: PortalCustomer;
            };
            if (active && exchangeRes.ok && exchangeJson.customer) {
              setCustomerState(exchangeJson.customer);
            }
          }
        }
      })
      .catch(() => {
        // Leave logged out silently on transient error
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const openAuthModal = useCallback((mode: AuthModalMode = 'login') => {
    setModalDefaultMode(mode);
    setModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/customer/logout', { method: 'POST' });
    await signOutFirebaseClient(firebaseConfig).catch(() => {
      // Ignore client Firebase sign-out cleanup errors
    });
    setCustomer(null);
  }, [firebaseConfig, setCustomer]);

  const value = useMemo<CustomerAuthContextValue>(
    () => ({
      customer,
      authEnabled,
      firebaseConfig,
      loading,
      modalOpen,
      modalDefaultMode,
      openAuthModal,
      closeAuthModal,
      setCustomer,
      logout,
    }),
    [
      customer,
      authEnabled,
      firebaseConfig,
      loading,
      modalOpen,
      modalDefaultMode,
      openAuthModal,
      closeAuthModal,
      setCustomer,
      logout,
    ],
  );

  return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>;
}

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error('useCustomerAuth must be used inside CustomerAuthProvider.');
  }
  return ctx;
}
