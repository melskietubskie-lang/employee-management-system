import { createContext, useContext } from 'react'

export interface SessionUser {
    id: string
    full_name: string
    email: string
    is_admin: boolean
}

export interface LoginResult {
    ok: boolean
    error?: string
}

export interface AuthContextValue {
    user: SessionUser | null
    isAdmin: boolean
    isLoggingIn: boolean
    login: (email: string, password: string) => Promise<LoginResult>
    changePassword: (currentPassword: string, newPassword: string) => Promise<LoginResult>
    refreshSession: () => Promise<void>
    logout: () => void
}

export const AUTH_STORAGE_KEY = 'ems.session'

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext)
    if (!context) throw new Error('useAuth must be used within an AuthProvider.')
    return context
}

export function readStoredSession(): SessionUser | null {
    try {
        const raw = localStorage.getItem(AUTH_STORAGE_KEY)
        if (!raw) return null
        const parsed: unknown = JSON.parse(raw)
        if (typeof parsed !== 'object' || parsed === null) return null
        const candidate = parsed as Partial<SessionUser>
        if (typeof candidate.id !== 'string' || typeof candidate.email !== 'string' || typeof candidate.is_admin !== 'boolean') {
            return null
        }
        return {
            id: candidate.id,
            full_name: candidate.full_name ?? '',
            email: candidate.email,
            is_admin: candidate.is_admin,
        }
    } catch {
        return null
    }
}
