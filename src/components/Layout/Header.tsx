import { useState } from 'react'
import { Badge, Box, Button, Flex, HStack, Text } from '@chakra-ui/react'
import { BiLogOut } from 'react-icons/bi'
import { LuKeyRound } from 'react-icons/lu'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/auth-context'
import ChangePasswordDialog from '@/components/dialogs/ChangePasswordDialog'

const NAV_ITEMS = [
    { label: 'Dashboard', path: '/dashboard', adminOnly: false },
    { label: 'Employees', path: '/employees', adminOnly: false },
    { label: 'Users', path: '/users', adminOnly: true },
]

export default function Header() {
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const { user, isAdmin, logout } = useAuth()
    const [passwordOpen, setPasswordOpen] = useState(false)
    const navItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin)

    const handleLogout = () => {
        logout()
        navigate('/login', { replace: true })
    }

    return (
        <Box as='header' w='100%' h='3rem' zIndex='1' boxShadow='sm' px={{ base: 3, md: 6 }}>
            <HStack justify='space-between' w='100%' h='100%'>
                <Flex h='100%' align='center' gap={{ base: 2, md: 4 }}>
                    {navItems.map((item) => {
                        const isActive = pathname === item.path
                        return (
                            <Button key={item.path} size='xs' variant='plain' position='relative' fontWeight={isActive ? '600' : '500'} onClick={() => navigate(item.path)} _after={{ content: '""', position: 'absolute', left: 0, bottom: 0, w: '100%', h: '0.125rem', bg: 'currentColor', transform: isActive ? 'scaleX(1)' : 'scaleX(0)', transformOrigin: 'left', transition: 'transform 0.2s ease-in-out' }} _hover={{ _after: { transform: 'scaleX(1)' } }}>
                                {item.label}
                            </Button>
                        )
                    })}
                </Flex>
                <HStack gap='0.75rem'>
                    {user && (
                        <HStack gap='0.5rem'>
                            <Text fontSize='0.8125rem' color='fg.muted' display={{ base: 'none', md: 'block' }}>{user.full_name}</Text>
                            <Badge size='sm' colorPalette={isAdmin ? 'blue' : 'gray'}>{isAdmin ? 'Admin' : 'Staff'}</Badge>
                        </HStack>
                    )}
                    <Button size='sm' variant='ghost' onClick={() => setPasswordOpen(true)} aria-label='Change password'>
                        <LuKeyRound /> <Box as='span' display={{ base: 'none', sm: 'inline' }}>Change password</Box>
                    </Button>
                    <Button size='sm' variant='subtle' colorPalette='red' onClick={handleLogout}>
                        Log out <BiLogOut />
                    </Button>
                </HStack>
            </HStack>

            {passwordOpen && <ChangePasswordDialog open onClose={() => setPasswordOpen(false)} />}
        </Box>
    )
}
