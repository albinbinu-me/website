'use client';

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

function getFirebaseApp(cfg: FirebaseClientConfig): FirebaseApp {
  if (getApps().length > 0) {
    return getApp();
  }
  if (!cfg.apiKey || !cfg.authDomain || !cfg.projectId || !cfg.appId) {
    throw new Error('Firebase Google verification is not configured.');
  }
  return initializeApp(cfg);
}

/**
 * Triggers Google Sign-In via Firebase popup (with redirect fallback if popup is blocked).
 */
export async function signInWithGoogleFirebase(cfg: FirebaseClientConfig): Promise<string> {
  const auth = getAuth(getFirebaseApp(cfg));
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const credential = await signInWithPopup(auth, provider);
    return await credential.user.getIdToken(true);
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, provider);
      throw new Error('Redirecting to Google Sign-In...');
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google sign-in popup was closed before completing.');
    }
    throw err;
  }
}

/**
 * Reads any pending Firebase redirect sign-in credential when returning from mobile redirect login.
 */
export async function consumeGoogleRedirectIdToken(
  cfg: FirebaseClientConfig | null,
): Promise<string | null> {
  if (!cfg || !cfg.apiKey || !cfg.authDomain || !cfg.projectId || !cfg.appId) {
    return null;
  }
  const auth = getAuth(getFirebaseApp(cfg));
  const result = await getRedirectResult(auth);
  if (!result?.user) {
    return null;
  }
  return result.user.getIdToken(true);
}

/**
 * Signs out the browser's Firebase client auth state cleanly.
 */
export async function signOutFirebaseClient(cfg: FirebaseClientConfig | null): Promise<void> {
  if (!cfg || getApps().length === 0) {
    return;
  }
  const auth = getAuth(getFirebaseApp(cfg));
  await signOut(auth);
}
