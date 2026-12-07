import { useState, type FormEvent } from 'react'
import { Button, CloseButton, Dialog, Field, Input, Portal, Stack, Text } from '@chakra-ui/react'
import { useAuth } from '@/auth/auth-context'
import { notifyTransaction } from '@/utils/notify'
import { validatePasswordChange, type FieldErrors, type PasswordChangeValues } from '@/utils/validation'

const EMPTY_VALUES: PasswordChangeValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

interface ChangePasswordDialogProps {
    open: boolean
    onClose: () => void
}

export default function ChangePasswordDialog({ open, onClose }: ChangePasswordDialogProps) {
    const { changePassword } = useAuth()
    const [values, setValues] = useState<PasswordChangeValues>({ ...EMPTY_VALUES })
    const [errors, setErrors] = useState<FieldErrors<PasswordChangeValues>>({})
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)

    const handleChange = (key: keyof PasswordChangeValues, value: string) => {
        setValues((prev) => ({ ...prev, [key]: value }))
        setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
        if (formError) setFormError('')
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        const nextErrors = validatePasswordChange(values)
        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors)
            return
        }

        setSaving(true)
        try {
            const result = await changePassword(values.currentPassword, values.newPassword)
            if (!result.ok) {
                setFormError(result.error ?? 'Unable to update your password.')
                return
            }
            notifyTransaction(true, 'Password updated', '')
            setValues({ ...EMPTY_VALUES })
            onClose()
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog.Root open={open} onOpenChange={(details) => { if (!details.open && !saving) onClose() }} placement='center'>
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner px='1rem'>
                    <Dialog.Content maxW='26rem' borderRadius='sm'>
                        <form onSubmit={handleSubmit} noValidate>
                            <Dialog.Header>
                                <Dialog.Title fontSize='1.125rem'>Change password</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <Stack gap='0.875rem'>
                                    <Field.Root required invalid={Boolean(errors.currentPassword)}>
                                        <Field.Label fontSize='0.8125rem'>Current password</Field.Label>
                                        <Input
                                            type='password'
                                            value={values.currentPassword}
                                            onChange={(e) => handleChange('currentPassword', e.target.value)}
                                            placeholder='Enter your current password'
                                            autoComplete='current-password'
                                            aria-invalid={Boolean(errors.currentPassword)}
                                            h='2.5rem'
                                            fontSize='0.875rem'
                                        />
                                        {errors.currentPassword && <Field.ErrorText fontSize='0.75rem'>{errors.currentPassword}</Field.ErrorText>}
                                    </Field.Root>

                                    <Field.Root required invalid={Boolean(errors.newPassword)}>
                                        <Field.Label fontSize='0.8125rem'>New password</Field.Label>
                                        <Input
                                            type='password'
                                            value={values.newPassword}
                                            onChange={(e) => handleChange('newPassword', e.target.value)}
                                            placeholder='At least 8 characters'
                                            autoComplete='new-password'
                                            aria-invalid={Boolean(errors.newPassword)}
                                            h='2.5rem'
                                            fontSize='0.875rem'
                                        />
                                        {!errors.newPassword && (
                                            <Field.HelperText fontSize='0.75rem'>Use at least 8 characters with a letter and a number.</Field.HelperText>
                                        )}
                                        {errors.newPassword && <Field.ErrorText fontSize='0.75rem'>{errors.newPassword}</Field.ErrorText>}
                                    </Field.Root>

                                    <Field.Root required invalid={Boolean(errors.confirmPassword)}>
                                        <Field.Label fontSize='0.8125rem'>Confirm new password</Field.Label>
                                        <Input
                                            type='password'
                                            value={values.confirmPassword}
                                            onChange={(e) => handleChange('confirmPassword', e.target.value)}
                                            placeholder='Re-enter the new password'
                                            autoComplete='new-password'
                                            aria-invalid={Boolean(errors.confirmPassword)}
                                            h='2.5rem'
                                            fontSize='0.875rem'
                                        />
                                        {errors.confirmPassword && <Field.ErrorText fontSize='0.75rem'>{errors.confirmPassword}</Field.ErrorText>}
                                    </Field.Root>

                                    {formError && <Text fontSize='0.8125rem' color='fg.error'>{formError}</Text>}
                                </Stack>
                            </Dialog.Body>
                            <Dialog.Footer gap='0.5rem'>
                                <Button type='button' variant='outline' size='sm' onClick={onClose} disabled={saving}>Cancel</Button>
                                <Button type='submit' size='sm' loading={saving}>Update password</Button>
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
