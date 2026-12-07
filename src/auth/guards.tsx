import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/auth-context'

export function RequireAuth() {
    const { user } = useAuth()
    const location = useLocation()
    if (!user) return <Navigate to='/login' replace state={{ from: location.pathname }} />
    return <Outlet />
}

export function RequireAdmin() {
    const { user, isAdmin } = useAuth()
    const location = useLocation()
    if (!user) return <Navigate to='/login' replace state={{ from: location.pathname }} />
    if (!isAdmin) return <Navigate to='/dashboard' replace />
    return <Outlet />
}

export function GuestOnly({ children }: { children: ReactNode }) {
    const { user } = useAuth()
    const location = useLocation()
    if (user) {
        const from = (location.state as { from?: string } | null)?.from
        return <Navigate to={from ?? '/dashboard'} replace />
    }
    return <>{children}</>
}
