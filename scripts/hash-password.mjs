#!/usr/bin/env node
/**
 * Generates PBKDF2-SHA256 credentials for seeding an `ems-users` account.
 *
 * Must stay in sync with src/auth/password.ts:
 *   algorithm  = PBKDF2
 *   hash       = SHA-256
 *   iterations = 210000
 *   key length = 32 bytes
 *   salt       = 16 random bytes, base64-encoded, then used as UTF-8 text
 *
 * Usage:
 *   node scripts/hash-password.mjs "YourStrongPassword"
 */
import { pbkdf2Sync, randomBytes } from 'node:crypto'

const PASSWORD = process.argv[2]
const ITERATIONS = 210_000
const KEY_LENGTH = 32
const SALT_BYTES = 16

if (!PASSWORD) {
  console.error('Usage: node scripts/hash-password.mjs <password>')
  process.exit(1)
}

const salt = randomBytes(SALT_BYTES).toString('base64')
const hash = pbkdf2Sync(PASSWORD, Buffer.from(salt, 'utf8'), ITERATIONS, KEY_LENGTH, 'sha256').toString('base64')

console.log('Add these values to the ems-users row (or update an existing account):\n')
console.log(`  password_salt = '${salt}'`)
console.log(`  password_hash = '${hash}'`)
