export const EMPLOYEE_TABLE = 'ems-employees'

export interface Employee {
    id: string
    f_name: string
    m_name: string
    l_name: string
    ext_name: string
    // Admin-only columns: absent when a non-admin fetches the list.
    email?: string
    phone?: string
}

export interface EmployeeFormValues {
    f_name: string
    m_name: string
    l_name: string
    ext_name: string
    email: string
    phone: string
}

export const ADMIN_ONLY_EMPLOYEE_FIELDS: ReadonlyArray<keyof EmployeeFormValues> = ['email', 'phone']

export const EMPLOYEE_FIELDS: {
    key: keyof EmployeeFormValues
    label: string
    type?: string
    required?: boolean
    placeholder: string
    maxLength?: number
    helperText?: string
    autoComplete?: string
}[] = [
    { key: 'f_name', label: 'First Name', required: true, placeholder: 'Juan', maxLength: 60, autoComplete: 'given-name' },
    { key: 'm_name', label: 'Middle Name', placeholder: 'Santos', maxLength: 60, autoComplete: 'additional-name' },
    { key: 'l_name', label: 'Last Name', required: true, placeholder: 'Dela Cruz', maxLength: 60, autoComplete: 'family-name' },
    { key: 'ext_name', label: 'Ext. Name', placeholder: 'Jr.', maxLength: 60 },
    { key: 'email', label: 'Email', type: 'email', required: true, placeholder: 'name@company.com', maxLength: 254, autoComplete: 'email' },
    {
        key: 'phone',
        label: 'Phone',
        type: 'tel',
        required: true,
        placeholder: '09171234567',
        maxLength: 16,
        helperText: 'Format: 09XXXXXXXXX or +639XXXXXXXXX',
        autoComplete: 'tel',
    },
]

export const EMPTY_EMPLOYEE_FORM: EmployeeFormValues = {
    f_name: '',
    m_name: '',
    l_name: '',
    ext_name: '',
    email: '',
    phone: '',
}
