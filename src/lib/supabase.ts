import { createClient } from '@supabase/supabase-js'
import { env } from './env'

// Only the public anon key is used. Access control lives in RLS.
export const supabase = createClient(
  env.supabaseUrl || 'http://localhost:54321',
  env.supabaseAnonKey || 'missing-anon-key',
  { auth: { persistSession: true, autoRefreshToken: true } },
)
