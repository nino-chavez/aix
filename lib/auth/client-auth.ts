/**
 * Client-side Authentication Utilities
 * For use in Client Components
 */

import { createBrowserClient } from '@supabase/ssr';
import type { User, Session } from '@supabase/supabase-js';

export interface AuthUser {
  id: string;
  email: string;
  user_metadata: {
    full_name?: string;
    avatar_url?: string;
  };
}

export interface SignUpData {
  email: string;
  password: string;
  full_name?: string;
}

export interface SignInData {
  email: string;
  password: string;
}

/**
 * Get Supabase client for client-side auth
 */
export function getSupabaseClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

/**
 * Sign up new user
 * Note: User profile creation is handled server-side in auth callback
 * This ensures proper separation of concerns and security
 */
export async function signUp(data: SignUpData): Promise<{
  user: User | null;
  session: Session | null;
  error: Error | null;
}> {
  const supabase = getSupabaseClient();

  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        full_name: data.full_name,
      },
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  // If email confirmations are disabled, user is immediately signed in
  // Profile will be created via auth state change or on next page load
  // If confirmations are enabled, profile created when they click email link -> callback

  return {
    user: authData.user,
    session: authData.session,
    error,
  };
}

/**
 * Sign in existing user
 */
export async function signIn(data: SignInData): Promise<{
  user: User | null;
  session: Session | null;
  error: Error | null;
}> {
  const supabase = getSupabaseClient();

  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  });

  return {
    user: authData.user,
    session: authData.session,
    error,
  };
}

/**
 * Sign in with Google OAuth
 */
export async function signInWithGoogle(): Promise<{
  error: Error | null;
}> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  return { error };
}

/**
 * Sign out current user
 */
export async function signOut(): Promise<{ error: Error | null }> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  return { error };
}

/**
 * Get current session
 */
export async function getSession(): Promise<{
  session: Session | null;
  error: Error | null;
}> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();

  return {
    session: data.session,
    error,
  };
}

/**
 * Get current user
 */
export async function getCurrentUser(): Promise<{
  user: User | null;
  error: Error | null;
}> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getUser();

  return {
    user: data.user,
    error,
  };
}

/**
 * Send password reset email
 */
export async function resetPassword(email: string): Promise<{
  error: Error | null;
}> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });

  return { error };
}

/**
 * Update password (after reset)
 */
export async function updatePassword(newPassword: string): Promise<{
  error: Error | null;
}> {
  const supabase = getSupabaseClient();

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  return { error };
}

/**
 * Subscribe to auth state changes
 */
export function onAuthStateChange(
  callback: (event: string, session: Session | null) => void
) {
  const supabase = getSupabaseClient();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(callback);

  return subscription;
}
