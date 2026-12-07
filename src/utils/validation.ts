import type { EmployeeFormValues } from '@/types/employee'
import type { UserFormValues } from '@/types/user'

export type FieldErrors<T> = Partial<Record<keyof T, string>>

const NAME_PATTERN = /^[\p{L}.'\-\s]+$/u
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PH_PHONE_PATTERN = /^(09\d{9}|\+639\d{9})$/

export function normalizeEmail(value: string): string {
    return value.trim().toLowerCase()
}

export function normalizePhone(value: string): string {
    return value.replace(/[\s()-]/g, '').trim()
}

function validateNewPassword(value: string): string | undefined {
    if (!value) return 'Password is required.'
    if (value.length < 8) return 'Password must be at least 8 characters.'
    if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Include at least one letter and one number.'
    return undefined
}

export interface PasswordChangeValues {
    currentPassword: string
    newPassword: string
    confirmPassword: string
}

export function validatePasswordChange(values: PasswordChangeValues): FieldErrors<PasswordChangeValues> {
    const errors: FieldErrors<PasswordChangeValues> = {}

    if (!values.currentPassword) errors.currentPassword = 'Enter your current password.'

    const next = validateNewPassword(values.newPassword)
    if (next) {
        errors.newPassword = next
    } else if (values.currentPassword && values.newPassword === values.currentPassword) {
        errors.newPassword = 'Choose a password different from your current one.'
    }

    if (values.newPassword !== values.confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.'
    }

    return errors
}

function validateName(value: string, label: string, required: boolean): string | undefined {
    const trimmed = value.trim()
    if (!trimmed) return required ? `${label} is required.` : undefined
    if (trimmed.length > 60) return `${label} must be 60 characters or fewer.`
    if (!NAME_PATTERN.test(trimmed)) return `${label} contains invalid characters.`
    return undefined
}

function validateEmail(value: string): string | undefined {
    const trimmed = value.trim()
    if (!trimmed) return 'Email is required.'
    if (trimmed.length > 254) return 'Email must be 254 characters or fewer.'
    if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.'
    return undefined
}

export function validateEmployee(values: EmployeeFormValues): FieldErrors<EmployeeFormValues> {
    const errors: FieldErrors<EmployeeFormValues> = {}

    const firstName = validateName(values.f_name, 'First name', true)
    if (firstName) errors.f_name = firstName

    const middleName = validateName(values.m_name, 'Middle name', false)
    if (middleName) errors.m_name = middleName

    const lastName = validateName(values.l_name, 'Last name', true)
    if (lastName) errors.l_name = lastName

    const extensionName = validateName(values.ext_name, 'Extension name', false)
    if (extensionName) errors.ext_name = extensionName

    const email = validateEmail(values.email)
    if (email) errors.email = email

    const phone = normalizePhone(values.phone)
    if (!phone) {
        errors.phone = 'Phone is required.'
    } else if (!PH_PHONE_PATTERN.test(phone)) {
        errors.phone = 'Use 09XXXXXXXXX or +639XXXXXXXXX.'
    }

    return errors
}

export function trimEmployee(values: EmployeeFormValues): EmployeeFormValues {
    return {
        f_name: values.f_name.trim(),
        m_name: values.m_name.trim(),
        l_name: values.l_name.trim(),
        ext_name: values.ext_name.trim(),
        email: normalizeEmail(values.email),
        phone: normalizePhone(values.phone),
    }
}

export function validateUser(values: UserFormValues, options: { requirePassword: boolean }): FieldErrors<UserFormValues> {
    const errors: FieldErrors<UserFormValues> = {}

    const fullName = validateName(values.full_name, 'Full name', true)
    if (fullName) errors.full_name = fullName

    const email = validateEmail(values.email)
    if (email) errors.email = email

    const wantsPasswordChange =
        options.requirePassword || Boolean(values.password) || Boolean(values.confirmPassword)

    if (wantsPasswordChange) {
        const passwordError = validateNewPassword(values.password)
        if (passwordError) errors.password = passwordError

        if (values.password !== values.confirmPassword) {
            errors.confirmPassword = 'Passwords do not match.'
        }
    }

    return errors
}

export function trimUser(values: UserFormValues): UserFormValues {
    return {
        ...values,
        full_name: values.full_name.trim(),
        email: normalizeEmail(values.email),
    }
}
