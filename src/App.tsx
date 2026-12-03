import { BrowserRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'
import { envError } from '@/lib/env'
import { AuthProvider } from '@/hooks/useAuth'
import { Toaster } from '@/components/ui/Toaster'
import { AppRoutes } from './router'

export default function App() {
  if (envError) {
    return (
      <div className="mx-auto max-w-lg p-10">
        <h1 className="text-2xl font-semibold">Setup needed</h1>
        <p className="mt-2 text-stone-700">{envError}</p>
      </div>
    )
  }
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  )
}
