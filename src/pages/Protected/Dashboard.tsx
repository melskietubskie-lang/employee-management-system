import { useState, type ReactNode } from 'react'
import { Badge, Box, Button, Flex, Heading, HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { LuKeyRound, LuUserCog, LuUsers } from 'react-icons/lu'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/auth-context'
import ChangePasswordDialog from '@/components/dialogs/ChangePasswordDialog'

interface ActionCardProps {
    icon: ReactNode
    title: string
    description: string
    actionLabel: string
    onAction: () => void
}

function ActionCard({ icon, title, description, actionLabel, onAction }: ActionCardProps) {
    return (
        <Box bg='bg.panel' borderWidth='1px' borderRadius='sm' p='1.25rem'>
            <Stack h='100%' justify='space-between' gap='1rem'>
                <Stack gap='0.75rem'>
                    <Flex align='center' justify='center' w='2.5rem' h='2.5rem' borderRadius='sm' bg='bg.subtle' color='fg.muted' fontSize='1.125rem'>
                        {icon}
                    </Flex>
                    <Box>
                        <Text fontWeight='600' fontSize='0.9375rem'>{title}</Text>
                        <Text fontSize='0.8125rem' color='fg.muted' mt='0.25rem'>{description}</Text>
                    </Box>
                </Stack>
                <Button size='sm' variant='outline' alignSelf='flex-start' onClick={onAction}>
                    {actionLabel}
                </Button>
            </Stack>
        </Box>
    )
}

export default function Dashboard() {
    const navigate = useNavigate()
    const { user, isAdmin } = useAuth()
    const [passwordOpen, setPasswordOpen] = useState(false)

    const firstName = user?.full_name?.trim().split(/\s+/)[0] || 'there'

    const cards = [
        {
            key: 'employees',
            icon: <LuUsers />,
            title: 'Employees',
            description: 'Browse the staff directory.',
            actionLabel: 'View employees',
            onAction: () => navigate('/employees'),
            adminOnly: false,
        },
        {
            key: 'users',
            icon: <LuUserCog />,
            title: 'Users',
            description: 'Manage accounts and access.',
            actionLabel: 'Manage users',
            onAction: () => navigate('/users'),
            adminOnly: true,
        },
        {
            key: 'security',
            icon: <LuKeyRound />,
            title: 'Security',
            description: 'Update the password for your account.',
            actionLabel: 'Change password',
            onAction: () => setPasswordOpen(true),
            adminOnly: false,
        },
    ].filter((card) => !card.adminOnly || isAdmin)

    return (
        <Stack w='100%' gap='1.5rem'>
            <Box as='section' bg='bg.panel' borderWidth='1px' borderRadius='sm' p={{ base: '1.25rem', md: '1.75rem' }}>
                <HStack justify='space-between' align='flex-start' flexWrap='wrap' gap='0.75rem'>
                    <Box>
                        <Text fontSize='0.75rem' color='fg.muted' fontWeight='600' letterSpacing='0.08em' textTransform='uppercase'>
                            Dashboard
                        </Text>
                        <Heading fontSize={{ base: '1.375rem', md: '1.625rem' }} fontWeight='600' mt='0.25rem'>
                            Welcome back, {firstName}
                        </Heading>
                        <Text fontSize='0.875rem' color='fg.muted' mt='0.375rem'>
                            Here is a quick overview of your workspace.
                        </Text>
                    </Box>
                    <Badge size='sm' colorPalette={isAdmin ? 'blue' : 'gray'} mt='0.25rem'>
                        {isAdmin ? 'Admin' : 'Staff'}
                    </Badge>
                </HStack>
            </Box>

            <SimpleGrid columns={{ base: 1, md: 3 }} gap='1rem'>
                {cards.map((card) => (
                    <ActionCard
                        key={card.key}
                        icon={card.icon}
                        title={card.title}
                        description={card.description}
                        actionLabel={card.actionLabel}
                        onAction={card.onAction}
                    />
                ))}
            </SimpleGrid>

            {passwordOpen && <ChangePasswordDialog open onClose={() => setPasswordOpen(false)} />}
        </Stack>
    )
}
