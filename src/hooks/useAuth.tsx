import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { envError } from '@/lib/env'

interface AuthState {
  session: Session | null
  isAdmin: boolean
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

async function checkAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin')
  return !error && data === true
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(!envError)

  useEffect(() => {
    if (envError) return
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      const admin = data.session ? await checkAdmin() : false
      if (!admin && data.session) await supabase.auth.signOut()
      if (!active) return
      setSession(admin ? data.session : null)
      setIsAdmin(admin)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') { setSession(null); setIsAdmin(false) }
      else if (event === 'TOKEN_REFRESHED' && s) setSession(s)
    })
    return () => { active = false; sub.subscription.unsubscribe() }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    // Generic message: never reveal whether the email exists
    if (error || !data.session) throw new Error('Incorrect email or password.')
    const admin = await checkAdmin()
    if (!admin) {
      await supabase.auth.signOut()
      throw new Error('Access denied.')
    }
    setSession(data.session)
    setIsAdmin(true)
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setSession(null)
    setIsAdmin(false)
  }, [])

  const value = useMemo(() => ({ session, isAdmin, loading, signIn, signOut }), [session, isAdmin, loading, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
