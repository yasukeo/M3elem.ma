import { isSupabaseConfigured } from '@/lib/supabase';

import { mockRepository } from './mockRepository';
import type { Repository } from './repository';
import { supabaseRepository } from './supabaseRepository';

/** Supabase when EXPO_PUBLIC_SUPABASE_* are set, local mock data otherwise. */
export const repo: Repository = isSupabaseConfigured ? supabaseRepository : mockRepository;
