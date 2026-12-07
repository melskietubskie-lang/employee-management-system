import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/auth/auth-context'
import { decryptPhone, encryptPhone } from '@/auth/crypto'
import { EMPLOYEE_TABLE, type Employee, type EmployeeFormValues } from '@/types/employee'
import { notifyTransaction } from '@/utils/notify'
import { supabaseRest } from '@/utils/supabaseRest'
import { normalizeEmail } from '@/utils/validation'

const ADMIN_SELECT = '*'
const STAFF_SELECT = 'id,f_name,m_name,l_name,ext_name'

const sortByFirstName = (list: Employee[]) => [...list].sort((a, b) => a.f_name.localeCompare(b.f_name))

async function decryptPhoneSafe(value?: string): Promise<string> {
    if (!value) return ''
    try {
        return await decryptPhone(value)
    } catch {
        return ''
    }
}

export function useEmployees() {
    const { isAdmin } = useAuth()
    const [employees, setEmployees] = useState<Employee[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchEmployees = useCallback(async () => {
        const select = isAdmin ? ADMIN_SELECT : STAFF_SELECT
        const { ok, data, error: requestError } = await supabaseRest<Employee[]>(
            `${EMPLOYEE_TABLE}?select=${select}&order=f_name.asc`,
        )

        if (!ok || !Array.isArray(data)) {
            setEmployees([])
            setError(requestError ?? 'Failed to load employees.')
            setLoading(false)
            return
        }

        let rows = data
        if (isAdmin) {
            rows = await Promise.all(data.map(async (row) => ({ ...row, phone: await decryptPhoneSafe(row.phone) })))
        }

        setEmployees(sortByFirstName(rows))
        setError(null)
        setLoading(false)
    }, [isAdmin])

    useEffect(() => {
        let active = true
        const run = async () => {
            await Promise.resolve()
            if (active) await fetchEmployees()
        }
        void run()
        return () => {
            active = false
        }
    }, [fetchEmployees])

    const reload = useCallback(async () => {
        setLoading(true)
        setError(null)
        await fetchEmployees()
    }, [fetchEmployees])

    const addEmployee = useCallback(
        async (values: EmployeeFormValues): Promise<boolean> => {
            if (!isAdmin) {
                notifyTransaction(false, '', 'Only administrators can add employees.')
                return false
            }
            try {
                const payload = { ...values, email: normalizeEmail(values.email), phone: await encryptPhone(values.phone) }
                const { ok, data, error: requestError } = await supabaseRest<Employee[]>(EMPLOYEE_TABLE, {
                    method: 'POST',
                    headers: { Prefer: 'return=representation' },
                    body: JSON.stringify(payload),
                })
                if (!ok) {
                    notifyTransaction(false, '', requestError ?? 'Failed to add employee.')
                    return false
                }

                const created = data?.[0]
                if (created) {
                    setEmployees((prev) => sortByFirstName([...prev, { ...created, email: payload.email, phone: values.phone }]))
                } else {
                    await fetchEmployees()
                }
                notifyTransaction(true, 'Employee added', '')
                return true
            } catch (caught) {
                notifyTransaction(false, '', caught instanceof Error ? caught.message : 'Failed to add employee.')
                return false
            }
        },
        [isAdmin, fetchEmployees],
    )

    const updateEmployee = useCallback(
        async (id: string, values: EmployeeFormValues): Promise<boolean> => {
            if (!isAdmin) {
                notifyTransaction(false, '', 'Only administrators can update employees.')
                return false
            }
            try {
                const payload = { ...values, email: normalizeEmail(values.email), phone: await encryptPhone(values.phone) }
                const { ok, error: requestError } = await supabaseRest<Employee[]>(
                    `${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`,
                    {
                        method: 'PATCH',
                        headers: { Prefer: 'return=representation' },
                        body: JSON.stringify(payload),
                    },
                )
                if (!ok) {
                    notifyTransaction(false, '', requestError ?? 'Failed to update employee.')
                    return false
                }

                setEmployees((prev) =>
                    sortByFirstName(prev.map((employee) => (employee.id === id ? { ...employee, ...values, email: payload.email } : employee))),
                )
                notifyTransaction(true, 'Employee updated', '')
                return true
            } catch (caught) {
                notifyTransaction(false, '', caught instanceof Error ? caught.message : 'Failed to update employee.')
                return false
            }
        },
        [isAdmin],
    )

    const deleteEmployee = useCallback(
        async (id: string): Promise<boolean> => {
            if (!isAdmin) {
                notifyTransaction(false, '', 'Only administrators can delete employees.')
                return false
            }
            const { ok, error: requestError } = await supabaseRest<null>(`${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`, {
                method: 'DELETE',
            })
            if (!ok) {
                notifyTransaction(false, '', requestError ?? 'Failed to delete employee.')
                return false
            }
            setEmployees((prev) => prev.filter((employee) => employee.id !== id))
            notifyTransaction(true, 'Employee deleted', '')
            return true
        },
        [isAdmin],
    )

    return { employees, loading, error, addEmployee, updateEmployee, deleteEmployee, reload }
}
