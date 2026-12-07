import { base64ToBytes, bytesToBase64 } from '@/utils/base64'

const ENCRYPTION_PREFIX = 'enc:v1:'
const IV_BYTES = 12
const PHONE_KEY = import.meta.env.VITE_PHONE_KEY as string | undefined

let keyPromise: Promise<CryptoKey> | null = null

export function isPhoneEncryptionConfigured(): boolean {
    return Boolean(PHONE_KEY)
}

function getKey(): Promise<CryptoKey> {
    if (!PHONE_KEY) {
        return Promise.reject(new Error('Phone encryption key is missing. Set VITE_PHONE_KEY in your .env file.'))
    }
    if (!globalThis.crypto?.subtle) {
        return Promise.reject(new Error('Web Crypto is unavailable. Use HTTPS or localhost.'))
    }
    keyPromise ??= globalThis.crypto.subtle.importKey('raw', base64ToBytes(PHONE_KEY), 'AES-GCM', false, ['encrypt', 'decrypt'])
    return keyPromise
}

export function isEncryptedPhone(value: string): boolean {
    return typeof value === 'string' && value.startsWith(ENCRYPTION_PREFIX)
}

export async function encryptPhone(phone: string): Promise<string> {
    const key = await getKey()
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES))
    const ciphertext = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(phone))
    return `${ENCRYPTION_PREFIX}${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(ciphertext))}`
}

export async function decryptPhone(value: string): Promise<string> {
    if (!value) return ''
    if (!isEncryptedPhone(value)) return value
    const parts = value.split(':')
    if (parts.length !== 4) throw new Error('Malformed encrypted phone value.')
    const key = await getKey()
    const plaintext = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(parts[2]) }, key, base64ToBytes(parts[3]))
    return new TextDecoder().decode(plaintext)
}
