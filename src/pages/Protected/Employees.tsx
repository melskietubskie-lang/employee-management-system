import { Alert, Button, HStack, Heading, Stack } from '@chakra-ui/react'
import { useState } from 'react'
import { LuPlus } from 'react-icons/lu'
import { useAuth } from '@/auth/auth-context'
import ConfirmDialog from '@/components/dialogs/ConfirmDialog'
import EmployeeFormDialog from '@/components/dialogs/EmployeeFormDialog'
import EmployeeTable from '@/components/Employees/EmployeeTable'
import { useEmployees } from '@/hooks/useEmployees'
import type { Employee, EmployeeFormValues } from '@/types/employee'

export default function Employees() {
    const { isAdmin } = useAuth()
    const { employees, loading, error, addEmployee, updateEmployee, deleteEmployee, reload } = useEmployees()
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selected, setSelected] = useState<Employee | null>(null)
    const [pendingDelete, setPendingDelete] = useState<Employee | null>(null)
    const [deleting, setDeleting] = useState(false)

    const handleAddClick = () => {
        setSelected(null)
        setDialogOpen(true)
    }

    const handleEditClick = (employee: Employee) => {
        setSelected(employee)
        setDialogOpen(true)
    }

    const handleSubmit = async (values: EmployeeFormValues) =>
        selected ? updateEmployee(selected.id, values) : addEmployee(values)

    const handleConfirmDelete = async () => {
        if (!pendingDelete) return
        setDeleting(true)
        const deleted = await deleteEmployee(pendingDelete.id)
        setDeleting(false)
        if (deleted) setPendingDelete(null)
    }

    return (
        <Stack w='100%' gap='1.25rem'>
            <HStack justify='space-between' align='center' flexWrap='wrap' gap='0.75rem'>
                <Heading fontSize={{ base: '1.25rem', md: '1.5rem' }} fontWeight='600'>Employees</Heading>
                {isAdmin && (
                    <Button size={{ base: 'xs', md: 'sm' }} onClick={handleAddClick}><LuPlus /> Add Employee</Button>
                )}
            </HStack>

            {error ? (
                <Alert.Root status='error' borderRadius='sm' alignItems='center'>
                    <Alert.Indicator />
                    <Alert.Content>
                        <Alert.Title>Could not load employees</Alert.Title>
                        <Alert.Description>{error}</Alert.Description>
                    </Alert.Content>
                    <Button size='sm' variant='outline' onClick={() => { void reload() }}>Retry</Button>
                </Alert.Root>
            ) : (
                <EmployeeTable
                    employees={employees}
                    isAdmin={isAdmin}
                    loading={loading}
                    onEdit={handleEditClick}
                    onRequestDelete={setPendingDelete}
                />
            )}

            {dialogOpen && (
                <EmployeeFormDialog
                    key={selected?.id ?? 'new'}
                    open={dialogOpen}
                    employee={selected}
                    onClose={() => setDialogOpen(false)}
                    onSubmit={handleSubmit}
                />
            )}

            {pendingDelete && (
                <ConfirmDialog
                    open
                    title='Delete employee?'
                    description={`This will permanently remove ${pendingDelete.f_name} ${pendingDelete.l_name}.`}
                    confirmLabel='Delete'
                    loading={deleting}
                    onClose={() => setPendingDelete(null)}
                    onConfirm={handleConfirmDelete}
                />
            )}
        </Stack>
    )
}
