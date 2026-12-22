import crypto from 'node:crypto';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env['SESSION_SECRET'] || EPHEMERAL_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export interface SessionPayload {
  userId: number;
  role: 'admin' | 'teacher' | 'student';
  email: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    if (!payload.userId || !payload.role) return null;
    return payload;
  } catch {
    return null;
  }
}

export function generateCode(prefix: string, idNumber: number): string {
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(idNumber).padStart(4, '0')}`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\-\u0600-\u06FF ]/g, '_').slice(0, 120) || 'document';
}

export const ALLOWED_UPLOAD_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_RECEIPT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export interface ValidatedReceipt {
  fileName: string;
  mimeType: string;
  fileSize: number;
  base64: string;
}

export function validateReceiptUpload(input: {
  fileName?: string;
  mimeType?: string;
  contentBase64?: string;
}): { ok: true; data: ValidatedReceipt } | { ok: false; error: string } {
  const rawMime = (input.mimeType || '').trim().toLowerCase();
  if (!ALLOWED_RECEIPT_MIMES.has(rawMime)) {
    return {
      ok: false,
      error: 'Invalid receipt file type. Allowed formats: JPG, PNG, WEBP, or PDF.',
    };
  }

  const rawData = (input.contentBase64 || '').trim();
  const base64 = rawData.includes(',') ? rawData.split(',')[1] || '' : rawData;
  if (!base64 || !/^[A-Za-z0-9+/=]+$/.test(base64)) {
    return { ok: false, error: 'Invalid receipt file encoding.' };
  }

  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length === 0) {
    return { ok: false, error: 'Receipt file is empty.' };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'Receipt file exceeds maximum allowed size (2 MB).' };
  }

  // Magic-byte verification to prevent spoofed MIME types
  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP';
  const isPdf = buffer.length >= 4 && buffer.toString('ascii', 0, 4) === '%PDF';

  const magicMatches =
    (rawMime === 'image/jpeg' && isJpeg) ||
    (rawMime === 'image/png' && isPng) ||
    (rawMime === 'image/webp' && isWebp) ||
    (rawMime === 'application/pdf' && isPdf);

  if (!magicMatches) {
    return {
      ok: false,
      error: 'Receipt file content does not match the declared image or PDF format.',
    };
  }

  return {
    ok: true,
    data: {
      fileName: sanitizeFileName(input.fileName || 'receipt'),
      mimeType: rawMime,
      fileSize: buffer.length,
      base64,
    },
  };
}

export function isValidAlgerianPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-().+]/g, '');
  return /^(0[567]\d{8}|0[234]\d{7}|213[567]\d{8}|213[234]\d{7})$/.test(cleaned);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
