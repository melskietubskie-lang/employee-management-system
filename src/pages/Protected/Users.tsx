import { Alert, Button, HStack, Heading, Stack } from '@chakra-ui/react'
import { useState } from 'react'
import { LuPlus } from 'react-icons/lu'
import { useAuth } from '@/auth/auth-context'
import UserFormDialog from '@/components/dialogs/UserFormDialog'
import UserTable from '@/components/Users/UserTable'
import { useUsers } from '@/hooks/useUsers'
import type { AppUser, UserFormValues } from '@/types/user'

export default function Users() {
    const { user: currentUser, isAdmin, refreshSession } = useAuth()
    const { users, loading, error, addUser, updateUser, reload } = useUsers()
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selected, setSelected] = useState<AppUser | null>(null)

    // Defense in depth: the route is already wrapped in <RequireAdmin />.
    if (!isAdmin) return null

    const handleAdd = () => {
        setSelected(null)
        setDialogOpen(true)
    }

    const handleEdit = (user: AppUser) => {
        setSelected(user)
        setDialogOpen(true)
    }

    const handleSubmit = async (values: UserFormValues): Promise<boolean> => {
        const saved = selected ? await updateUser(selected.id, values) : await addUser(values)
        // If an admin edits their own row, refresh the stored session so the header stays accurate.
        if (saved && selected && selected.id === currentUser?.id) await refreshSession()
        return saved
    }

    return (
        <Stack w='100%' gap='1.25rem'>
            <HStack justify='space-between' align='center' flexWrap='wrap' gap='0.75rem'>
                <Heading fontSize={{ base: '1.25rem', md: '1.5rem' }} fontWeight='600'>Users</Heading>
                <Button size={{ base: 'xs', md: 'sm' }} onClick={handleAdd}><LuPlus /> Add User</Button>
            </HStack>

            {error ? (
                <Alert.Root status='error' borderRadius='sm' alignItems='center'>
                    <Alert.Indicator />
                    <Alert.Content>
                        <Alert.Title>Could not load users</Alert.Title>
                        <Alert.Description>{error}</Alert.Description>
                    </Alert.Content>
                    <Button size='sm' variant='outline' onClick={() => { void reload() }}>Retry</Button>
                </Alert.Root>
            ) : (
                <UserTable users={users} loading={loading} onEdit={handleEdit} />
            )}

            {dialogOpen && (
                <UserFormDialog
                    key={selected?.id ?? 'new'}
                    open={dialogOpen}
                    user={selected}
                    isSelf={Boolean(selected && selected.id === currentUser?.id)}
                    onClose={() => setDialogOpen(false)}
                    onSubmit={handleSubmit}
                />
            )}
        </Stack>
    )
}
