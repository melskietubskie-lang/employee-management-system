import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AuthProvider from '@/auth/AuthProvider'
import { Provider } from '@/components/ui/provider'
import { Toaster } from '@/components/ui/toaster'
import Router from '@/routes/Router'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </Provider>
  </StrictMode>
)
