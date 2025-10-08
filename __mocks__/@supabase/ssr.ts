/**
 * Mock @supabase/ssr for testing
 */

import { createMockSupabaseClient } from '../supabase';

export const createServerClient = jest.fn(() => {
  return createMockSupabaseClient();
});

export const createBrowserClient = jest.fn(() => {
  return createMockSupabaseClient();
});
