import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * Phone OTP sign-in. With Supabase configured it uses Supabase Auth (real SMS, or the
 * test numbers set in the dashboard). Without it, a local demo session accepts DEMO_CODE.
 */
export const DEMO_CODE = '123456';
const DEMO_KEY = 'hrayfi.demo-session.v1';

type AuthState = {
  status: 'loading' | 'signedOut' | 'signedIn';
  userId: string | null;
  phone: string | null;
};

export const useAuth = create<AuthState>()(() => ({ status: 'loading', userId: null, phone: null }));

export const isDemoAuth = !isSupabaseConfigured;

export async function initAuth(): Promise<void> {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    useAuth.setState(user ? { status: 'signedIn', userId: user.id, phone: user.phone ? `+${user.phone.replace(/^\+/, '')}` : null } : { status: 'signedOut', userId: null, phone: null });
    supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      useAuth.setState(u ? { status: 'signedIn', userId: u.id, phone: u.phone ? `+${u.phone.replace(/^\+/, '')}` : null } : { status: 'signedOut', userId: null, phone: null });
    });
    return;
  }
  try {
    const raw = await AsyncStorage.getItem(DEMO_KEY);
    const saved = raw ? (JSON.parse(raw) as { userId: string; phone: string }) : null;
    useAuth.setState(saved ? { status: 'signedIn', ...saved } : { status: 'signedOut', userId: null, phone: null });
  } catch {
    useAuth.setState({ status: 'signedOut', userId: null, phone: null });
  }
}

export async function sendOtp(phoneE164: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.auth.signInWithOtp({ phone: phoneE164 });
    if (error) throw error;
  }
}

/** @returns true when the code was accepted. */
export async function verifyOtp(phoneE164: string, code: string): Promise<boolean> {
  if (supabase) {
    const { data, error } = await supabase.auth.verifyOtp({ phone: phoneE164, token: code, type: 'sms' });
    return !error && !!data.session;
  }
  if (code !== DEMO_CODE) return false;
  const session = { userId: `demo-${phoneE164.slice(-9)}`, phone: phoneE164 };
  await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(session));
  useAuth.setState({ status: 'signedIn', ...session });
  return true;
}

export async function signOut(): Promise<void> {
  if (supabase) {
    await supabase.auth.signOut();
    return;
  }
  await AsyncStorage.removeItem(DEMO_KEY);
  useAuth.setState({ status: 'signedOut', userId: null, phone: null });
}
