import { useState, type FormEvent } from 'react'
import { Button, CloseButton, Dialog, Field, Input, Portal, SimpleGrid } from '@chakra-ui/react'
import { EMPTY_EMPLOYEE_FORM, EMPLOYEE_FIELDS, type Employee, type EmployeeFormValues } from '@/types/employee'
import { trimEmployee, validateEmployee, type FieldErrors } from '@/utils/validation'

interface EmployeeFormDialogProps {
    open: boolean
    employee: Employee | null
    onClose: () => void
    onSubmit: (values: EmployeeFormValues) => Promise<boolean>
}

export default function EmployeeFormDialog({ open, employee, onClose, onSubmit }: EmployeeFormDialogProps) {
    const [values, setValues] = useState<EmployeeFormValues>(() =>
        employee
            ? {
                  f_name: employee.f_name,
                  m_name: employee.m_name,
                  l_name: employee.l_name,
                  ext_name: employee.ext_name,
                  email: employee.email ?? '',
                  phone: employee.phone ?? '',
              }
            : { ...EMPTY_EMPLOYEE_FORM },
    )
    const [errors, setErrors] = useState<FieldErrors<EmployeeFormValues>>({})
    const [saving, setSaving] = useState(false)

    const handleChange = (key: keyof EmployeeFormValues, value: string) => {
        setValues((prev) => ({ ...prev, [key]: value }))
        setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        const nextErrors = validateEmployee(values)
        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors)
            return
        }

        setSaving(true)
        try {
            const saved = await onSubmit(trimEmployee(values))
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
                    <Dialog.Content maxW='32rem' borderRadius='sm'>
                        <form onSubmit={handleSubmit} noValidate>
                            <Dialog.Header>
                                <Dialog.Title fontSize='1.125rem'>{employee ? 'Update Employee' : 'Add Employee'}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <SimpleGrid columns={{ base: 1, md: 2 }} gap='0.875rem'>
                                    {EMPLOYEE_FIELDS.map((field) => (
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
                                            {field.helperText && !errors[field.key] && <Field.HelperText fontSize='0.75rem'>{field.helperText}</Field.HelperText>}
                                            {errors[field.key] && <Field.ErrorText fontSize='0.75rem'>{errors[field.key]}</Field.ErrorText>}
                                        </Field.Root>
                                    ))}
                                </SimpleGrid>
                            </Dialog.Body>
                            <Dialog.Footer gap='0.5rem'>
                                <Button type='button' variant='outline' size='sm' onClick={onClose} disabled={saving}>Cancel</Button>
                                <Button type='submit' size='sm' loading={saving}>{employee ? 'Update' : 'Add'}</Button>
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
