import { useState, type FormEvent } from 'react'
import { Button, Checkbox, CloseButton, Dialog, Field, Input, Portal, Stack, Text } from '@chakra-ui/react'
import { EMPTY_USER_FORM, USER_FIELDS, type AppUser, type UserFormValues } from '@/types/user'
import { trimUser, validateUser, type FieldErrors } from '@/utils/validation'

interface UserFormDialogProps {
    open: boolean
    user: AppUser | null
    isSelf?: boolean
    onClose: () => void
    onSubmit: (values: UserFormValues) => Promise<boolean>
}

export default function UserFormDialog({ open, user, isSelf = false, onClose, onSubmit }: UserFormDialogProps) {
    const requirePassword = !user
    const [values, setValues] = useState<UserFormValues>(() =>
        user
            ? { full_name: user.full_name, email: user.email, is_admin: user.is_admin, password: '', confirmPassword: '' }
            : { ...EMPTY_USER_FORM },
    )
    const [errors, setErrors] = useState<FieldErrors<UserFormValues>>({})
    const [saving, setSaving] = useState(false)

    const handleChange = (key: keyof UserFormValues, value: string) => {
        setValues((prev) => ({ ...prev, [key]: value }))
        setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        const nextErrors = validateUser(values, { requirePassword })
        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors)
            return
        }

        setSaving(true)
        try {
            const saved = await onSubmit(trimUser(values))
            if (saved) onClose()
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog.Root open={open} onOpenChange={(details) => { if (!details.open && !saving) onClose() }} placement='center'>
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner px='1rem'>
                    <Dialog.Content maxW='28rem' borderRadius='sm'>
                        <form onSubmit={handleSubmit} noValidate>
                            <Dialog.Header>
                                <Dialog.Title fontSize='1.125rem'>{user ? 'Update User' : 'Add User'}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <Stack gap='0.875rem'>
                                    {USER_FIELDS.map((field) => (
                                        <Field.Root key={field.key} required={field.required} invalid={Boolean(errors[field.key])}>
                                            <Field.Label fontSize='0.8125rem'>{field.label}</Field.Label>
                                            <Input
                                                type={field.type ?? 'text'}
                                                value={values[field.key]}
                                                onChange={(e) => handleChange(field.key, e.target.value)}
                                                placeholder={field.placeholder}
                                                maxLength={field.maxLength}
                                                autoComplete={field.autoComplete}
                                                aria-invalid={Boolean(errors[field.key])}
                                                h='2.5rem'
                                                fontSize='0.875rem'
                                            />
                                            {errors[field.key] && <Field.ErrorText fontSize='0.75rem'>{errors[field.key]}</Field.ErrorText>}
                                        </Field.Root>
                                    ))}

                                    <Field.Root required={requirePassword} invalid={Boolean(errors.password)}>
                                        <Field.Label fontSize='0.8125rem'>{user ? 'New password (optional)' : 'Password'}</Field.Label>
                                        <Input
                                            type='password'
                                            value={values.password}
                                            onChange={(e) => handleChange('password', e.target.value)}
                                            placeholder={user ? 'Leave blank to keep current' : 'At least 8 characters'}
                                            autoComplete='new-password'
                                            aria-invalid={Boolean(errors.password)}
                                            h='2.5rem'
                                            fontSize='0.875rem'
                                        />
                                        {!errors.password && (
                                            <Field.HelperText fontSize='0.75rem'>
                                                {user ? 'Leave blank to keep the current password.' : 'Use at least 8 characters with a letter and a number.'}
                                            </Field.HelperText>
                                        )}
                                        {errors.password && <Field.ErrorText fontSize='0.75rem'>{errors.password}</Field.ErrorText>}
                                    </Field.Root>

                                    <Field.Root required={requirePassword} invalid={Boolean(errors.confirmPassword)}>
                                        <Field.Label fontSize='0.8125rem'>{user ? 'Confirm new password' : 'Confirm password'}</Field.Label>
                                        <Input
                                            type='password'
                                            value={values.confirmPassword}
                                            onChange={(e) => handleChange('confirmPassword', e.target.value)}
                                            placeholder='Re-enter the password'
                                            autoComplete='new-password'
                                            aria-invalid={Boolean(errors.confirmPassword)}
                                            h='2.5rem'
                                            fontSize='0.875rem'
                                        />
                                        {errors.confirmPassword && <Field.ErrorText fontSize='0.75rem'>{errors.confirmPassword}</Field.ErrorText>}
                                    </Field.Root>

                                    <Checkbox.Root checked={values.is_admin} disabled={isSelf} onCheckedChange={(details) => setValues((prev) => ({ ...prev, is_admin: Boolean(details.checked) }))}>
                                        <Checkbox.HiddenInput />
                                        <Checkbox.Control />
                                        <Checkbox.Label fontSize='0.875rem'>Admin</Checkbox.Label>
                                    </Checkbox.Root>
                                    {isSelf && (
                                        <Text fontSize='0.75rem' color='fg.muted' mt='-0.5rem'>
                                            You cannot remove your own admin access.
                                        </Text>
                                    )}
                                </Stack>
                            </Dialog.Body>
                            <Dialog.Footer gap='0.5rem'>
                                <Button type='button' variant='outline' size='sm' onClick={onClose} disabled={saving}>Cancel</Button>
                                <Button type='submit' size='sm' loading={saving}>{user ? 'Update' : 'Add'}</Button>
                            </Dialog.Footer>
                            <Dialog.CloseTrigger asChild>
                                <CloseButton size='sm' />
                            </Dialog.CloseTrigger>
                        </form>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}
