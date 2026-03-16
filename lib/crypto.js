import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

function getKey() {
  const keyStr = process.env.AES_SECRET_KEY;
  if (!keyStr) {
    throw new Error('AES_SECRET_KEY environment variable is not set');
  }
  return Buffer.from(keyStr, 'utf8').slice(0, 32);
}

/**
 * Encrypts a plain text string using AES-256-CBC.
 * Returns a string in the format: "iv_hex:encrypted_hex"
 */
export function encrypt(text) {
  if (!text) return text;
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(String(text), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts an AES-256-CBC encrypted string.
 * Expects input in the format: "iv_hex:encrypted_hex"
 * Returns the original plain text.
 */
export function decrypt(encryptedData) {
  if (!encryptedData) return encryptedData;
  try {
    const parts = encryptedData.split(':');
    if (parts.length !== 2) return encryptedData; // Not encrypted, return as-is
    const [ivHex, encryptedHex] = parts;
    const key = getKey();
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    // If decryption fails, return original (handles plain text values)
    return encryptedData;
  }
}
