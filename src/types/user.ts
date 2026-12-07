export const USER_TABLE = 'ems-users'

export interface AppUser {
    id: string
    full_name: string
    email: string
    is_admin: boolean
}

export interface UserFormValues {
    full_name: string
    email: string
    is_admin: boolean
    password: string
    confirmPassword: string
}

export const USER_FIELDS: {
    key: 'full_name' | 'email'
    label: string
    type?: string
    required?: boolean
    placeholder: string
    maxLength?: number
    autoComplete?: string
}[] = [
    { key: 'full_name', label: 'Full Name', required: true, placeholder: 'Juan Dela Cruz', maxLength: 60, autoComplete: 'name' },
    { key: 'email', label: 'Email', type: 'email', required: true, placeholder: 'user@company.com', maxLength: 254, autoComplete: 'email' },
]

export const EMPTY_USER_FORM: UserFormValues = {
    full_name: '',
    email: '',
    is_admin: false,
    password: '',
    confirmPassword: '',
}
