const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const envError: string | null =
  !url || !anonKey || url.includes('YOUR-PROJECT')
    ? 'Missing Supabase settings. Copy .env.example to .env and fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    : null

export const env = { supabaseUrl: url ?? '', supabaseAnonKey: anonKey ?? '' }
