import { base64ToBytes, bytesToBase64 } from '@/utils/base64'

const ITERATIONS = 210_000
const KEY_LENGTH_BITS = 256
const SALT_BYTES = 16

export const PASSWORD_MIN_LENGTH = 8

function getSubtle(): SubtleCrypto {
    if (!globalThis.crypto?.subtle) {
        throw new Error('Web Crypto is unavailable. Use HTTPS or localhost.')
    }
    return globalThis.crypto.subtle
}

async function derive(password: string, salt: string): Promise<Uint8Array> {
    const subtle = getSubtle()
    const material = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
    const bits = await subtle.deriveBits(
        { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: ITERATIONS, hash: 'SHA-256' },
        material,
        KEY_LENGTH_BITS,
    )
    return new Uint8Array(bits)
}

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
    const salt = bytesToBase64(globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES)))
    const hash = bytesToBase64(await derive(password, salt))
    return { salt, hash }
}

export async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
    if (!salt || !expectedHash) return false
    const actual = await derive(password, salt)
    let expected: Uint8Array
    try {
        expected = base64ToBytes(expectedHash)
    } catch {
        return false
    }
    if (actual.length !== expected.length) return false
    let difference = 0
    for (let index = 0; index < actual.length; index += 1) {
        difference |= actual[index] ^ expected[index]
    }
    return difference === 0
}
