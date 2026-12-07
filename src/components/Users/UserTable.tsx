import { Badge, Button, HStack, Skeleton, Stack, Table, Text } from '@chakra-ui/react'
import { LuPencil } from 'react-icons/lu'
import { USER_FIELDS, type AppUser } from '@/types/user'

interface UserTableProps {
    users: AppUser[]
    loading: boolean
    onEdit: (user: AppUser) => void
}

export default function UserTable({ users, loading, onEdit }: UserTableProps) {
    if (loading) {
        return (
            <Stack w='100%' gap='0.5rem'>
                {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} h='2.75rem' borderRadius='sm' />
                ))}
            </Stack>
        )
    }

    if (users.length === 0) {
        return <Text fontSize='0.875rem' color='fg.muted' py='2rem' textAlign='center'>No users found.</Text>
    }

    return (
        <Table.ScrollArea borderWidth='1px' borderRadius='sm' bg='bg.panel'>
            <Table.Root size={{ base: 'sm', md: 'md' }} interactive>
                <Table.Header bg='bg.subtle'>
                    <Table.Row>
                        {USER_FIELDS.map((col) => (
                            <Table.ColumnHeader key={col.key} whiteSpace='nowrap' fontSize='0.8125rem'>{col.label}</Table.ColumnHeader>
                        ))}
                        <Table.ColumnHeader whiteSpace='nowrap' fontSize='0.8125rem'>Role</Table.ColumnHeader>
                        <Table.ColumnHeader textAlign='right' whiteSpace='nowrap' fontSize='0.8125rem'>Actions</Table.ColumnHeader>
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {users.map((user) => (
                        <Table.Row key={user.id}>
                            {USER_FIELDS.map((col) => (
                                <Table.Cell key={col.key} whiteSpace='nowrap' fontSize='0.875rem'>{user[col.key] || '—'}</Table.Cell>
                            ))}
                            <Table.Cell whiteSpace='nowrap'>
                                <Badge size='sm' colorPalette={user.is_admin ? 'blue' : 'gray'}>{user.is_admin ? 'Admin' : 'Non-Admin'}</Badge>
                            </Table.Cell>
                            <Table.Cell textAlign='right' whiteSpace='nowrap'>
                                <HStack justify='flex-end'>
                                    <Button size='xs' variant='outline' onClick={() => onEdit(user)}><LuPencil /> Edit</Button>
                                </HStack>
                            </Table.Cell>
                        </Table.Row>
                    ))}
                </Table.Body>
            </Table.Root>
        </Table.ScrollArea>
    )
}
