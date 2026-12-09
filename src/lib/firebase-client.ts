'use client';

import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type ConfirmationResult,
} from 'firebase/auth';

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

declare global {
  var __modPhoneRecaptcha: RecaptchaVerifier | undefined;
}

function getFirebaseApp(cfg: FirebaseClientConfig): FirebaseApp {
  if (getApps().length > 0) {
    return getApp();
  }
  if (!cfg.apiKey || !cfg.authDomain || !cfg.projectId || !cfg.appId) {
    throw new Error('Firebase verification is not configured.');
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
 * Sends a 6-digit SMS OTP to an Indian (+91) phone number via Firebase Phone Auth + invisible reCAPTCHA.
 */
export async function sendPhoneOtpFirebase(
  rawTenDigits: string,
  recaptchaContainerId: string,
  cfg: FirebaseClientConfig,
): Promise<ConfirmationResult> {
  const digits = rawTenDigits.replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) {
    throw new Error('Please enter a valid 10-digit Indian mobile number.');
  }

  const auth = getAuth(getFirebaseApp(cfg));

  if (globalThis.__modPhoneRecaptcha) {
    try {
      globalThis.__modPhoneRecaptcha.clear();
    } catch {
      // Ignore cleared instance errors
    }
    globalThis.__modPhoneRecaptcha = undefined;
  }

  const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
    size: 'invisible',
  });
  globalThis.__modPhoneRecaptcha = verifier;

  try {
    const e164 = `+91${digits}`;
    return await signInWithPhoneNumber(auth, e164, verifier);
  } catch (err) {
    try {
      verifier.clear();
    } catch {
      // Ignore cleanup errors
    }
    globalThis.__modPhoneRecaptcha = undefined;
    const code = (err as { code?: string } | null)?.code;
    if (code === 'auth/too-many-requests') {
      throw new Error('Too many OTP requests for this number. Please try again shortly.');
    }
    if (code === 'auth/invalid-phone-number') {
      throw new Error('Invalid mobile number format. Enter a 10-digit Indian number.');
    }
    if (code === 'auth/billing-not-enabled') {
      throw new Error(
        'SMS OTP requires Firebase test phone numbers or Blaze billing enabled in Firebase Console.',
      );
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error('Phone Sign-In is disabled in Firebase Console.');
    }
    throw err;
  }
}

/**
 * Confirms the 6-digit SMS OTP code and returns the verified Firebase ID token.
 */
export async function confirmPhoneOtpFirebase(
  confirmation: ConfirmationResult,
  otpCode: string,
): Promise<string> {
  const clean = otpCode.replace(/\D/g, '');
  if (clean.length !== 6) {
    throw new Error('Please enter the 6-digit verification code.');
  }
  try {
    const credential = await confirmation.confirm(clean);
    return await credential.user.getIdToken(true);
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === 'auth/invalid-verification-code') {
      throw new Error('Incorrect OTP code. Please check your SMS and try again.');
    }
    if (code === 'auth/code-expired') {
      throw new Error('OTP code expired. Please request a fresh code.');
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
