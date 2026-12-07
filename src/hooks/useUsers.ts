import { useCallback, useEffect, useState } from 'react'
import { hashPassword } from '@/auth/password'
import { USER_TABLE, type AppUser, type UserFormValues } from '@/types/user'
import { notifyTransaction } from '@/utils/notify'
import { supabaseRest } from '@/utils/supabaseRest'
import { normalizeEmail } from '@/utils/validation'

// Never select password columns when listing users; hashes stay out of the client.
const PUBLIC_SELECT = 'id,full_name,email,is_admin'

const sortByFullName = (list: AppUser[]) => [...list].sort((a, b) => a.full_name.localeCompare(b.full_name))

const messageForWriteError = (requestError: string | null, fallback: string) =>
    requestError?.toLowerCase().includes('duplicate key') ? 'That email is already registered.' : (requestError ?? fallback)

export function useUsers() {
    const [users, setUsers] = useState<AppUser[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchUsers = useCallback(async () => {
        const { ok, data, error: requestError } = await supabaseRest<AppUser[]>(`${USER_TABLE}?select=${PUBLIC_SELECT}&order=full_name.asc`)
        if (!ok || !Array.isArray(data)) {
            setUsers([])
            setError(requestError ?? 'Failed to load users.')
            setLoading(false)
            return
        }
        setUsers(sortByFullName(data))
        setError(null)
        setLoading(false)
    }, [])

    useEffect(() => {
        let active = true
        const run = async () => {
            await Promise.resolve()
            if (active) await fetchUsers()
        }
        void run()
        return () => {
            active = false
        }
    }, [fetchUsers])

    const reload = useCallback(async () => {
        setLoading(true)
        setError(null)
        await fetchUsers()
    }, [fetchUsers])

    const addUser = useCallback(
        async (values: UserFormValues): Promise<boolean> => {
            try {
                const { salt, hash } = await hashPassword(values.password)
                const payload = {
                    full_name: values.full_name.trim(),
                    email: normalizeEmail(values.email),
                    is_admin: values.is_admin,
                    password_salt: salt,
                    password_hash: hash,
                }
                const { ok, data, error: requestError } = await supabaseRest<AppUser[]>(`${USER_TABLE}?select=${PUBLIC_SELECT}`, {
                    method: 'POST',
                    headers: { Prefer: 'return=representation' },
                    body: JSON.stringify(payload),
                })
                if (!ok) {
                    notifyTransaction(false, '', messageForWriteError(requestError, 'Failed to add user.'))
                    return false
                }

                const created = data?.[0]
                if (created) setUsers((prev) => sortByFullName([...prev, created]))
                else await fetchUsers()
                notifyTransaction(true, 'User added', '')
                return true
            } catch (caught) {
                notifyTransaction(false, '', caught instanceof Error ? caught.message : 'Failed to add user.')
                return false
            }
        },
        [fetchUsers],
    )

    const updateUser = useCallback(
        async (id: string, values: UserFormValues): Promise<boolean> => {
            try {
                const payload: Record<string, unknown> = {
                    full_name: values.full_name.trim(),
                    email: normalizeEmail(values.email),
                    is_admin: values.is_admin,
                }
                // Blank password means "keep the current one"; only re-hash when the admin typed a new one.
                if (values.password) {
                    const { salt, hash } = await hashPassword(values.password)
                    payload.password_salt = salt
                    payload.password_hash = hash
                }

                const { ok, data, error: requestError } = await supabaseRest<AppUser[]>(
                    `${USER_TABLE}?id=eq.${encodeURIComponent(id)}&select=${PUBLIC_SELECT}`,
                    {
                        method: 'PATCH',
                        headers: { Prefer: 'return=representation' },
                        body: JSON.stringify(payload),
                    },
                )
                if (!ok) {
                    notifyTransaction(false, '', messageForWriteError(requestError, 'Failed to update user.'))
                    return false
                }

                const updated = data?.[0]
                if (updated) {
                    setUsers((prev) => sortByFullName(prev.map((user) => (user.id === id ? updated : user))))
                } else {
                    await fetchUsers()
                }
                notifyTransaction(true, 'User updated', '')
                return true
            } catch (caught) {
                notifyTransaction(false, '', caught instanceof Error ? caught.message : 'Failed to update user.')
                return false
            }
        },
        [fetchUsers],
    )

    return { users, loading, error, addUser, updateUser, reload }
}
