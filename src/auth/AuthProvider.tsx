import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
    AUTH_STORAGE_KEY,
    AuthContext,
    readStoredSession,
    type AuthContextValue,
    type LoginResult,
    type SessionUser,
} from '@/auth/auth-context'
import { hashPassword, verifyPassword } from '@/auth/password'
import { USER_TABLE } from '@/types/user'
import { supabaseRest } from '@/utils/supabaseRest'

interface UserRecord extends SessionUser {
    password_salt: string | null
    password_hash: string | null
}

export default function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<SessionUser | null>(() => readStoredSession())
    const [isLoggingIn, setIsLoggingIn] = useState(false)

    useEffect(() => {
        const handleStorage = (event: StorageEvent) => {
            if (event.key === AUTH_STORAGE_KEY) setUser(readStoredSession())
        }
        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [])

    const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
        const normalizedEmail = email.trim().toLowerCase()
        if (!normalizedEmail || !password) {
            return { ok: false, error: 'Please enter your email and password.' }
        }

        setIsLoggingIn(true)
        try {
            const { ok, data, error } = await supabaseRest<UserRecord[]>(
                `${USER_TABLE}?email=eq.${encodeURIComponent(normalizedEmail)}&select=id,full_name,email,is_admin,password_salt,password_hash`,
            )
            if (!ok) return { ok: false, error: error ?? 'Unable to sign in right now.' }

            const record = Array.isArray(data) ? data[0] : undefined
            if (!record) return { ok: false, error: 'Invalid email or password.' }
            if (!record.password_salt || !record.password_hash) {
                return { ok: false, error: 'This account has no password set yet. Ask an administrator to reset it.' }
            }

            const passwordMatches = await verifyPassword(password, record.password_salt, record.password_hash)
            if (!passwordMatches) return { ok: false, error: 'Invalid email or password.' }

            const session: SessionUser = {
                id: record.id,
                full_name: record.full_name,
                email: record.email,
                is_admin: Boolean(record.is_admin),
            }
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
            setUser(session)
            return { ok: true }
        } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : 'Unable to sign in right now.' }
        } finally {
            setIsLoggingIn(false)
        }
    }, [])

    const changePassword = useCallback(
        async (currentPassword: string, newPassword: string): Promise<LoginResult> => {
            if (!user) return { ok: false, error: 'You are not signed in.' }
            try {
                const { ok, data, error } = await supabaseRest<UserRecord[]>(
                    `${USER_TABLE}?id=eq.${encodeURIComponent(user.id)}&select=id,password_salt,password_hash`,
                )
                if (!ok) return { ok: false, error: error ?? 'Unable to verify your current password.' }

                const record = Array.isArray(data) ? data[0] : undefined
                if (!record) return { ok: false, error: 'Your account could not be found.' }
                if (!record.password_salt || !record.password_hash) {
                    return { ok: false, error: 'This account has no password set. Ask an administrator to reset it.' }
                }
                if (!(await verifyPassword(currentPassword, record.password_salt, record.password_hash))) {
                    return { ok: false, error: 'Your current password is incorrect.' }
                }

                const { salt, hash } = await hashPassword(newPassword)
                const patch = await supabaseRest<null>(`${USER_TABLE}?id=eq.${encodeURIComponent(user.id)}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ password_salt: salt, password_hash: hash }),
                })
                if (!patch.ok) return { ok: false, error: patch.error ?? 'Unable to update your password.' }

                return { ok: true }
            } catch (error) {
                return { ok: false, error: error instanceof Error ? error.message : 'Unable to update your password.' }
            }
        },
        [user],
    )

    // Pull the signed-in user's public fields back from the database after they edit their own row.
    const refreshSession = useCallback(async () => {
        if (!user) return
        const { ok, data } = await supabaseRest<SessionUser[]>(
            `${USER_TABLE}?id=eq.${encodeURIComponent(user.id)}&select=id,full_name,email,is_admin`,
        )
        const record = ok && Array.isArray(data) ? data[0] : undefined
        if (!record) return
        const next: SessionUser = {
            id: record.id,
            full_name: record.full_name,
            email: record.email,
            is_admin: Boolean(record.is_admin),
        }
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next))
        setUser(next)
    }, [user])

    const logout = useCallback(() => {
        localStorage.removeItem(AUTH_STORAGE_KEY)
        setUser(null)
    }, [])

    const value = useMemo<AuthContextValue>(
        () => ({ user, isAdmin: Boolean(user?.is_admin), isLoggingIn, login, changePassword, refreshSession, logout }),
        [user, isLoggingIn, login, changePassword, refreshSession, logout],
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
