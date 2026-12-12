const ITERATIONS = 100_000
const SALT_LENGTH = 16
const KEY_LENGTH = 32

export function generateTemporaryPassword(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)

  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

function bytesToBase64(bytes: Uint8Array<ArrayBuffer>): string {
  return btoa(String.fromCharCode(...bytes))
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }

  return bytes
}

async function deriveKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const encoder = new TextEncoder()

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: { name: 'SHA-256' },
    },
    keyMaterial,
    KEY_LENGTH * 8,
  )

  return new Uint8Array(derivedBits)
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(new ArrayBuffer(SALT_LENGTH))
  crypto.getRandomValues(salt)

  const hash = await deriveKey(
    password,
    salt,
    ITERATIONS,
  )

  return [
    'pbkdf2',
    'sha256',
    ITERATIONS,
    bytesToBase64(salt),
    bytesToBase64(hash),
  ].join('$')
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split('$')

  if (parts.length !== 5) {
    return false
  }

  const [
    algorithm,
    hashAlgorithm,
    iterationsString,
    saltString,
    hashString,
  ] = parts

  if (algorithm !== 'pbkdf2' || hashAlgorithm !== 'sha256') {
    return false
  }

  const iterations = Number(iterationsString)

  if (!Number.isInteger(iterations) || iterations <= 0) {
    return false
  }

  const salt = base64ToBytes(saltString)
  const expectedHash = base64ToBytes(hashString)

  const actualHash = await deriveKey(
    password,
    salt,
    iterations,
  )

  if (actualHash.length !== expectedHash.length) {
    return false
  }

  let difference = 0

  for (let i = 0; i < actualHash.length; i++) {
    difference |= actualHash[i] ^ expectedHash[i]
  }

  return difference === 0
}